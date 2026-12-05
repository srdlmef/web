import { expect, test } from 'vitest';
import { plantillas, type DatosCorreo } from '@/lib/correo';

const d: DatosCorreo = {
  id: 42, casa: 'Los Fresnos', desde: '2027-01-15', hasta: '2027-01-17', tipoActividad: 'Convivencia',
  centro: 'Zurbarán', contactoNombre: 'Ana', contactoEmail: 'ana@example.com', motivo: 'Fechas ocupadas',
};
const BUZON = 'srdlmef@gmail.com';

test('recibida: acuse a la solicitante y aviso al buzón con enlace', () => {
  const m = plantillas('recibida', d, 'https://x.vercel.app', BUZON);
  expect(m).toHaveLength(2);
  expect(m[0].to).toBe('ana@example.com');
  expect(m[0].subject).toBe('Hemos recibido tu solicitud de Los Fresnos');
  expect(m[0].text).toContain('confirmará');
  expect(m[1].to).toBe(BUZON);
  expect(m[1].subject).toBe('Nueva solicitud: Los Fresnos, 15–17 ene');
  expect(m[1].text).toContain('https://x.vercel.app/panel/solicitudes/42');
});

test('denegada y cancelada llevan el motivo y los asuntos literales', () => {
  const [den] = plantillas('denegada', d, 'https://x.vercel.app', BUZON);
  expect(den.subject).toBe('Solicitud denegada: Los Fresnos, 15–17 ene');
  expect(den.text).toContain('Fechas ocupadas');
  const [can] = plantillas('cancelada', d, 'https://x.vercel.app', BUZON);
  expect(can.subject).toBe('Reserva cancelada: Los Fresnos, 15–17 ene');
  expect(can.text).toContain('Fechas ocupadas');
});

test('aprobada sin motivo; cuerpos con fecha larga, tipo y centro; un destinatario por mensaje', () => {
  for (const e of ['recibida', 'aprobada', 'denegada', 'cancelada'] as const) {
    for (const m of plantillas(e, { ...d, motivo: null }, 'https://x.vercel.app', BUZON)) {
      expect(m.to).not.toMatch(/[,;]/);
      expect(m.text).toContain('viernes 15 de enero');
      expect(m.text).toContain('Convivencia');
      expect(m.text).toContain('Zurbarán');
    }
  }
  const [ap] = plantillas('aprobada', { ...d, motivo: null }, 'https://x.vercel.app', BUZON);
  expect(ap.subject).toBe('Solicitud aprobada: Los Fresnos, 15–17 ene');
  expect(ap.text).not.toContain('Motivo');
});
