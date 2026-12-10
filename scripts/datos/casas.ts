import type { NuevaCasa } from '@/db/esquema';

export const CASAS = [
  {
    slug: 'los-fresnos', nombre: 'Los Fresnos', codigo: 'LF', color: '#1d5fbf', zona: 'Segovia', lugar: 'Calle Serrano, s/n, San Rafael',
    plazas: 21, solicitable: true, orden: 0,
    descripcion: 'Dejan la cena hecha, pero hay que calentarla, y también el desayuno. Hay que llevar sábanas, toallas y formas. Las llaves se recogen y se devuelven en la delegación.',
  },
  {
    slug: 'azuqueca', nombre: 'Azuqueca', codigo: 'AZ', color: '#b8641b', zona: 'Guadalajara', lugar: '',
    plazas: 14, solicitable: true, orden: 1,
    descripcion: 'No hay administración: cada actividad organiza la comida. Hay cocina y material básico para cocinar, y se puede encargar a algún restaurante cercano. Hay que llevar sábanas, toallas y formas.',
  },
  {
    slug: 'molino-pb', nombre: 'Molino Pb', codigo: 'MV', color: '#0b6e4f', zona: 'Segovia', lugar: '40421 Ortigosa del Monte',
    plazas: 54, solicitable: true, orden: 2, contacto: '921 48 90 59',
    descripcion: 'Horario: desayuno a las 9:45, comida a las 14:00, merienda desde las 16:00 y cena a las 20:45. Hay que llevar sábanas.',
  },
  { slug: 'airaga', nombre: 'Airaga', codigo: 'AI', color: '#6b4fa0', zona: 'Canarias', lugar: '', solicitable: true, visible: false, orden: 3 },
  {
    slug: 'torreciudad', nombre: 'Torreciudad', codigo: 'TC', color: '#6d5640', zona: 'Huesca', lugar: 'Secastilla',
    solicitable: false, urlExterna: 'https://torreciudad.org', orden: 4, contacto: '974 304 025',
    descripcion: 'Santuario con alojamientos cercanos (Bancales, Ibones, apartamentos de El Grado y casas rurales de la zona). Cada alojamiento se reserva directamente.',
  },
  {
    slug: 'solavieya', nombre: 'Solavieya', codigo: 'SO', color: '#1f8a86', zona: 'Asturias', lugar: '',
    plazas: 13, solicitable: false, urlExterna: 'https://www.solavieya.org', orden: 5, contacto: 'info@solavieya.org',
    descripcion: 'Casita con cocina (microondas y nevera): 3 habitaciones con dos literas cada una y una cama plegable. Cada asistente lleva saco y toallas. 6 € por persona y día, con un mínimo de 50 €. En la web está el calendario de actividades de la residencia.',
  },
  {
    slug: 'el-llendon', nombre: 'El Llendón', codigo: 'LL', color: '#8c2f39', zona: 'Asturias', lugar: '',
    plazas: 15, solicitable: false, orden: 6, contacto: 'asociacionelllendon@gmail.com',
    descripcion: 'Pabellón con cocina (microondas y nevera): 2 habitaciones individuales, 1 habitación con 4 literas de 3 y un sofá cama. Cada asistente lleva saco y toallas. 6 € por persona y día, con un mínimo de 50 €.',
  },
  { slug: 'arona', nombre: 'Arona', codigo: 'AR', color: '#0e7490', zona: 'Canarias', lugar: '', solicitable: true, visible: false, orden: 7 },
] satisfies NuevaCasa[];
