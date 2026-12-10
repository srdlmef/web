import { afterAll, beforeEach, expect, test } from 'vitest';
import { count, eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { casas, disponibilidad } from '@/db/esquema';
import { diasAbiertos, guardarDisponibilidad, ultimosDiasAbiertos } from '@/lib/disponibilidad';
import { abrirDias, crearCasa, limpiarBD } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

test('guardarDisponibilidad abre y cierra días', async () => {
  const c = await crearCasa();
  await guardarDisponibilidad(c.id, ['2027-03-05', '2027-03-06', '2027-03-07'], ['2027-03-06']);
  expect(await diasAbiertos(c.id, '2027-01-01')).toEqual(['2027-03-05', '2027-03-07']);
});

test('abrir un día ya abierto no falla ni duplica', async () => {
  const c = await crearCasa();
  await guardarDisponibilidad(c.id, ['2027-03-05'], []);
  await guardarDisponibilidad(c.id, ['2027-03-05'], []);
  expect(await diasAbiertos(c.id, '2027-01-01')).toEqual(['2027-03-05']);
});

test('diasAbiertos filtra por desde y por casa', async () => {
  const a = await crearCasa();
  const b = await crearCasa();
  await abrirDias(a.id, '2027-03-01', '2027-03-03');
  await abrirDias(b.id, '2027-03-02', '2027-03-02');
  expect(await diasAbiertos(a.id, '2027-03-02')).toEqual(['2027-03-02', '2027-03-03']);
});

test('ultimosDiasAbiertos da el último día por casa', async () => {
  const a = await crearCasa();
  await crearCasa();
  await guardarDisponibilidad(a.id, ['2027-03-05', '2027-05-20'], []);
  expect(await ultimosDiasAbiertos()).toEqual({ [a.id]: '2027-05-20' });
});

test('borrar la casa borra su disponibilidad', async () => {
  const c = await crearCasa();
  await abrirDias(c.id, '2027-03-01', '2027-03-03');
  await db.delete(casas).where(eq(casas.id, c.id));
  const [{ n }] = await db.select({ n: count() }).from(disponibilidad);
  expect(n).toBe(0);
});
