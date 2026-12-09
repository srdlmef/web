import { beforeEach, afterAll, expect, test } from 'vitest';
import { db, pool } from '@/db';
import { reservas, type Casa } from '@/db/esquema';
import { buzonFalso } from '@/lib/correo';
import type { SolicitudValida } from '@/lib/validacion';
import {
  aceptar, cancelar, crearSolicitud, denegar, guardarOcupacion, borrarOcupacion, reenviar,
} from '@/lib/reservas';
import { crearCasa, crearReservaPendiente, leerReserva, limpiarBD, reservaBase } from '../helpers/bd';

beforeEach(async () => { await limpiarBD(); buzonFalso.length = 0; });
afterAll(() => pool.end());

const solicitud = (casa: Casa, p: Partial<SolicitudValida> = {}): SolicitudValida => ({
  casaSlug: casa.slug, desde: '2027-03-01', hasta: '2027-03-03', centroId: null, centroOtro: 'Otro centro',
  tipoActividad: 'Convivencia', contactoNombre: 'Ana', contactoEmail: 'ana@example.com', ...p,
});

test('crearSolicitud en casa no solicitable u oculta → no-existe', async () => {
  const a = await crearCasa({ solicitable: false });
  const b = await crearCasa({ visible: false });
  expect(await crearSolicitud(solicitud(a))).toEqual({ ok: false, error: 'no-existe' });
  expect(await crearSolicitud(solicitud(b))).toEqual({ ok: false, error: 'no-existe' });
});

test('crearSolicitud guarda pendiente/web y manda 2 correos', async () => {
  const c = await crearCasa();
  const r = await crearSolicitud(solicitud(c));
  if (!r.ok) throw new Error('esperaba ok');
  const guardada = await leerReserva(r.id);
  expect(guardada).toMatchObject({ estado: 'pendiente', origen: 'web', casaId: c.id, correoPendiente: false });
  expect(buzonFalso).toHaveLength(2);
});

test('dos crearSolicitud solapadas en paralelo → una ok, otra choque', async () => {
  const c = await crearCasa();
  const r = await Promise.all([crearSolicitud(solicitud(c)), crearSolicitud(solicitud(c, { desde: '2027-03-02' }))]);
  expect(r.filter((x) => x.ok)).toHaveLength(1);
  expect(r.find((x) => !x.ok)).toMatchObject({ ok: false, error: 'choque' });
});

test('crearSolicitud que choca devuelve con qué choca', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-03-02', hasta: '2027-03-05', tipoActividad: 'Curso de retiro sr' });
  expect(await crearSolicitud(solicitud(c))).toEqual({
    ok: false, error: 'choque',
    choque: { texto: 'Curso de retiro sr', desde: '2027-03-02', hasta: '2027-03-05', estado: 'pendiente' },
  });
  expect(buzonFalso).toHaveLength(0);
});

test('aceptar → aprobada, resuelta y 1 correo', async () => {
  const id = await crearReservaPendiente();
  expect(await aceptar(id)).toEqual({ ok: true });
  const r = await leerReserva(id);
  expect(r.estado).toBe('aprobada');
  expect(r.resuelta).not.toBeNull();
  expect(buzonFalso).toHaveLength(1);
});

test('aceptar sobre una denegada → estado; sobre una inexistente → no-existe', async () => {
  const id = await crearReservaPendiente({ estado: 'denegada' });
  expect(await aceptar(id)).toEqual({ ok: false, error: 'estado' });
  expect(await aceptar(9999)).toEqual({ ok: false, error: 'no-existe' });
  expect(buzonFalso).toHaveLength(0);
});

test('denegar guarda el motivo y manda el correo', async () => {
  const id = await crearReservaPendiente();
  expect(await denegar(id, 'Casa en obras')).toEqual({ ok: true });
  expect(await leerReserva(id)).toMatchObject({ estado: 'denegada', motivo: 'Casa en obras' });
  expect(buzonFalso).toHaveLength(1);
  expect(buzonFalso[0].text).toContain('Casa en obras');
});

