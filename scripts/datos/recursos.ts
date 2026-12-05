export const CATEGORIAS = ['Círculos', 'Libros', 'Formación', 'Vídeos', 'Webs'] as const;

type Base = { categoria: (typeof CATEGORIAS)[number]; titulo: string; descripcion: string };
export type RecursoImport = Base & ({ tipo: 'pdf' | 'imagen'; fichero: string } | { tipo: 'video' | 'web'; url: string });

export const RECURSOS: RecursoImport[] = [
  { categoria: 'Círculos', titulo: 'Guion de círculos de San Rafael', descripcion: 'Con explicación de cada pregunta.', tipo: 'pdf', fichero: 'guion-circulos-san-rafael.pdf' },
  { categoria: 'Círculos', titulo: 'Guion de círculo del curso profesional', descripcion: 'Para círculos de profesionales.', tipo: 'pdf', fichero: 'guion-circulo-curso-profesional.pdf' },
  { categoria: 'Círculos', titulo: 'Guiones para las charlas de círculo', descripcion: 'Ayuda para preparar la charla.', tipo: 'pdf', fichero: 'guiones-charlas-circulo.pdf' },
  { categoria: 'Círculos', titulo: 'Temario de retiros mensuales SR', descripcion: 'Temario y exámenes.', tipo: 'pdf', fichero: 'temario-retiros-mensuales-sr.pdf' },
  { categoria: 'Libros', titulo: '32 libros para bachilleres', descripcion: 'Lista para chicas de bachillerato.', tipo: 'imagen', fichero: '32-libros-bachilleres.png' },
  { categoria: 'Libros', titulo: '22 libros para la ESO', descripcion: 'Lista para chicas de la ESO.', tipo: 'imagen', fichero: '22-libros-eso.jpg' },
  { categoria: 'Libros', titulo: 'Libros de gente del Opus Dei', descripcion: 'Recomendaciones.', tipo: 'imagen', fichero: 'libros-opus-dei.png' },
  { categoria: 'Libros', titulo: '110 novelas imprescindibles para una universitaria', descripcion: 'Lista para universitarias.', tipo: 'pdf', fichero: '110-novelas-universitaria.pdf' },
  { categoria: 'Formación', titulo: 'Posible guion de dirección espiritual', descripcion: 'Guion orientativo.', tipo: 'pdf', fichero: 'guion-direccion-espiritual.pdf' },
  { categoria: 'Formación', titulo: 'Corazón vibrante', descripcion: 'Recursos para conversaciones.', tipo: 'pdf', fichero: 'corazon-vibrante.pdf' },
  { categoria: 'Formación', titulo: 'Las claves del alma', descripcion: 'Guía para formadoras: cómo ayudar a conquistar el recogimiento interior.', tipo: 'pdf', fichero: 'las-claves-del-alma.pdf' },
  { categoria: 'Formación', titulo: 'Órbita', descripcion: 'Formación para atender a las supernumerarias.', tipo: 'pdf', fichero: 'orbita.pdf' },
  { categoria: 'Vídeos', titulo: 'Sesión de don Nicolás', descripcion: 'Papel de la labor de SR en la actualidad.', tipo: 'video', url: 'https://drive.google.com/file/d/158lHqLxhw-tRfWpwrxeAx_9zIob6BCKQ/view' },
  { categoria: 'Vídeos', titulo: 'Dimensión afectiva en la vida interior (1)', descripcion: 'Don Carlos Villar. Primera parte.', tipo: 'video', url: 'https://youtu.be/3YTwdsU8YbQ' },
  { categoria: 'Vídeos', titulo: 'Dimensión afectiva en la vida interior (2)', descripcion: 'Don Carlos Villar. Segunda parte.', tipo: 'video', url: 'https://youtu.be/lgobCf-LC0Q?t=13' },
  { categoria: 'Webs', titulo: 'Zooming', descripcion: 'Estancias en Administraciones: cabeza, corazón y manos.', tipo: 'web', url: 'https://zooming.fasefundacion.org/' },
];

