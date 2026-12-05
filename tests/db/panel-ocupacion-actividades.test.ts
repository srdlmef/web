import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, reservas } from '@/db/esquema';
import { crearCasa, crearCentro, crearReservaPendiente, limpiarBD, reservaBase } from '../helpers/bd';

const sesion = vi.hoisted(() => ({ actual: null as null | { user?: { email?: string | null } } }));
vi.mock('@/auth', () => ({ auth: async () => sesion.actual }));
const revalidar = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidatePath: revalidar }));

const ocu = await import('@/app/panel/(privado)/ocupacion/acciones');
const act = await import('@/app/panel/(privado)/actividades/acciones');
const { ocupacionPanel, casasSolicitables } = await import('@/lib/consultas');

beforeEach(async () => {
  await limpiarBD();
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
const ACT = { titulo: 'Retiro', desde: '2027-05-10', hasta: '2027-05-12', lugar: 'Madrid', organiza: 'delegacion' as const, para: 'Todos' };

test('sin sesión: ninguna acción guarda ni borra', async () => {
  const casa = await crearCasa();
  const [r] = await db.insert(reservas).values(reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada')).returning();
  const [a] = await db.insert(actividades).values({ ...ACT, lugar: 'x' }).returning();
  sesion.actual = null;
  await expect(ocu.guardarOcupacionAccion({}, fd({ casaId: String(casa.id), desde: '2027-04-01', hasta: '2027-04-02', tipo: 'Convivencia', centro: 'otro', centroOtro: 'X' }))).rejects.toEqual(redirigeAEntrar);
  await expect(ocu.borrarOcupacionAccion(fd({ id: String(r.id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(act.guardarActividadAccion({}, fd({ ...ACT, casaId: '' }))).rejects.toEqual(redirigeAEntrar);
  await expect(act.ocultarActividadAccion(fd({ id: String(a.id), visible: 'false' }))).rejects.toEqual(redirigeAEntrar);
  await expect(act.borrarActividadAccion(fd({ id: String(a.id) }))).rejects.toEqual(redirigeAEntrar);
  expect(await db.select().from(reservas)).toHaveLength(1);
  expect(await db.select().from(actividades)).toHaveLength(1);
  expect(revalidar).not.toHaveBeenCalled();
});

test('guardarActividadAccion que choca devuelve el mensaje literal con el choque', async () => {
  const casa = await crearCasa();
  await db.insert(reservas).values(reservaBase(casa, '2027-05-11', '2027-05-14', 'aprobada'));
  const r = await act.guardarActividadAccion({}, fd({ ...ACT, casaId: String(casa.id) }));
  expect(r.errores?.form).toBe('Choca con Convivencia, 11–14 may (aprobada).');
  expect(await db.select().from(actividades)).toHaveLength(0);
});

test('guardarActividadAccion crea la actividad y su reserva enlazada', async () => {
  const casa = await crearCasa();
  const r = await act.guardarActividadAccion({}, fd({ ...ACT, casaId: String(casa.id) }));
  expect(r.ok).toBe(true);
  const [a] = await db.select().from(actividades);
  expect((await db.select().from(reservas).where(eq(reservas.actividadId, a.id)))[0].origen).toBe('actividad');
  expect(revalidar).toHaveBeenCalledWith('/');
});

test('actividad: valida fechas, campos y casa sin 500', async () => {
  const r = await act.guardarActividadAccion({}, fd({ ...ACT, titulo: ' ', desde: '2027-05-12', hasta: '2027-05-10', casaId: '9999', organiza: 'x' }));
  expect(Object.keys(r.errores!).sort()).toEqual(['casaId', 'hasta', 'organiza', 'titulo']);
  const r2 = await act.guardarActividadAccion({}, fd({ ...ACT, desde: '2027-02-30', casaId: '' }));
  expect(r2.errores?.desde).toBeTruthy();
});

test('actividad: ocultar, mostrar y borrar', async () => {
  const [a] = await db.insert(actividades).values({ ...ACT }).returning();
  await act.ocultarActividadAccion(fd({ id: String(a.id), visible: 'false' }));
  expect((await db.select().from(actividades))[0].visible).toBe(false);
  await act.ocultarActividadAccion(fd({ id: String(a.id), visible: 'true' }));
  expect((await db.select().from(actividades))[0].visible).toBe(true);
  await act.borrarActividadAccion(fd({ id: String(a.id) }));
  expect(await db.select().from(actividades)).toHaveLength(0);
});

test('guardarOcupacionAccion crea, edita y borra una ocupación de panel', async () => {
  const casa = await crearCasa();
  const centro = await crearCentro();
  const base = { casaId: String(casa.id), desde: '2027-04-01', hasta: '2027-04-02', tipo: 'Convivencia', centro: String(centro.id) };
  expect((await ocu.guardarOcupacionAccion({}, fd(base))).ok).toBe(true);
  const [r] = await db.select().from(reservas);
  expect(r).toMatchObject({ origen: 'panel', estado: 'aprobada', centroId: centro.id });
  expect((await ocu.guardarOcupacionAccion({}, fd({ ...base, id: String(r.id), tipo: 'otro', tipoOtro: 'Taller', hasta: '2027-04-03' }))).ok).toBe(true);
  expect((await db.select().from(reservas))[0]).toMatchObject({ tipoActividad: 'Taller', hasta: '2027-04-03' });
  await ocu.borrarOcupacionAccion(fd({ id: String(r.id) }));
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('ocupación: choque, casa no solicitable y entradas malas no fallan', async () => {
  const casa = await crearCasa();
  const externa = await crearCasa({ solicitable: false });
  await db.insert(reservas).values(reservaBase(casa, '2027-04-01', '2027-04-05', 'aprobada'));
  const base = { desde: '2027-04-04', hasta: '2027-04-06', tipo: 'Convivencia', centro: 'otro', centroOtro: 'Z' };
  const c = await ocu.guardarOcupacionAccion({}, fd({ ...base, casaId: String(casa.id) }));
  expect(c.errores?.form).toBe('Choca con Convivencia, 1–5 abr (aprobada).');
  const e = await ocu.guardarOcupacionAccion({}, fd({ ...base, casaId: String(externa.id) }));
  expect(e.errores?.casaId).toBeTruthy();
  const m = await ocu.guardarOcupacionAccion({}, fd({ casaId: 'abc', desde: 'x', hasta: '', tipo: 'otro', centro: '999' }));
  expect(Object.keys(m.errores!).sort()).toEqual(['casaId', 'centro', 'desde', 'hasta', 'tipoOtro']);
  const n = await ocu.guardarOcupacionAccion({}, fd({ ...base, casaId: String(casa.id), desde: '2027-04-09', hasta: '2027-04-08' }));
  expect(n.errores?.hasta).toBeTruthy();
});

test('ocupacionPanel: editable solo en origen panel; casasSolicitables excluye externas', async () => {
  const casa = await crearCasa();
  await crearCasa({ solicitable: false });
  await db.insert(reservas).values(reservaBase(casa, '2027-06-01', '2027-06-02', 'aprobada'));
  await crearReservaPendiente({ casaId: casa.id, desde: '2027-06-10', hasta: '2027-06-11' });
  await db.insert(reservas).values({ ...reservaBase(casa, '2027-06-20', '2027-06-21', 'aprobada'), origen: 'actividad' });
  const filas = await ocupacionPanel(casa.id);
  expect(filas.map((f) => [f.origen, f.editable])).toEqual([['panel', true], ['web', false], ['actividad', false]]);
  expect(await casasSolicitables()).toHaveLength(1);
});

test('actividad en casa externa: conserva casaId, no crea reserva y la edición lo mantiene', async () => {
  const externa = await crearCasa({ solicitable: false });
  expect((await act.guardarActividadAccion({}, fd({ ...ACT, casaId: String(externa.id) }))).ok).toBe(true);
  const [a] = await db.select().from(actividades);
  expect(a.casaId).toBe(externa.id);
  expect(await db.select().from(reservas)).toHaveLength(0);
  expect((await act.guardarActividadAccion({}, fd({ ...ACT, id: String(a.id), titulo: 'Otro', casaId: String(externa.id) }))).ok).toBe(true);
  expect((await db.select().from(actividades))[0]).toMatchObject({ titulo: 'Otro', casaId: externa.id });
  expect(await db.select().from(reservas)).toHaveLength(0);
});
