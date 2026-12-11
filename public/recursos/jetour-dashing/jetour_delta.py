#!/usr/bin/env python3
"""Inspecciona una GPT y prepara o verifica un delta entre imágenes locales."""

import argparse
import hashlib
import json
import re
import shutil
import struct
import sys
import tempfile
from contextlib import ExitStack
from dataclasses import asdict, dataclass
from pathlib import Path
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile
from zlib import crc32


MIB = 1024**2
CHUNK_BYTES = 4 * MIB
MAX_RANGE_BYTES = MIB
MAX_GPT_BYTES = 64 * MIB
MAX_MANIFEST_BYTES = 8 * MIB
SHA256 = re.compile(r"[0-9a-f]{64}\Z")
GPT_HEADER = struct.Struct("<8sIIIIQQQQ16sQIII")


@dataclass(frozen=True)
class Partition:
    partition_name: str
    ufs_lun: int
    partition_start_lba: int
    partition_sectors: int
    sector_size_bytes: int
    image_size_bytes: int


def read_exact(stream, length):
    data = stream.read(length)
    if len(data) != length:
        raise ValueError(f"Lectura corta: se esperaban {length} bytes y se recibieron {len(data)}")
    return data


def require_file(path):
    if not path.is_file():
        raise ValueError(f"Se requiere un archivo regular local: {path}")


def read_gpt(path, sector, lun, name):
    require_file(path)
    with path.open("rb") as stream:
        stream.seek(sector)
        header = bytearray(read_exact(stream, sector))
        (signature, revision, header_size, header_crc, reserved, current,
         alternate, first, last, _, table_lba, count, entry_size,
         table_crc) = GPT_HEADER.unpack_from(header)
        if signature != b"EFI PART" or revision != 0x00010000 or current != 1 or reserved:
            raise ValueError("La captura no contiene una cabecera GPT primaria reconocible")
        if not GPT_HEADER.size <= header_size <= sector or not current < first <= last < alternate:
            raise ValueError("Geometría inválida en la cabecera GPT")
        struct.pack_into("<I", header, 16, 0)
        if crc32(header[:header_size]) != header_crc:
            raise ValueError("El CRC32 de la cabecera GPT no coincide")
        table_size = count * entry_size
        table_sectors = (table_size + sector - 1) // sector
        if (not 128 <= entry_size <= 4096 or entry_size % 8 or not 0 < table_size <= MAX_GPT_BYTES
                or table_lba < 2 or table_lba + table_sectors > first):
            raise ValueError("Geometría inválida en la tabla de entradas GPT")
        stream.seek(table_lba * sector)
        table = read_exact(stream, table_size)
        if crc32(table) != table_crc:
            raise ValueError("El CRC32 de las entradas GPT no coincide")

    matches = []
    for offset in range(0, table_size, entry_size):
        if table[offset:offset + 16] == bytes(16):
            continue
        label = table[offset + 56:offset + 128].decode("utf-16-le").split("\0", 1)[0]
        if label != name:
            continue
        start, end = struct.unpack_from("<QQ", table, offset + 32)
        if not first <= start <= end <= last:
            raise ValueError(f"La partición {name} queda fuera de los límites útiles de la GPT")
        matches.append(Partition(name, lun, start, end - start + 1, sector, (end - start + 1) * sector))
    if len(matches) != 1:
        raise ValueError(f"Se esperaba exactamente una entrada llamada {name!r}, se encontraron {len(matches)}")
    return matches[0]


def sha(data):
    return hashlib.sha256(data).hexdigest()


def archive_paths(lba, count):
    name = f"lba-{lba}-sectores-{count}.bin"
    return f"original/{name}", f"reparado/{name}"


def add_range(archive, partition, start, before, after):
    count = len(before) // partition.sector_size_bytes
    lba = partition.partition_start_lba + start
    original, repaired = archive_paths(lba, count)
    archive.writestr(original, before)
    archive.writestr(repaired, after)
    return dict(relative_sector=start, ufs_lba=lba, sectors=count,
                source=original, repaired=repaired,
                source_sha256=sha(before), repaired_sha256=sha(after))


def snapshot(path):
    info = path.stat()
    return info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns


