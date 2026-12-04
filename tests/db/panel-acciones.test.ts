import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { pool } from '@/db';
import { buzonFalso } from '@/lib/correo';
import { hoyMadrid, sumarDias } from '@/lib/fechas';
import { crearCasa, crearReservaPendiente, leerReserva, limpiarBD, reservaBase } from '../helpers/bd';
import { db } from '@/db';
import { reservas } from '@/db/esquema';

const sesion = vi.hoisted(() => ({ actual: null as null | { user?: { email?: string | null } } }));
vi.mock('@/auth', () => ({ auth: async () => sesion.actual }));
const revalidar = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidatePath: revalidar }));

const { aceptarAccion, denegarAccion, cancelarAccion, reenviarAccion } = await import('@/app/panel/(privado)/acciones');
const { solicitudesPanel } = await import('@/lib/consultas');

beforeEach(async () => {
  await limpiarBD();
  buzonFalso.length = 0;
  revalidar.mockClear();
  sesion.actual = { user: { email: 'srdlmef@gmail.com' } };
});
afterAll(() => pool.end());

const fd = (p: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(p)) f.set(k, v);
  return f;
};
const redirigeAEntrar = expect.objectContaining({ message: 'NEXT_REDIRECT', digest: expect.stringContaining('/panel/entrar') });

