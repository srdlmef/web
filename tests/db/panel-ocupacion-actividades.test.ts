import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, reservas } from '@/db/esquema';
import { buzonFalso } from '@/lib/correo';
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

test('ocupacionPanel: editable salvo origen actividad; casasSolicitables excluye externas', async () => {
  const casa = await crearCasa();
  await crearCasa({ solicitable: false });
  await db.insert(reservas).values(reservaBase(casa, '2027-06-01', '2027-06-02', 'aprobada'));
  await crearReservaPendiente({ casaId: casa.id, desde: '2027-06-10', hasta: '2027-06-11' });
  await db.insert(reservas).values({ ...reservaBase(casa, '2027-06-20', '2027-06-21', 'aprobada'), origen: 'actividad' });
  const filas = await ocupacionPanel(casa.id);
  expect(filas.map((f) => [f.origen, f.editable])).toEqual([['panel', true], ['web', true], ['actividad', false]]);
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

test('eliminar una ocupación de solicitud web exige motivo, cancela y notifica', async () => {
  buzonFalso.length = 0;
  const casa = await crearCasa();
  const id = await crearReservaPendiente({ casaId: casa.id, desde: '2027-08-01', hasta: '2027-08-02' });
  const sin = await ocu.borrarOcupacionAccion(fd({ id: String(id) }));
  expect(sin.errores?.form).toBe('Escribe el motivo.');
  expect((await db.select().from(reservas).where(eq(reservas.id, id)))[0].estado).toBe('pendiente');
  expect((await ocu.borrarOcupacionAccion(fd({ id: String(id), motivo: 'Obras en la casa' }))).ok).toBe(true);
  expect((await db.select().from(reservas).where(eq(reservas.id, id)))[0]).toMatchObject({ estado: 'denegada', motivo: 'Obras en la casa' });
  expect(buzonFalso.length).toBeGreaterThan(0);
});

test('eliminar una ocupación de actividad elimina también la actividad', async () => {
  const casa = await crearCasa();
  await db.insert(actividades).values({ ...ACT, casaId: casa.id });
  const [a] = await db.select().from(actividades);
  await db.insert(reservas).values({ ...reservaBase(casa, '2027-05-10', '2027-05-12', 'aprobada'), origen: 'actividad', actividadId: a.id });
  const [r] = await db.select().from(reservas);
  expect((await ocu.borrarOcupacionAccion(fd({ id: String(r.id) }))).ok).toBe(true);
  expect(await db.select().from(actividades)).toHaveLength(0);
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('editar una ocupación de solicitud web: avisa por correo solo si se pide', async () => {
  buzonFalso.length = 0;
  const casa = await crearCasa();
  const id = await crearReservaPendiente({ casaId: casa.id, desde: '2027-09-01', hasta: '2027-09-02' });
  const [antes] = await db.select().from(reservas).where(eq(reservas.id, id));
  const base = { id: String(id), casaId: String(casa.id), desde: '2027-09-01', hasta: '2027-09-03', tipo: 'Convivencia', centro: 'otro', centroOtro: 'Z' };
  expect((await ocu.guardarOcupacionAccion({}, fd({ ...base, avisar: '0' }))).ok).toBe(true);
  expect(buzonFalso).toHaveLength(0);
  const [r] = await db.select().from(reservas).where(eq(reservas.id, id));
  expect(r).toMatchObject({ origen: 'web', estado: antes.estado, hasta: '2027-09-03', contactoEmail: antes.contactoEmail });
  expect((await ocu.guardarOcupacionAccion({}, fd({ ...base, hasta: '2027-09-04', avisar: '1' }))).ok).toBe(true);
  expect(buzonFalso).toHaveLength(1);
  expect(buzonFalso[0].to).toBe(antes.contactoEmail);
});

test('si el correo falla al editar una solicitud web, se guarda y se devuelve un aviso', async () => {
  const casa = await crearCasa();
  const id = await crearReservaPendiente({ casaId: casa.id, desde: '2027-10-01', hasta: '2027-10-02' });
  const antes = process.env.MAIL_TRANSPORT;
  process.env.MAIL_TRANSPORT = 'roto';
  try {
    const r = await ocu.guardarOcupacionAccion({}, fd({ id: String(id), casaId: String(casa.id), desde: '2027-10-01', hasta: '2027-10-05', tipo: 'Convivencia', centro: 'otro', centroOtro: 'Z', avisar: '1' }));
    expect(r).toMatchObject({ ok: true, aviso: expect.stringContaining('no se ha podido enviar el correo') });
  } finally {
    process.env.MAIL_TRANSPORT = antes;
  }
  const [fila] = await db.select().from(reservas).where(eq(reservas.id, id));
  expect(fila).toMatchObject({ hasta: '2027-10-05', correoPendiente: false });
});

test('no se puede crear una ocupación con fecha de inicio pasada ni mover una al pasado', async () => {
  const casa = await crearCasa();
  const base = { casaId: String(casa.id), tipo: 'Convivencia', centro: 'otro', centroOtro: 'Z' };
  const n = await ocu.guardarOcupacionAccion({}, fd({ ...base, desde: '2020-01-01', hasta: '2020-01-02' }));
  expect(n.errores?.desde).toBeTruthy();
  expect(await db.select().from(reservas)).toHaveLength(0);
  const [r] = await db.insert(reservas).values(reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada')).returning();
  const e = await ocu.guardarOcupacionAccion({}, fd({ ...base, id: String(r.id), desde: '2020-01-01', hasta: '2020-01-02' }));
  expect(e.errores?.hasta).toBeTruthy();
});

test('actividades: no se crean con inicio pasado ni se mueven al pasado', async () => {
  const n = await act.guardarActividadAccion({}, fd({ ...ACT, desde: '2020-01-01', hasta: '2020-01-02', casaId: '' }));
  expect(n.errores?.desde).toBeTruthy();
  expect(await db.select().from(actividades)).toHaveLength(0);
  expect((await act.guardarActividadAccion({}, fd({ ...ACT, casaId: '' }))).ok).toBe(true);
  const [a] = await db.select().from(actividades);
  const e = await act.guardarActividadAccion({}, fd({ ...ACT, id: String(a.id), desde: '2020-01-01', hasta: '2020-01-02', casaId: '' }));
  expect(e.errores?.hasta).toBeTruthy();
});
