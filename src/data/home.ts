import { siteName } from './site';

export const homeConcepts = {
  equilibrio: {
    label: 'Equilibrio',
    support: 'El estilo original, con una presentación breve y las entradas enseguida.',
    title: 'Código en',
    accent: 'práctica.',
    description: 'Desarrollador autodidacta. Escribo sobre backend, pagos y lo que aprendo construyendo software.',
  },
  articulos: {
    label: 'Primero los artículos',
    support: 'Una entrada sobria que da la primera pantalla a lo que escribes.',
    title: 'Notas de',
    accent: 'desarrollo.',
    description: 'Notas sobre desarrollo, tecnología y los problemas que encuentro al escribir código.',
  },
  pagos: {
    label: 'Backend y pagos',
    support: 'Una portada técnica centrada en tu especialidad.',
    title: 'Backend y',
    accent: 'pagos.',
    description: 'Escribo sobre backend e integraciones de pago.',
  },
  personal: {
    label: 'Bitácora personal',
    support: 'Una introducción más íntima, con el oficio de desarrollador al centro.',
    title: 'Soy',
    accent: siteName,
    description: 'Escribo sobre desarrollo de software y, a veces, sobre lo que me interesa fuera del código.',
  },
  crt: {
    label: 'CRT',
    support: 'La opción más retro, con monitores grandes y verde de fósforo.',
    title: 'Detrás del',
    accent: 'código.',
    description: 'Me apasiona escribir software que resuelva problemas y, cuando cierro el editor, disfruto pescar, estar al aire libre, comer una buena carne asada y tomarme con calma una buena cerveza o un whisky.',
  },
} as const;

export type HomeConcept = keyof typeof homeConcepts;

export const englishHomeCopy: Record<HomeConcept, { title: string; accent: string; description: string }> = {
  equilibrio: {
    title: 'Code in',
    accent: 'practice.',
    description: 'Self-taught developer. I write about backend engineering, payments, and what I learn from building software.',
  },
  articulos: {
    title: 'Development',
    accent: 'notes.',
    description: 'Notes on software, technology, and the problems I run into while writing code.',
  },
  pagos: {
    title: 'Backend and',
    accent: 'payments.',
    description: 'I write about backend engineering and payment integrations.',
  },
  personal: {
    title: 'I’m',
    accent: siteName,
    description: 'I write about software development and, occasionally, what interests me away from the keyboard.',
  },
  crt: {
    title: 'Behind the',
    accent: 'code.',
    description: 'I love writing software that solves problems, and when I close my editor, I enjoy fishing, spending time outdoors, and taking my time over some barbecue and a good beer or whisky.',
  },
};
