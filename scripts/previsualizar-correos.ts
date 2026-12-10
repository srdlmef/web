import { mkdirSync, writeFileSync } from 'node:fs';
import { plantillas, type EventoCorreo } from '../src/lib/correo';

const d = {
  id: 1, casa: 'Los Fresnos', desde: '2027-01-15', hasta: '2027-01-17', tipoActividad: 'Convivencia',
  centro: 'Zurbarán', contactoNombre: 'Ana', contactoEmail: 'ana@example.com', motivo: 'Fechas ocupadas',
};
mkdirSync('tmp-correos', { recursive: true });
for (const e of ['recibida', 'aprobada', 'denegada', 'modificada', 'cancelada'] as EventoCorreo[])
  plantillas(e, d, 'http://localhost:3000', 'admin@example.com').forEach((m, i) => writeFileSync(`tmp-correos/${e}-${i}.html`, m.html!));
