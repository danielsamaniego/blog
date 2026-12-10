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

Para desplegar, sube el contenido de `dist/`, incluido `.htaccess`, a la raíz web de Bitdemon en Namecheap. Desde cPanel puedes comprobar esa ruta en **Domains → bitdemon.dev → Manage**.
