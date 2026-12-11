import { paths, type Locale } from './i18n';

export const siteName = 'bitdemondev';

export const post = {
  title: 'Cómo publicar un sitio estático con Astro',
  description: 'Del proyecto local al hosting compartido, con rutas limpias y archivos descargables.',
  href: paths.es.article,
  publishedAt: '2026-12-10',
};

const englishPost = {
  title: 'How to publish a static site with Astro',
  description: 'Go from a local project to shared hosting with clean URLs and downloadable files.',
  href: paths.en.article,
  publishedAt: post.publishedAt,
};

export const localizedArticle = { es: post, en: englishPost };
const localizedPosts = { es: [post], en: [englishPost] };

export function getPosts(locale: Locale) {
  return [...localizedPosts[locale]].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
}

export const templateFiles = {
  es: '/descargas/plantilla-html-css.zip',
  en: '/en/downloads/html-css-starter.zip',
};