def create_delta(args):
    partition = read_gpt(args.gpt, args.sector, args.lun, args.particion)
    for path in (args.original, args.reparada):
        require_file(path)
    if args.original.samefile(args.reparada):
        raise ValueError("El respaldo y la reparación deben ser archivos distintos")
    prior = [snapshot(path) for path in (args.original, args.reparada)]
    if any(info[2] != partition.image_size_bytes for info in prior):
        raise ValueError("Las dos imágenes deben medir exactamente lo indicado en la GPT")
    if not args.salida.parent.is_dir() or args.salida.exists() or args.salida.is_symlink():
        raise ValueError("El directorio de salida debe existir y el ZIP de destino debe ser nuevo")
    if args.max_mib < 1:
        raise ValueError("--max-mib debe ser positivo")

    old_hash, new_hash = hashlib.sha256(), hashlib.sha256()
    before, after = bytearray(), bytearray()
    ranges = []
    report_at = 1024 * MIB
    changed = 0
    cursor = 0
    start = 0
    with tempfile.TemporaryDirectory(prefix="jetour-delta-", dir=args.salida.parent) as temp:
        staged = Path(temp) / "delta.zip"
        with (args.original.open("rb") as original, args.reparada.open("rb") as repaired,
              ZipFile(staged, "x", ZIP_DEFLATED) as archive):
            sector = partition.sector_size_bytes
            while cursor < partition.image_size_bytes:
                size = min(CHUNK_BYTES, partition.image_size_bytes - cursor)
                left, right = read_exact(original, size), read_exact(repaired, size)
                old_hash.update(left)
                new_hash.update(right)
                if left == right:
                    if before:
                        ranges.append(add_range(archive, partition, start, before, after))
                        before, after = bytearray(), bytearray()
                else:
                    for offset in range(0, size, sector):
                        old = left[offset:offset + sector]
                        new = right[offset:offset + sector]
                        if before and (old == new or len(before) == MAX_RANGE_BYTES):
                            ranges.append(add_range(archive, partition, start, before, after))
                            before, after = bytearray(), bytearray()
                        if old != new:
                            if not before:
                                start = (cursor + offset) // sector
                            before.extend(old)
                            after.extend(new)
                            changed += sector
                            if changed > args.max_mib * MIB:
                                raise ValueError("La diferencia supera --max-mib. Revisa si las imágenes son comparables")
                cursor += size
                if cursor >= report_at:
                    print(f"Comparados {100 * cursor / partition.image_size_bytes:.1f} %", file=sys.stderr)
                    report_at += 1024 * MIB
            if before:
                ranges.append(add_range(archive, partition, start, before, after))
            if not ranges:
                raise ValueError("Las imágenes son idénticas. No hay un delta que guardar")
            if [snapshot(path) for path in (args.original, args.reparada)] != prior:
                raise ValueError("Las imágenes cambiaron durante la comparación")
            manifest = dict(asdict(partition), source_sha256=old_hash.hexdigest(),
                            repaired_sha256=new_hash.hexdigest(), ranges=ranges)
            archive.writestr("manifest.json", json.dumps(manifest, indent=2) + "\n")

        verify_delta(staged, args.original, args.reparada, partition)
        published = False
        try:
            with staged.open("rb") as source, args.salida.open("xb") as output:
                published = True
                shutil.copyfileobj(source, output)
        except OSError:
            if published:
                args.salida.unlink(missing_ok=True)
            raise
    print(f"{args.salida}: {len(ranges)} rangos, {changed // sector} sectores, {changed} bytes distintos")
    print(f"SHA-256 original: {old_hash.hexdigest()}")
    print(f"SHA-256 reparada: {new_hash.hexdigest()}")


def checked_fields(manifest):
    fields = {key: manifest[key] for key in Partition.__dataclass_fields__}
    name = fields.pop("partition_name")
    if not isinstance(name, str) or not name or any(type(value) is not int for value in fields.values()):
        raise ValueError("Tipos inválidos en el manifiesto")
    partition = Partition(name, **fields)
    if (partition.sector_size_bytes not in (512, 4096) or partition.ufs_lun < 0
            or partition.partition_start_lba < 2 or partition.partition_sectors < 1
            or partition.image_size_bytes != partition.sector_size_bytes * partition.partition_sectors):
        raise ValueError("Geometría inválida en el manifiesto")
    for key in ("source_sha256", "repaired_sha256"):
        if not isinstance(manifest[key], str) or not SHA256.fullmatch(manifest[key]):
            raise ValueError(f"SHA-256 inválido en {key}")
    if manifest["repaired_sha256"] == manifest["source_sha256"]:
        raise ValueError("Las imágenes tienen el mismo SHA-256 y no deberían tener diferencias")
    return partition


def verify_payload(archive, path, length, expected, image, offset):
    if archive.getinfo(path).file_size != length:
        raise ValueError(f"Tamaño inesperado en {path}")
    if not isinstance(expected, str) or not SHA256.fullmatch(expected):
        raise ValueError(f"SHA-256 inválido en {path}")
    digest = hashlib.sha256()
    count = 0
    if image is not None:
        image.seek(offset)
    with archive.open(path) as stream:
        while chunk := stream.read(CHUNK_BYTES):
            count += len(chunk)
            digest.update(chunk)
            if image is not None and read_exact(image, len(chunk)) != chunk:
                raise ValueError(f"Los bytes de la imagen no coinciden con {path}")
    if count != length or digest.hexdigest() != expected:
        raise ValueError(f"Tamaño o SHA-256 incorrectos en {path}")


