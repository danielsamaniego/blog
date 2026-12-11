import { paths, type Locale } from './i18n';

export const siteName = 'bitdemondev';

const articles = {
  dashingAdb: {
    publishedAt: '2026-06-12',
    es: {
      title: 'Cómo conectar un Jetour Dashing por ADB (Android 9)',
      description: 'Dos formas de conectar la radio a Windows por USB y comprobar que el Jetour aparece en ADB.',
    },
    en: {
      title: 'How to connect a Jetour Dashing over ADB (Android 9)',
      description: 'Two ways to connect the head unit to Windows over USB and check that the Jetour appears in ADB.',
    },
  },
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