test('sin sesión: todas las acciones redirigen a /panel/entrar y nada cambia', async () => {
  const id = await crearReservaPendiente({ correoPendiente: true });
  const casa = await crearCasa();
  const [ap] = await db.insert(reservas).values({ ...reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada'), origen: 'web' }).returning();
  sesion.actual = null;
  await expect(aceptarAccion(fd({ id: String(id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(denegarAccion(fd({ id: String(id), motivo: 'x' }))).rejects.toEqual(redirigeAEntrar);
  await expect(reenviarAccion(fd({ id: String(id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(cancelarAccion(fd({ id: String(ap.id), motivo: 'x' }))).rejects.toEqual(redirigeAEntrar);
  expect((await leerReserva(id)).estado).toBe('pendiente');
  expect((await leerReserva(id)).correoPendiente).toBe(true);
  expect((await leerReserva(ap.id)).estado).toBe('aprobada');
  expect(buzonFalso).toHaveLength(0);
  expect(revalidar).not.toHaveBeenCalled();
});

test('con sesión de otra cuenta: todas las acciones redirigen y nada cambia', async () => {
  const id = await crearReservaPendiente({ correoPendiente: true });
  const casa = await crearCasa();
  const [ap] = await db.insert(reservas).values({ ...reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada'), origen: 'web' }).returning();
  sesion.actual = { user: { email: 'otra@y.es' } };
  await expect(aceptarAccion(fd({ id: String(id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(denegarAccion(fd({ id: String(id), motivo: 'x' }))).rejects.toEqual(redirigeAEntrar);
  await expect(reenviarAccion(fd({ id: String(id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(cancelarAccion(fd({ id: String(ap.id), motivo: 'x' }))).rejects.toEqual(redirigeAEntrar);
  expect((await leerReserva(id)).estado).toBe('pendiente');
  expect((await leerReserva(id)).correoPendiente).toBe(true);
  expect((await leerReserva(ap.id)).estado).toBe('aprobada');
  expect(buzonFalso).toHaveLength(0);
  expect(revalidar).not.toHaveBeenCalled();
});

test('sesión sin correo: redirige', async () => {
  const id = await crearReservaPendiente();
  sesion.actual = { user: {} };
  await expect(aceptarAccion(fd({ id: String(id) }))).rejects.toEqual(redirigeAEntrar);
  expect((await leerReserva(id)).estado).toBe('pendiente');
});

test('admin: aceptar aprueba, avisa y revalida', async () => {
  const id = await crearReservaPendiente();
  expect(await aceptarAccion(fd({ id: String(id) }))).toEqual({});
  expect((await leerReserva(id)).estado).toBe('aprobada');
  expect(buzonFalso.map((m) => m.subject)).toEqual([expect.stringMatching(/^Solicitud aprobada/)]);
  expect(revalidar).toHaveBeenCalledWith('/panel');
  expect(revalidar).toHaveBeenCalledWith('/');
});

test('admin: denegar sin motivo (o solo espacios) no cambia nada', async () => {
  const id = await crearReservaPendiente();
  expect((await denegarAccion(fd({ id: String(id) }))).error).toBe('Escribe el motivo.');
  expect((await denegarAccion(fd({ id: String(id), motivo: '   ' }))).error).toBe('Escribe el motivo.');
  expect((await leerReserva(id)).estado).toBe('pendiente');
  expect(buzonFalso).toHaveLength(0);
});

test('admin: denegar con motivo guarda el motivo recortado', async () => {
  const id = await crearReservaPendiente();
  expect(await denegarAccion(fd({ id: String(id), motivo: '  Fechas comprometidas ' }))).toEqual({});
  const r = await leerReserva(id);
  expect([r.estado, r.motivo]).toEqual(['denegada', 'Fechas comprometidas']);
});

test('admin: cancelar exige motivo y solo vale para aprobadas de la web', async () => {
  const casa = await crearCasa();
  const [web] = await db.insert(reservas).values({ ...reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada'), origen: 'web', contactoEmail: 'a@b.es', contactoNombre: 'A' }).returning();
  const [panel] = await db.insert(reservas).values(reservaBase(casa, '2027-04-01', '2027-04-02', 'aprobada')).returning();
  expect((await cancelarAccion(fd({ id: String(web.id), motivo: '' }))).error).toBe('Escribe el motivo.');
  expect((await leerReserva(web.id)).estado).toBe('aprobada');
  expect(await cancelarAccion(fd({ id: String(web.id), motivo: 'Obras' }))).toEqual({});
  expect((await leerReserva(web.id)).estado).toBe('cancelada');
  expect((await cancelarAccion(fd({ id: String(panel.id), motivo: 'x' }))).error).toBeDefined();
  expect((await leerReserva(panel.id)).estado).toBe('aprobada');
});

test('admin: id inválido o ya resuelto devuelve error sin lanzar', async () => {
  const id = await crearReservaPendiente();
  for (const v of ['', 'abc', '-1', '1.5', '99999999999', '9999']) {
    expect((await aceptarAccion(fd({ id: v }))).error).toBeDefined();
  }
  await aceptarAccion(fd({ id: String(id) }));
  expect((await aceptarAccion(fd({ id: String(id) }))).error).toBe('Esta solicitud ya no está pendiente.');
});

test('admin: reenviar solo para web con correo pendiente', async () => {
  const id = await crearReservaPendiente({ correoPendiente: true });
  expect(await reenviarAccion(fd({ id: String(id) }))).toEqual({});
  expect((await leerReserva(id)).correoPendiente).toBe(false);
  expect(buzonFalso).toHaveLength(2);
  const casa = await crearCasa();
  const [panel] = await db.insert(reservas).values({ ...reservaBase(casa, '2027-04-01', '2027-04-02', 'aprobada'), correoPendiente: true }).returning();
  expect((await reenviarAccion(fd({ id: String(panel.id) }))).error).toBeDefined();
  expect((await reenviarAccion(fd({ id: String(id) }))).error).toBeDefined();
  expect(buzonFalso).toHaveLength(2);
});

test('solicitudesPanel: pendientes por antigüedad, historial filtrable y sin respuesta', async () => {
  const hoy = hoyMadrid();
  const casa = await crearCasa({ nombre: 'Molino Viejo' });
  const vieja = await crearReservaPendiente({ casaId: casa.id, desde: sumarDias(hoy, -5), hasta: sumarDias(hoy, -3), creada: new Date('2026-01-01') });
  const nueva = await crearReservaPendiente({ desde: sumarDias(hoy, 10), hasta: sumarDias(hoy, 11), creada: new Date('2026-06-01'), contactoEmail: 'luisa@x.es' });
  await db.insert(reservas).values([
    { ...reservaBase(casa, '2027-05-01', '2027-05-02', 'denegada'), origen: 'web', contactoNombre: 'Pilar', contactoEmail: 'pilar@x.es' },
    { ...reservaBase(casa, '2027-06-01', '2027-06-02', 'aprobada'), origen: 'web', centroOtro: 'Jarama', contactoNombre: 'Rosa', contactoEmail: 'rosa@x.es' },
    reservaBase(casa, '2027-07-01', '2027-07-02', 'aprobada'),
  ]);
  const r = await solicitudesPanel();
  expect(r.pendientes.map((s) => [s.id, s.sinRespuesta])).toEqual([[vieja, true], [nueva, false]]);
  expect(r.pendientes[1].contactoEmail).toBe('luisa@x.es');
  expect(r.historial.map((s) => s.contactoNombre).sort()).toEqual(['Pilar', 'Rosa']);
  expect((await solicitudesPanel('jarama')).historial.map((s) => s.contactoNombre)).toEqual(['Rosa']);
  expect((await solicitudesPanel('PILAR@')).historial.map((s) => s.contactoNombre)).toEqual(['Pilar']);
  expect((await solicitudesPanel('molino')).historial).toHaveLength(2);
  expect((await solicitudesPanel('molino')).pendientes).toHaveLength(2);
});

test('/panel/solicitudes/[id]: id acotado, solo solicitudes de la web y solo con sesión de admin', async () => {
  const { default: Solicitud } = await import('@/app/panel/solicitudes/[id]/page');
  const abrir = (id: string) => Solicitud({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });
  const noExiste = expect.objectContaining({ digest: expect.stringContaining('404') });
  const id = await crearReservaPendiente();
  const [panel] = await db.insert(reservas).values(reservaBase(await crearCasa(), '2027-04-01', '2027-04-02', 'aprobada')).returning();
  expect(await abrir(String(id))).toBeTruthy();
  for (const v of ['abc', '0', '-1', '1e3', '9999999999', '9999', String(panel.id)]) await expect(abrir(v)).rejects.toEqual(noExiste);
  sesion.actual = null;
  await expect(abrir(String(id))).rejects.toEqual(expect.objectContaining({ digest: expect.stringContaining(`/panel/entrar?desde=%2Fpanel%2Fsolicitudes%2F${id};`) }));
  await expect(abrir('abc')).rejects.toEqual(expect.objectContaining({ digest: expect.stringContaining('/panel/entrar?desde=%2Fpanel;') }));
  const { default: Marco } = await import('@/app/panel/solicitudes/[id]/layout');
  await expect(Marco({ params: Promise.resolve({ id: String(id) }), children: null })).rejects
    .toEqual(expect.objectContaining({ digest: expect.stringContaining(`/panel/entrar?desde=%2Fpanel%2Fsolicitudes%2F${id};`) }));
});