def verify_delta(zip_path, original_path=None, repaired_path=None, expected_partition=None):
    require_file(zip_path)
    with ExitStack() as stack:
        archive = stack.enter_context(ZipFile(zip_path))
        if len(set(archive.namelist())) != len(archive.namelist()):
            raise ValueError("El ZIP trae nombres duplicados")
        if archive.getinfo("manifest.json").file_size > MAX_MANIFEST_BYTES:
            raise ValueError("El manifiesto es demasiado grande")
        manifest = json.loads(archive.read("manifest.json"))
        partition = checked_fields(manifest)
        if expected_partition is not None and partition != expected_partition:
            raise ValueError("La geometría del ZIP no coincide con la GPT indicada")
        images = {}
        for role, path in (("source", original_path), ("repaired", repaired_path)):
            if path is not None:
                require_file(path)
                if path.stat().st_size != partition.image_size_bytes:
                    raise ValueError(f"Tamaño inesperado de la imagen {path}")
                images[role] = stack.enter_context(path.open("rb"))
        entries = manifest["ranges"]
        if not isinstance(entries, list) or not entries:
            raise ValueError("El ZIP carece de rangos")
        paths = {"manifest.json"}
        last_end = 0
        changed = 0
        for entry in entries:
            start, count, lba = (entry[key] for key in ("relative_sector", "sectors", "ufs_lba"))
            if (any(type(value) is not int for value in (start, count, lba)) or count < 1
                    or not last_end <= start < start + count <= partition.partition_sectors
                    or lba != partition.partition_start_lba + start):
                raise ValueError("Rango desordenado, superpuesto o fuera de userdata")
            original, repaired = archive_paths(lba, count)
            if entry["source"] != original or entry["repaired"] != repaired:
                raise ValueError("El nombre de un archivo no coincide con su rango")
            if entry["source_sha256"] == entry["repaired_sha256"]:
                raise ValueError("El manifiesto incluye un rango sin cambios")
            length = count * partition.sector_size_bytes
            for role, path in (("source", original), ("repaired", repaired)):
                verify_payload(archive, path, length, entry[role + "_sha256"], images.get(role),
                               start * partition.sector_size_bytes)
                paths.add(path)
            last_end = start + count
            changed += count
        if set(archive.namelist()) != paths:
            raise ValueError("El ZIP trae archivos no descritos en el manifiesto")
    return len(entries), changed, partition


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    gpt, create, verify = [sub.add_parser(name) for name in ("gpt", "crear", "verificar")]
    for command in (gpt, create, verify):
        required = command is not verify
        command.add_argument("--gpt", type=Path, required=required)
        command.add_argument("--sector", type=int, choices=(512, 4096), required=required)
        command.add_argument("--lun", type=int, required=required)
        command.add_argument("--particion", default="userdata")
    for command in (create, verify):
        command.add_argument("--original", type=Path, required=command is create)
        command.add_argument("--reparada", type=Path, required=command is create)
    create.add_argument("--salida", type=Path, required=True)
    create.add_argument("--max-mib", type=int, default=32, help="límite de MiB distintos; por defecto 32")
    verify.add_argument("--zip", type=Path, required=True)
    return parser.parse_args()


def main():
    args = arguments()
    try:
        if args.lun is not None and args.lun < 0:
            raise ValueError("El LUN debe ser un entero no negativo")
        if args.command == "gpt":
            print(json.dumps(asdict(read_gpt(args.gpt, args.sector, args.lun, args.particion)), indent=2))
        elif args.command == "crear":
            create_delta(args)
        else:
            provided = (args.gpt, args.sector, args.lun)
            if any(value is not None for value in provided) and any(value is None for value in provided):
                raise ValueError("Para comprobar la GPT indica --gpt, --sector y --lun juntos")
            expected = read_gpt(args.gpt, args.sector, args.lun, args.particion) if args.gpt else None
            count, changed, partition = verify_delta(args.zip, args.original, args.reparada, expected)
            print(f"ZIP verificado: {count} rangos, {changed} sectores, {changed * partition.sector_size_bytes} bytes")
            print(f"{partition.partition_name}: LUN {partition.ufs_lun}, LBA {partition.partition_start_lba}, "
                  f"{partition.partition_sectors} sectores de {partition.sector_size_bytes} bytes")
    except (OSError, RuntimeError, ValueError, TypeError, KeyError, UnicodeError, struct.error, BadZipFile) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
