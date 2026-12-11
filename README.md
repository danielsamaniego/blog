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

## Despliegue

Los cambios en `main` se publican desde GitHub Actions. En la pestaña **Actions**, el flujo **Publicar Bitdemon** también se puede ejecutar manualmente desde `main`.

El flujo compila con Astro y copia el contenido de `dist/` por FTPS. Usa el secreto `BITDEMON_FTPS_PASSWORD` para el usuario `bitdemon-deploy@bitdemon.dev`, restringido a `bitdemon-astro/site` en cPanel. Comprueba el dominio antes de subir archivos y verifica el commit publicado por HTTPS. Conserva los archivos de versiones previas que no se sobrescriben, como recursos con nombres versionados.

Para un despliegue manual, sube el contenido de `dist/`, incluido `.htaccess`, a esa misma carpeta. La ruta se puede comprobar en **Domains → bitdemon.dev → Manage**.
