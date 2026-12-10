import { beforeEach, afterAll, expect, test } from 'vitest';
import { db, pool } from '@/db';
import { reservas } from '@/db/esquema';
import { guardarActividad } from '@/lib/reservas';
import { buscarCasas, casaPorSlug, diasBloqueados, estadoDias, ocupacionCasa, zonas } from '@/lib/consultas';
import { abrirDias, crearCasa as crearCasaBase, crearReservaPendiente, limpiarBD, reservaBase } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

const crearCasa = async (p: Parameters<typeof crearCasaBase>[0] = {}) => {
  const c = await crearCasaBase(p);
  await abrirDias(c.id, '2026-12-01', '2027-03-31');
  return c;
};

test('una casa sin todos los días abiertos no sale como libre', async () => {
  const c = await crearCasaBase();
  await abrirDias(c.id, '2027-03-05', '2027-03-06');
  expect((await buscarCasas({ desde: '2027-03-05', hasta: '2027-03-07' })).solicitables).toHaveLength(0);
  expect((await buscarCasas({ desde: '2027-03-05', hasta: '2027-03-06' })).solicitables).toHaveLength(1);
});

test('una aprobada 15-17 ene saca la casa de solicitables para 17-18 y no para 18-19', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-01-15', '2027-01-17', 'aprobada'));
  expect((await buscarCasas({ desde: '2027-01-17', hasta: '2027-01-18' })).solicitables).toHaveLength(0);
  expect((await buscarCasas({ desde: '2027-01-18', hasta: '2027-01-19' })).solicitables).toHaveLength(1);
  expect((await buscarCasas({})).solicitables).toHaveLength(1);
});

test('una pendiente bloquea y una denegada no', async () => {
  const c = await crearCasa();
  const d = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-02-01', hasta: '2027-02-03' });
  await db.insert(reservas).values(reservaBase(d, '2027-02-01', '2027-02-03', 'denegada'));
  const r = await buscarCasas({ desde: '2027-02-02', hasta: '2027-02-02' });
  expect(r.solicitables.map((x) => x.slug)).toEqual([d.slug]);
});

test('las otras casas no se filtran por fechas, y plazas excluye menos plazas y sin plazas', async () => {
  const ext = await crearCasa({ solicitable: false, plazas: 50 });
  await crearCasa({ solicitable: true, plazas: 36 });
  await crearCasa({ solicitable: true, plazas: null });
  const grande = await crearCasa({ solicitable: true, plazas: 40 });
  const r = await buscarCasas({ plazas: 40, desde: '2027-01-01', hasta: '2027-01-02' });
  expect(r.solicitables.map((x) => x.slug)).toEqual([grande.slug]);
  expect(r.otras.map((x) => x.slug)).toEqual([ext.slug]);
  expect((await buscarCasas({ plazas: 60 })).otras).toHaveLength(0);
});

test('filtra por zona y lista las zonas visibles', async () => {
  await crearCasa({ zona: 'Madrid' });
  await crearCasa({ zona: 'Asturias' });
  await crearCasa({ zona: 'Oculta', visible: false });
  expect(await zonas()).toEqual(['Asturias', 'Madrid']);
  expect((await buscarCasas({ zona: 'Madrid' })).solicitables).toHaveLength(1);
});

test('una casa oculta no sale en ningún sitio', async () => {
  const c = await crearCasa({ visible: false });
  const e = await crearCasa({ visible: false, solicitable: false });
  const r = await buscarCasas({});
  expect(r.solicitables).toHaveLength(0);
  expect(r.otras).toHaveLength(0);
  expect(await casaPorSlug(c.slug)).toBeNull();
  expect(await casaPorSlug(e.slug)).toBeNull();
});

test('casaPorSlug devuelve una visible, con su contacto público', async () => {
  const c = await crearCasa({ contacto: 'info@casa.example' });
  expect(await casaPorSlug(c.slug)).toMatchObject({ id: c.id, nombre: c.nombre, contacto: 'info@casa.example' });
});

test('ocupacionCasa oculta el título de una actividad no visible', async () => {
  const c = await crearCasa();
  const r = await guardarActividad({
    titulo: 'Secreta', desde: '2027-06-01', hasta: '2027-06-02', lugar: 'X', casaId: c.id, organiza: 'delegacion', para: 'x', visible: false,
  });
  if (!r.ok) throw new Error(r.error);
  const o = await ocupacionCasa(c.id, '2027-06-01', '2027-06-30');
  expect(o).toHaveLength(1);
  expect(o[0].texto).toBe('Ocupado');
});

test('ocupacionCasa devuelve texto y centro, sin contacto', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-02-10', hasta: '2027-02-12', centroOtro: 'Jarama' });
  await db.insert(reservas).values(reservaBase(c, '2027-05-01', '2027-05-02', 'aprobada'));
  const o = await ocupacionCasa(c.id, '2027-02-01', '2027-02-28');
  expect(o).toEqual([{ desde: '2027-02-10', hasta: '2027-02-12', texto: 'Convivencia', centro: 'Jarama', pendiente: true }]);
  expect(JSON.stringify(o)).not.toMatch(/ana|example/);
});

test('diasBloqueados da los días desde hoy de pendientes y aprobadas', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-03-08', '2027-03-11', 'aprobada'));
  await crearReservaPendiente({ casaId: c.id, desde: '2027-03-20', hasta: '2027-03-20' });
  await db.insert(reservas).values(reservaBase(c, '2027-03-25', '2027-03-26', 'cancelada'));
  expect(await diasBloqueados(c.id, '2027-03-10')).toEqual(['2027-03-10', '2027-03-11', '2027-03-20']);
});

test('estadoDias marca pendiente u ocupado desde hoy', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-03-08', '2027-03-11', 'aprobada'));
  await crearReservaPendiente({ casaId: c.id, desde: '2027-03-12', hasta: '2027-03-13' });
  await db.insert(reservas).values(reservaBase(c, '2027-03-25', '2027-03-26', 'cancelada'));
  expect(await estadoDias(c.id, '2027-03-10')).toEqual({
    '2027-03-10': 'ocupado', '2027-03-11': 'ocupado', '2027-03-12': 'pendiente', '2027-03-13': 'pendiente',
  });
});
