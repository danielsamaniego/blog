import { paths, type Locale } from './i18n';

export const siteName = 'bitdemondev';

const articles = {
  dashingScreen: {
    publishedAt: '2026-12-10',
    es: {
      title: 'Pantalla negra en mi Jetour Dashing',
      description: 'La pantalla quedó en negro y parecía un problema de software. El caso se resolvió.',
    },
    en: {
      title: 'Black screen on my Jetour Dashing',
      description: 'The screen went black and it looked like a software issue. The problem has been resolved.',
    },
  },
  dashingApps: {
    publishedAt: '2026-12-10',
    es: {
      title: 'Cómo instalar apps en la radio del Jetour Dashing',
      description: 'Cómo revisar si tu radio admite apps y usar las del teléfono con CarPlay o Android Auto.',
    },
    en: {
      title: 'How to install apps on the Jetour Dashing head unit',
      description: 'How to check whether your head unit supports apps and use phone apps with CarPlay or Android Auto.',
    },
  },
} as const;

export type Article = keyof typeof articles;

export function getPost(locale: Locale, article: Article) {
  const record = articles[article];
  return { ...record[locale], href: paths[locale][article], publishedAt: record.publishedAt };
}

export function getPosts(locale: Locale) {
  return (Object.keys(articles) as Article[])
    .map((article) => getPost(locale, article))
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
}
