#!/bin/sh
# Se ejecuta dentro de Docker. /userdata.img debe ser el clon de trabajo.
set -eu

mode=${1:-}
sector=${2:-}
image=/userdata.img
validation_mount=/jetour-validation
case "$mode" in simular|reparar|comprobar) ;; *)
    printf 'Uso: sh -s -- {simular|reparar|comprobar} {512|4096}\n' >&2
    exit 2
esac
case "$sector" in 512|4096) ;; *)
    printf 'Indica el tamaño de sector verificado en el dispositivo de origen.\n' >&2
    exit 2
esac
test -f "$image" && test ! -L "$image"
size=$(stat -c %s "$image")
test "$size" -gt 8192 && test "$((size % sector))" -eq 0
expected_log=12
test "$sector" = 4096 || expected_log=9
for offset in 1024 5120; do
    magic=$(od -An -j "$offset" -N 4 -tx1 "$image" | tr -d '[:space:]')
    log_sector=$(od -An -j "$((offset + 8))" -N 4 -tu4 "$image" | tr -d '[:space:]')
    if [ "$magic" != 1020f5f2 ] || [ "$log_sector" -ne "$expected_log" ]; then
        printf 'El superbloque en %s no coincide con F2FS y la geometría indicada.\n' "$offset" >&2
        exit 2
    fi
done

test -c /dev/loop-control || mknod -m 600 /dev/loop-control c 10 237
for sys_node in /sys/block/loop[0-9]*; do
    name=${sys_node##*/}
    read -r number < "$sys_node/dev"
    test "${number%:*}" = 7
    test -b "/dev/$name" || mknod -m 600 "/dev/$name" b 7 "${number#*:}"
done

loop_disk=$(losetup --find --show --sector-size "$sector" "$image")
mounted=0
cleanup() {
    if [ "$mounted" = 1 ]; then umount "$validation_mount"; fi
    losetup -d "$loop_disk"
}
trap cleanup EXIT
test "$(blockdev --getss "$loop_disk")" = "$sector"
test "$(blockdev --getsize64 "$loop_disk")" = "$size"
printf 'Clon presentado como %s, sector %s, %s bytes.\n' "$loop_disk" "$sector" "$size"

if [ "$mode" = reparar ]; then
    repair_status=0
    fsck.f2fs --no-kernel-check -f -y -q 1 "$loop_disk" || repair_status=$?
    printf 'Código de la pasada de reparación: %s\n' "$repair_status"
    case "$repair_status" in 0|1) ;; *) exit "$repair_status" ;; esac
fi

fsck.f2fs --dry-run --no-kernel-check -f "$loop_disk"
if [ "$mode" = comprobar ] && grep -qw f2fs /proc/filesystems; then
    mount -t f2fs -o ro,norecovery,nosuid,nodev,noexec "$loop_disk" "$validation_mount"
    mounted=1
    stat -f -c 'Montaje de comprobación: %T' "$validation_mount"
elif [ "$mode" = comprobar ]; then
    printf 'El kernel de este contenedor no ofrece montaje F2FS.\n'
fi
