# Bitdemon

Sitio de `bitdemon.dev` desarrollado con Astro y TypeScript. Las páginas están en `src/pages/`, los estilos compartidos en `src/styles/` y los archivos públicos en `public/`.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Los archivos `.astro` admiten HTML, CSS y JavaScript. Para crear un artículo, añade una página en `src/pages/blog/` y un enlace en `src/pages/blog/index.astro`. Si quieres mostrarlo en la portada, actualiza también `src/data/site.ts`.

Para ofrecer un archivo público, añádelo a `public/descargas/` y enlázalo desde `/descargas/` o desde un artículo. La plantilla inicial también está disponible sin comprimir en `recursos/plantilla-html-css/`.

## Despliegue

Los cambios en `main` se publican desde GitHub Actions. En la pestaña **Actions**, el flujo **Publicar Bitdemon** también se puede ejecutar manualmente desde `main`.

El flujo compila con Astro y copia el contenido de `dist/` por FTPS. Usa el secreto `BITDEMON_FTPS_PASSWORD` para el usuario `bitdemon-deploy@bitdemon.dev`, restringido a `bitdemon-astro/site` en cPanel. Comprueba el dominio antes de subir archivos y verifica el commit publicado por HTTPS. Conserva los archivos de versiones previas que no se sobrescriben, como recursos con nombres versionados.

Para un despliegue manual, sube el contenido de `dist/`, incluido `.htaccess`, a esa misma carpeta. La ruta se puede comprobar en **Domains → bitdemon.dev → Manage**.
