export const locales = ['es', 'en'] as const;
export type Locale = typeof locales[number];

export const paths = {
  es: {
    home: '/',
    blog: '/blog/',
    tools: '/fast-tools/',
    stickers: '/stickers-whatsapp/',
    json: '/fast-tools/json/',
    base64: '/fast-tools/base64/',
    url: '/fast-tools/url/',
    text: '/fast-tools/text/',
    dashingScreen: '/blog/jetour-dashing-pantalla-negra/',
    dashingAdb: '/blog/jetour-dashing-adb/',
    about: '/sobre-mi/',
    notFound: '/404.html',
  },
  en: {
    home: '/en/',
    blog: '/en/blog/',
    tools: '/en/fast-tools/',
    stickers: '/en/whatsapp-stickers/',
    json: '/en/fast-tools/json/',
    base64: '/en/fast-tools/base64/',
    url: '/en/fast-tools/url/',
    text: '/en/fast-tools/text/',
    dashingScreen: '/en/blog/jetour-dashing-black-screen/',
    dashingAdb: '/en/blog/jetour-dashing-adb/',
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
    notFound: 'Page not found',
    notFoundDescription: 'Check the address or return to the homepage.',
    goHome: 'Back to home',
  },
} as const;
