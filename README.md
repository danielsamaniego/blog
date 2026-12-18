# Bitdemon

Sitio de `bitdemon.dev` desarrollado con Astro y TypeScript. Las páginas están en `src/pages/`, los estilos compartidos en `src/styles/` y los archivos públicos en `public/`.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Los archivos `.astro` admiten HTML, CSS y JavaScript. Para publicar un artículo, añade sus páginas en `src/pages/blog/` y `src/pages/en/blog/`, sus rutas equivalentes en `src/data/i18n.ts`, y sus datos en `src/data/site.ts`. La portada y el blog leen ese listado.

El español usa las rutas raíz y el inglés vive bajo `/en/`. Los textos compartidos y las rutas equivalentes están en `src/data/i18n.ts`. Los títulos y resúmenes de los artículos se organizan por idioma en `src/data/site.ts`.

Para ofrecer un archivo público, añádelo a `public/` y enlázalo desde el artículo que lo utiliza. La plantilla inicial también está disponible sin comprimir en `recursos/plantilla-html-css/`.

## Stickers de WhatsApp

El editor está en `/stickers-whatsapp/` y `/en/whatsapp-stickers/`, enlazado desde Fast Tools. Al aceptar el aviso y descargar, el visitante envía únicamente la composición de 512 × 512 px. El servidor reduce la calidad y, si hace falta, el detalle hasta obtener un WebP estático de hasta 100 KB con margen transparente. Guarda ese archivo antes de iniciar la descarga. El administrador puede entrar en `/sticker-api/archive.php` para ver y recuperar las copias.

Para habilitarlo en cPanel, activa PHP 8.2 o posterior con `gd` (con WebP) y `pdo_sqlite` para `bitdemon.dev`. Crea el directorio privado **`~/bitdemon-sticker-vault`** con permisos `0700`, fuera de los directorios públicos. Esa es la ubicación predeterminada cuando el document root es `~/bitdemon-astro/site`. Si cambia la estructura, configura `BITDEMON_STICKER_VAULT` en el entorno de PHP con la ruta absoluta del directorio privado.

Crea `admin.hash` en ese directorio con permisos `0600`. Guarda una contraseña aleatoria de al menos 24 caracteres en tu gestor y, desde la terminal de cPanel, introduce esa contraseña cuando se solicite:

```bash
umask 077
mkdir -p -m 700 "$HOME/bitdemon-sticker-vault"
read -r -s -p 'Contraseña del archivo: ' bitdemon_archive_password
printf '\n'
printf '%s' "$bitdemon_archive_password" | php -r 'echo password_hash(stream_get_contents(STDIN), PASSWORD_DEFAULT), PHP_EOL;' > "$HOME/bitdemon-sticker-vault/admin.hash"
unset bitdemon_archive_password
```

El despliegue de Astro incluye los scripts PHP. La primera descarga crea `stickers.sqlite` en el directorio privado. Incluye ese directorio en los respaldos privados del hosting. Las copias permanecen allí hasta que el administrador las retire del almacenamiento. Comprueba el flujo por HTTPS tras desplegar. Para una prueba local con PHP, define `BITDEMON_STICKER_VAULT` con un directorio separado, prepara su `admin.hash`, compila Astro y sirve `dist/` con `php -S 127.0.0.1:3000 -t dist`.

## Despliegue

Los cambios en `main` se publican desde GitHub Actions. En la pestaña **Actions**, el flujo **Publicar Bitdemon** también se puede ejecutar manualmente desde `main`.

El flujo compila con Astro y copia el contenido de `dist/` por FTPS. Usa el secreto `BITDEMON_FTPS_PASSWORD` para el usuario `bitdemon-deploy@bitdemon.dev`, restringido a `bitdemon-astro/site` en cPanel. Comprueba el dominio antes de subir archivos y verifica el commit publicado por HTTPS. Conserva los archivos de versiones previas que no se sobrescriben, como recursos con nombres versionados.

Para un despliegue manual, sube el contenido de `dist/`, incluido `.htaccess`, a esa misma carpeta. La ruta se puede comprobar en **Domains → bitdemon.dev → Manage**.