test('cancelar una aprobada web libera las fechas', async () => {
  const c = await crearCasa();
  const id = await crearReservaPendiente({ casaId: c.id, desde: '2027-03-01', hasta: '2027-03-03' });
  await aceptar(id);
  expect(await crearSolicitud(solicitud(c))).toMatchObject({ ok: false, error: 'choque' });
  expect(await cancelar(id, 'Ya no hace falta')).toEqual({ ok: true });
  expect(await leerReserva(id)).toMatchObject({ estado: 'cancelada', motivo: 'Ya no hace falta' });
  expect(await crearSolicitud(solicitud(c))).toMatchObject({ ok: true });
});

test('cancelar una pendiente o una de origen panel → estado', async () => {
  const c = await crearCasa();
  const pendiente = await crearReservaPendiente({ casaId: c.id });
  const panel = await guardarOcupacion({ casaId: c.id, desde: '2027-05-01', hasta: '2027-05-02', tipoActividad: 'Convivencia' });
  if (!panel.ok) throw new Error('esperaba ok');
  expect(await cancelar(pendiente, 'x')).toEqual({ ok: false, error: 'estado' });
  expect(await cancelar(panel.id, 'x')).toEqual({ ok: false, error: 'estado' });
});

test('reenviar manda el correo del estado actual', async () => {
  const id = await crearReservaPendiente({ correoPendiente: true });
  expect(await reenviar(id)).toBe(true);
  expect(buzonFalso).toHaveLength(2);
  expect((await leerReserva(id)).correoPendiente).toBe(false);
  expect(await reenviar(9999)).toBe(false);
});

test('guardarOcupacion crea aprobada/panel sin correos y la edita', async () => {
  const c = await crearCasa();
  const r = await guardarOcupacion({ casaId: c.id, desde: '2027-05-01', hasta: '2027-05-02', tipoActividad: 'Convivencia' });
  if (!r.ok) throw new Error('esperaba ok');
  expect(await leerReserva(r.id)).toMatchObject({ estado: 'aprobada', origen: 'panel' });
  expect(buzonFalso).toHaveLength(0);
  expect(await guardarOcupacion({ id: r.id, casaId: c.id, desde: '2027-05-02', hasta: '2027-05-04', tipoActividad: 'Otro' }))
    .toEqual({ ok: true, id: r.id });
  expect(await leerReserva(r.id)).toMatchObject({ desde: '2027-05-02', hasta: '2027-05-04', tipoActividad: 'Otro' });
});

test('guardarOcupacion solapada con una pendiente → choque con su tipo', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-02-01', hasta: '2027-02-03', tipoActividad: 'Jornadas de reflexión' });
  const r = await guardarOcupacion({ casaId: c.id, desde: '2027-02-03', hasta: '2027-02-04', tipoActividad: 'Convivencia' });
  expect(r).toMatchObject({ ok: false, error: 'choque', choque: { texto: 'Jornadas de reflexión', estado: 'pendiente' } });
});

test('guardarOcupacion edita panel y web pero no actividad; borrarOcupacion solo panel', async () => {
  const c = await crearCasa();
  const web = await crearReservaPendiente({ casaId: c.id });
  const [act] = await db.insert(reservas).values({ ...reservaBase(c, '2027-07-01', '2027-07-02', 'aprobada'), origen: 'actividad' }).returning();
  expect(await guardarOcupacion({ id: act.id, casaId: c.id, desde: '2027-06-01', hasta: '2027-06-02', tipoActividad: 'X' }))
    .toEqual({ ok: false, error: 'estado' });
  expect(await guardarOcupacion({ id: web, casaId: c.id, desde: '2027-06-01', hasta: '2027-06-02', tipoActividad: 'X' }))
    .toEqual({ ok: true, id: web });
  expect(await borrarOcupacion(web)).toEqual({ ok: false, error: 'estado' });
  expect(await borrarOcupacion(9999)).toEqual({ ok: false, error: 'no-existe' });
  expect((await leerReserva(web)).desde).toBe('2027-06-01');
});

test('borrarOcupacion borra una de panel', async () => {
  const c = await crearCasa();
  const r = await guardarOcupacion({ casaId: c.id, desde: '2027-05-01', hasta: '2027-05-02', tipoActividad: 'Convivencia' });
  if (!r.ok) throw new Error('esperaba ok');
  expect(await borrarOcupacion(r.id)).toEqual({ ok: true });
  expect(await leerReserva(r.id)).toBeUndefined();
});
