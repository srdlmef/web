import { beforeEach, afterAll, afterEach, expect, test, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { pool, db } from '@/db';
import { reservas } from '@/db/esquema';
import { buzonFalso, enviarCorreos, enviarRecordatorio, eventoDeEstado } from '@/lib/correo';
import { crearCasa, crearCentro, crearReservaPendiente, leerReserva, limpiarBD } from '../helpers/bd';

beforeEach(async () => { await limpiarBD(); buzonFalso.length = 0; });
afterEach(() => vi.unstubAllEnvs());
afterAll(() => pool.end());

const haceDias = (n: number) => new Date(Date.now() - n * 86400000);

test('si el transporte falla, la reserva sigue y queda correoPendiente', async () => {
  vi.stubEnv('MAIL_TRANSPORT', 'roto');
  const id = await crearReservaPendiente();
  expect(await enviarCorreos(id, 'recibida')).toBe(false);
  expect((await leerReserva(id)).correoPendiente).toBe(true);
  expect((await leerReserva(id)).estado).toBe('pendiente');
});

test('el indicador queda en true si la función muere durante el envío', async () => {
  const id = await crearReservaPendiente();
  const original = db.update.bind(db);
  const espia = vi.spyOn(db, 'update')
    .mockImplementationOnce(original)
    .mockImplementationOnce(() => { throw new Error('función muerta'); });
  expect(await enviarCorreos(id, 'recibida')).toBe(false);
  espia.mockRestore();
  expect((await leerReserva(id)).correoPendiente).toBe(true);
});

test('reenviar con transporte bueno limpia correoPendiente', async () => {
  const id = await crearReservaPendiente({ correoPendiente: true });
  expect(await enviarCorreos(id, 'recibida')).toBe(true);
  expect((await leerReserva(id)).correoPendiente).toBe(false);
  expect(buzonFalso.map((m) => m.to)).toEqual(['ana@example.com', 'srdlmef@gmail.com']);
});

test('usa centro.nombre o centroOtro y el remitente configurado', async () => {
  const centro = await crearCentro('Zurbarán');
  const a = await crearReservaPendiente({ centroId: centro.id });
  const b = await crearReservaPendiente({ casaId: (await crearCasa()).id, centroOtro: 'Jarama' });
  await enviarCorreos(a, 'aprobada');
  await enviarCorreos(b, 'aprobada');
  expect(buzonFalso[0].text).toContain('Zurbarán');
  expect(buzonFalso[1].text).toContain('Jarama');
});

test('reserva inexistente: false sin lanzar', async () => {
  expect(await enviarCorreos(9999, 'recibida')).toBe(false);
});

test('eventoDeEstado', () => {
  expect(eventoDeEstado('pendiente')).toBe('recibida');
  expect(eventoDeEstado('denegada')).toBe('denegada');
});

test('recordatorio: incluye pendiente de hace 4 días, excluye la de hace 2 días y la de fechas pasadas; 0 → no envía', async () => {
  const casa = await crearCasa();
  const vieja = await crearReservaPendiente({ casaId: casa.id, desde: '2027-03-01', hasta: '2027-03-02', creada: haceDias(4) });
  await crearReservaPendiente({ casaId: casa.id, desde: '2027-04-01', hasta: '2027-04-02', creada: haceDias(2) });
  await crearReservaPendiente({ casaId: casa.id, desde: '2026-01-01', hasta: '2026-01-02', creada: haceDias(10) });
  expect(await enviarRecordatorio('2026-12-04')).toBe(1);
  expect(buzonFalso).toHaveLength(1);
  expect(buzonFalso[0].to).toBe('srdlmef@gmail.com');
  expect(buzonFalso[0].subject).toBe('Solicitudes pendientes de respuesta (1)');
  expect(buzonFalso[0].text).toContain(`/panel/solicitudes/${vieja}`);

  buzonFalso.length = 0;
  await db.update(reservas).set({ estado: 'aprobada' }).where(eq(reservas.id, vieja));
  expect(await enviarRecordatorio('2026-12-04')).toBe(0);
  expect(buzonFalso).toHaveLength(0);
});
