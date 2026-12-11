export const locales = ['es', 'en'] as const;
export type Locale = typeof locales[number];

export const paths = {
  es: {
    home: '/',
    blog: '/blog/',
    article: '/blog/publicar-un-sitio-estatico/',
    about: '/sobre-mi/',
    notFound: '/404.html',
  },
  en: {
    home: '/en/',
    blog: '/en/blog/',
    article: '/en/blog/publishing-a-static-site/',
    about: '/en/about/',
    notFound: '/en/404/',
  },
} as const;

export type Page = keyof typeof paths.es;

export const languageNames = { es: 'Español', en: 'English' } as const;

export const text = {
  es: {
    homeTitle: 'Detrás del código',
    siteDescription: 'Notas sobre desarrollo de software, backend y pagos.',
    navigation: 'Navegación principal',
    home: 'Inicio',
    blog: 'Blog',
    about: 'Sobre mí',
    skipLink: 'Saltar al contenido',
    backTop: 'Volver arriba',
    readBlog: 'Leer el blog',
    recent: 'Entradas recientes',
    allPosts: 'Todo el blog',
    previousEntry: 'Entrada anterior',
    nextEntry: 'Siguiente entrada',
    carouselLabel: 'Entradas recientes con desplazamiento horizontal',
    blogDescription: 'Notas sobre desarrollo y publicación web.',
    backBlog: 'Volver al blog',
    downloadTemplate: 'Descargar la plantilla',
    notFound: 'Página no encontrada',
    notFoundDescription: 'Revisa la dirección o vuelve a la portada.',
    goHome: 'Ir al inicio',
  },
  en: {
    homeTitle: 'Behind the Code',
    siteDescription: 'Notes on software development, backend engineering, and payments.',
    navigation: 'Main navigation',
    home: 'Home',
    blog: 'Blog',
    about: 'About me',
    skipLink: 'Skip to content',
    backTop: 'Back to top',
    readBlog: 'Read the blog',
    recent: 'Recent posts',
    allPosts: 'All posts',
    previousEntry: 'Previous post',
    nextEntry: 'Next post',
    carouselLabel: 'Horizontally scrolling recent posts',
    blogDescription: 'Notes on building and publishing for the web.',
    backBlog: 'Back to the blog',
    downloadTemplate: 'Download the template',
    notFound: 'Page not found',
    notFoundDescription: 'Check the address or return to the homepage.',
    goHome: 'Back to home',
  },
} as const;
