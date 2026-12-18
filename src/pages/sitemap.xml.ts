import type { APIRoute } from 'astro';
import { locales, paths } from '../data/i18n';

export const GET: APIRoute = ({ site }) => {
  const urls = locales.flatMap(locale =>
    Object.entries(paths[locale])
      .filter(([key]) => key !== 'notFound')
      .map(([, path]) => `<url><loc>${new URL(path, site).href}</loc></url>`)
  );
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml' } });
};
