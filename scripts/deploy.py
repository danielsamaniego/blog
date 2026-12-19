import json
import os
import subprocess
from pathlib import Path
from urllib.parse import quote


SERVER = 'ftp://server135.web-hosting.com:21/'
USER = 'bitdemon-deploy@bitdemon.dev'
DIST = Path('dist')
CANONICAL = b'<link rel="canonical" href="https://bitdemon.dev/"'
RETIRED_ARTICLES = (
    'blog/publicar-un-sitio-estatico',
    'en/blog/publishing-a-static-site',
    'blog/instalar-apps-jetour-dashing',
    'en/blog/install-apps-jetour-dashing',
)
RETIRED_STICKER_FILES = (
    'sticker-api/save.php',
    'sticker-api/archive.php',
    'sticker-api/archive.css',
    'sticker-api/vault.php',
)


def transfer(credential, remote_path, *arguments, capture=False):
    return subprocess.run(
        [
            'curl', '--disable', '--config', '-', '--ssl-reqd',
            '--fail', '--silent', '--show-error', '--connect-timeout', '15',
            '--max-time', '90', '--retry', '2',
            # Las subidas pueden crear cada directorio padre al recorrer la ruta.
            '--ftp-method', 'multicwd',
            *arguments, SERVER + quote(remote_path, safe='/'),
        ],
        input=credential,
        stdout=subprocess.PIPE if capture else None,
        check=True,
    ).stdout


def sticker_status(path, revision, *arguments):
    return subprocess.run(
        [
            'curl', '--disable', '--silent', '--show-error', '--max-time', '15',
            '--output', os.devnull, '--write-out', '%{http_code}', *arguments,
            f'https://bitdemon.dev/{path}?commit={revision}',
        ],
        capture_output=True,
        check=True,
        text=True,
    ).stdout


def deploy():
    password = os.environ.get('BITDEMON_FTPS_PASSWORD')
    if not password:
        raise SystemExit('Falta el secreto BITDEMON_FTPS_PASSWORD.')

    credential = f'user = {json.dumps(f"{USER}:{password}")}\n'.encode()
    if CANONICAL not in transfer(credential, 'index.html', capture=True):
        raise SystemExit('La carpeta remota no corresponde a la portada de bitdemon.dev.')

    release = DIST / 'bitdemon-release.txt'
    home = DIST / 'index.html'
    if not release.is_file() or not home.is_file():
        raise SystemExit('Falta compilar el sitio o preparar el identificador de versión.')

    paths = sorted(DIST.rglob('*'))
    for path in paths:
        if path.is_symlink() or any(ord(char) < 32 for char in path.as_posix()):
            raise SystemExit('La compilación contiene una ruta no válida para FTPS.')

    files = [path for path in paths if path.is_file() and path not in (home, release)]
    # Los recursos nuevos deben existir antes de que una página los referencie.
    files.sort(key=lambda path: path.suffix == '.html')

    def upload(path):
        remote = path.relative_to(DIST)
        temporary = remote.with_name(f'.{remote.name}.deploy.tmp')
        transfer(
            credential, temporary.as_posix(), '--ftp-create-dirs',
            '--upload-file', str(path),
            '--quote', f'-RNFR {temporary.name}', '--quote', f'-RNTO {remote.name}',
        )
        print(f'Publicado {remote}', flush=True)

    for path in files:
        upload(path)

    transfer(
        credential, 'index.html', '--head', '--output', os.devnull,
        *(argument for path in RETIRED_STICKER_FILES for argument in ('--quote', f'*DELE {path}')),
    )
    revision = quote(release.read_text().strip(), safe='')
    for path in RETIRED_STICKER_FILES:
        status = sticker_status(path, revision)
        if status != '404':
            raise SystemExit(f'La ruta retirada /{path} respondió con HTTP {status}.')

    status = sticker_status(
        'sticker-api/encode.php', revision, '--header', 'Content-Type: image/png', '--data-binary', '',
    )
    if status != '400':
        raise SystemExit(f'El conversor de stickers respondió con HTTP {status} al comprobarlo.')
    print('Verificados el conversor de stickers y las rutas retiradas', flush=True)

    for article in RETIRED_ARTICLES:
        # El prefijo * permite repetir la publicación cuando la ruta ya no existe.
        # RMD solo retira el directorio si está vacío.
        transfer(
            credential, 'index.html', '--head', '--output', os.devnull,
            '--quote', f'*DELE {article}/index.html',
            '--quote', f'*RMD {article}',
        )

    upload(home)
    upload(release)


if __name__ == '__main__':
    deploy()
