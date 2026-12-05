import { beforeEach, afterAll, expect, test } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, reservas, type Casa, type NuevaActividad } from '@/db/esquema';
import { borrarActividad, guardarActividad, ocultarActividad } from '@/lib/reservas';
import { crearCasa, crearReservaPendiente, limpiarBD } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

const actividad = (casa: Casa | null, p: Partial<NuevaActividad> = {}): NuevaActividad => ({
  titulo: 'Convivencia universitarias', desde: '2027-04-10', hasta: '2027-04-12', lugar: casa?.nombre ?? 'Fuera',
  casaId: casa?.id ?? null, organiza: 'delegacion', para: 'universitarias', ...p,
});

const reservasDe = (actividadId: number) => db.select().from(reservas).where(eq(reservas.actividadId, actividadId));
const leerActividad = async (id: number) => (await db.select().from(actividades).where(eq(actividades.id, id)))[0];

async function guardada(a: Parameters<typeof guardarActividad>[0]) {
  const r = await guardarActividad(a);
  if (!r.ok) throw new Error(`esperaba ok: ${r.error}`);
  return r.id;
}

test('en casa solicitable crea 1 reserva aprobada enlazada', async () => {
  const c = await crearCasa();
  const id = await guardada(actividad(c));
  const rs = await reservasDe(id);
  expect(rs).toHaveLength(1);
  expect(rs[0]).toMatchObject({
    casaId: c.id, desde: '2027-04-10', hasta: '2027-04-12', estado: 'aprobada', origen: 'actividad',
    tipoActividad: 'Convivencia universitarias',
  });
});

test('editar sus fechas mueve la reserva', async () => {
  const c = await crearCasa();
  const id = await guardada(actividad(c));
  expect(await guardarActividad({ ...actividad(c, { desde: '2027-04-20', hasta: '2027-04-21', titulo: 'Nuevo' }), id }))
    .toEqual({ ok: true, id });
  const rs = await reservasDe(id);
  expect(rs).toHaveLength(1);
  expect(rs[0]).toMatchObject({ desde: '2027-04-20', hasta: '2027-04-21', tipoActividad: 'Nuevo' });
});

test('moverla encima de otra → choque y ni actividad ni reserva cambian', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-04-20', hasta: '2027-04-22', tipoActividad: 'Curso de retiro sg' });
  const id = await guardada(actividad(c));
  const r = await guardarActividad({ ...actividad(c, { desde: '2027-04-21', hasta: '2027-04-23', titulo: 'Movida' }), id });
  expect(r).toEqual({
    ok: false, error: 'choque',
    choque: { texto: 'Curso de retiro sg', desde: '2027-04-20', hasta: '2027-04-22', estado: 'pendiente' },
  });
  expect(await leerActividad(id)).toMatchObject({ titulo: 'Convivencia universitarias', desde: '2027-04-10' });
  expect((await reservasDe(id))[0]).toMatchObject({ desde: '2027-04-10', hasta: '2027-04-12' });
});

test('una nueva que choca no se guarda y el choque muestra el título de la otra actividad', async () => {
  const c = await crearCasa();
  await guardada(actividad(c, { titulo: 'Retiro directoras' }));
  const r = await guardarActividad(actividad(c, { desde: '2027-04-12', hasta: '2027-04-13' }));
  expect(r).toMatchObject({ ok: false, error: 'choque', choque: { texto: 'Retiro directoras', estado: 'aprobada' } });
  expect(await db.select().from(actividades)).toHaveLength(1);
});

test('en casa no solicitable o sin casa → 0 reservas', async () => {
  const externa = await crearCasa({ solicitable: false });
  await guardada(actividad(externa));
  await guardada(actividad(null));
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('si deja de estar en casa solicitable se borra su reserva', async () => {
  const c = await crearCasa();
  const id = await guardada(actividad(c));
  await guardada({ ...actividad(null), id });
  expect(await reservasDe(id)).toHaveLength(0);
});

test('editar una inexistente → no-existe', async () => {
  expect(await guardarActividad({ ...actividad(null), id: 9999 })).toEqual({ ok: false, error: 'no-existe' });
});

test('borrarActividad → 0 reservas', async () => {
  const c = await crearCasa();
  const id = await guardada(actividad(c));
  expect(await borrarActividad(id)).toEqual({ ok: true });
  expect(await db.select().from(reservas)).toHaveLength(0);
  expect(await borrarActividad(id)).toEqual({ ok: false, error: 'no-existe' });
});

test('ocultarActividad mantiene la reserva', async () => {
  const c = await crearCasa();
  const id = await guardada(actividad(c));
  expect(await ocultarActividad(id, false)).toEqual({ ok: true });
  expect((await leerActividad(id)).visible).toBe(false);
  expect(await reservasDe(id)).toHaveLength(1);
});
