// Datos de ejemplo: casas dlmEf, centros, fechas y personas se sustituirán por los reales.
window.SR = {
  hoy: '2026-12-04',
  centros: [
    'Asociación Aldaba',
    'Colegio Mayor Almenara',
    'Club Albor',
    'Asociación Ribera',
    'Colegio Mayor Arlanza',
    'Asociación Brezo'
  ],
  tipos: ['Curso de retiro', 'Convivencia', 'Jornadas de reflexión'],
  casas: [
    { id: 'molinoviejo', nombre: 'Molinoviejo', code: 'MV', color: '#0b6e4f', zona: 'Segovia', lugar: 'Ortigosa del Monte', plazas: 60, web: true,
      texto: 'Casa de retiros en la sierra, con capilla, salas de charla y jardín. A una hora de Madrid.' },
    { id: 'la-alameda', nombre: 'La Alameda', code: 'AL', color: '#1d5fbf', zona: 'Madrid', lugar: 'Collado Villalba', plazas: 36, web: true,
      texto: 'Casa pequeña para convivencias de fin de semana. Habitaciones dobles y triples.' },
    { id: 'el-rincon', nombre: 'El Rincón', code: 'RI', color: '#b8641b', zona: 'Ávila', lugar: 'Navaluenga', plazas: 28, web: true,
      texto: 'Casa de campo junto al río Alberche. Ideal para grupos de colegio.' },
    { id: 'torreciudad', nombre: 'Torreciudad', code: 'TC', color: '#6d5640', zona: 'Huesca', lugar: 'Secastilla', plazas: null, web: false,
      url: 'https://www.torreciudad.org', texto: 'Santuario con alojamientos cercanos. Se reserva directamente con el santuario.' },
    { id: 'solavieya', nombre: 'Solavieya', code: 'SO', color: '#1f8a86', zona: 'Asturias', lugar: 'Gijón', plazas: null, web: false,
      url: null, texto: 'Casa de convivencias en Asturias. Se reserva en su web.' },
    { id: 'el-llendon', nombre: 'El Llendón', code: 'LL', color: '#8c2f39', zona: 'Asturias', lugar: 'Oviedo', plazas: null, web: false,
      url: null, texto: 'Casa de convivencias en Asturias. Se reserva en su web.' }
  ],
  reservas: [
    { id: 'r1', casa: 'molinoviejo', desde: '2026-12-11', hasta: '2026-12-13', tipo: 'Convivencia', centro: 'Club Albor', estado: 'aprobada' },
    { id: 'r2', casa: 'la-alameda', desde: '2026-12-18', hasta: '2026-12-20', tipo: 'Curso de retiro', centro: 'Asociación Brezo', estado: 'aprobada' },
    { id: 'r3', casa: 'el-rincon', desde: '2026-12-27', hasta: '2026-12-30', tipo: 'Convivencia', centro: 'Club Albor', estado: 'aprobada' },
    { id: 'r4', casa: 'molinoviejo', desde: '2027-01-08', hasta: '2027-01-10', tipo: 'Curso de retiro', centro: 'Colegio Mayor Almenara', estado: 'aprobada' },
    { id: 'r5', casa: 'la-alameda', desde: '2027-01-15', hasta: '2027-01-17', tipo: 'Convivencia', centro: 'Colegio Mayor Arlanza', estado: 'pendiente',
      contacto: 'Marta Gil Ortega', email: 'marta.gil@ejemplo.com', enviada: '2026-12-02' },
    { id: 'r6', casa: 'molinoviejo', desde: '2027-01-22', hasta: '2027-01-24', tipo: 'Jornadas de reflexión', centro: 'Asociación Ribera', estado: 'pendiente',
      contacto: 'Lucía Martín Sanz', email: 'lucia.martin@ejemplo.com', enviada: '2026-12-03' },
    { id: 'r7', casa: 'el-rincon', desde: '2027-01-29', hasta: '2027-01-31', tipo: 'Jornadas de reflexión', centro: 'Asociación Ribera', estado: 'aprobada' },
    { id: 'r8', casa: 'la-alameda', desde: '2027-02-05', hasta: '2027-02-07', tipo: 'Curso de retiro', centro: 'Asociación Aldaba', estado: 'aprobada' },
    { id: 'r9', casa: 'molinoviejo', desde: '2027-02-12', hasta: '2027-02-14', tipo: 'Convivencia', centro: 'Asociación Aldaba', estado: 'aprobada' }
  ],
  delegacion: [
    { id: 'd1', titulo: 'Encuentro de directoras', desde: '2026-12-14', hasta: '2026-12-14', lugar: 'Madrid', para: 'Directoras' },
    { id: 'd2', titulo: 'Curso de retiro para universitarias', desde: '2027-01-02', hasta: '2027-01-04', lugar: 'Torreciudad', para: 'Universitarias' },
    { id: 'd3', titulo: 'Jornada de formación San Rafael', desde: '2027-01-23', hasta: '2027-01-23', lugar: 'Madrid', para: 'Directoras' },
    { id: 'd4', titulo: 'Convivencia de bachilleres', desde: '2027-02-19', hasta: '2027-02-21', lugar: 'Solavieya', para: 'Bachillerato' },
    { id: 'd5', titulo: 'Semana Santa universitaria', desde: '2027-03-25', hasta: '2027-03-28', lugar: 'Torreciudad', para: 'Universitarias' }
  ],
  // Títulos reales del Padlet; los enlaces se conectarán a los ficheros reales.
  recursos: [
    { cat: 'Círculos', tipo: 'PDF', titulo: 'Guion de círculos de San Rafael', desc: 'Con explicación de cada pregunta.' },
    { cat: 'Círculos', tipo: 'PDF', titulo: 'Guion de círculo del curso profesional', desc: 'Para círculos de profesionales.' },
    { cat: 'Círculos', tipo: 'PDF', titulo: 'Guiones para las charlas de círculo', desc: 'Ayuda para preparar la charla.' },
    { cat: 'Círculos', tipo: 'PDF', titulo: 'Temario de retiros mensuales SR', desc: 'Temario y exámenes.' },
    { cat: 'Libros', tipo: 'PDF', titulo: '110 novelas imprescindibles para una universitaria', desc: 'Lista para universitarias.' },
    { cat: 'Libros', tipo: 'Lista', titulo: '32 libros para bachilleres', desc: 'Lista para chicas de bachillerato.' },
    { cat: 'Libros', tipo: 'Lista', titulo: '22 libros para la ESO', desc: 'Lista para chicas de la ESO.' },
    { cat: 'Libros', tipo: 'Lista', titulo: 'Libros de gente del Opus Dei', desc: 'Recomendaciones.' },
    { cat: 'Formación', tipo: 'PDF', titulo: 'Posible guion de dirección espiritual', desc: 'Guion orientativo.' },
    { cat: 'Formación', tipo: 'PDF', titulo: 'Corazón vibrante', desc: 'Recursos para conversaciones.' },
    { cat: 'Formación', tipo: 'PDF', titulo: 'Las claves del alma', desc: 'Guía para formadoras: cómo ayudar a conquistar el recogimiento interior.' },
    { cat: 'Formación', tipo: 'PDF', titulo: 'Órbita', desc: 'Formación para atender a las supernumerarias.' },
    { cat: 'Vídeos', tipo: 'Vídeo', titulo: 'Sesión de don Nicolás', desc: 'Papel de la labor de SR en la actualidad.' },
    { cat: 'Vídeos', tipo: 'Vídeo', titulo: 'Dimensión afectiva en la vida interior (1)', desc: 'Don Carlos Villar. Primera parte.' },
    { cat: 'Vídeos', tipo: 'Vídeo', titulo: 'Dimensión afectiva en la vida interior (2)', desc: 'Don Carlos Villar. Segunda parte.' },
    { cat: 'Webs', tipo: 'Web', titulo: 'Zooming', desc: 'Estancias en Administraciones: cabeza, corazón y manos.', url: 'https://zooming.fasefundacion.org/' }
  ]
};
