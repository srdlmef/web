import { beforeEach, afterAll, expect, test } from 'vitest';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { db, pool } from '@/db';
import { reservas } from '@/db/esquema';
import { crearCasa, limpiarBD, reservaBase } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

const codigo = (e: unknown) => (e as { cause?: { code?: string } }).cause?.code;

test('dos reservas con un día en común en la misma casa → 23P01', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-01-15', '2027-01-17', 'aprobada'));
  const err = await db.insert(reservas).values(reservaBase(c, '2027-01-17', '2027-01-18', 'pendiente')).catch((e) => e);
  expect(codigo(err)).toBe('23P01');
});

test('denegada o cancelada no bloquean', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values([
    reservaBase(c, '2027-01-15', '2027-01-17', 'denegada'),
    reservaBase(c, '2027-01-15', '2027-01-17', 'cancelada'),
  ]);
  await db.insert(reservas).values(reservaBase(c, '2027-01-15', '2027-01-17', 'aprobada'));
});

test('otra casa, mismas fechas → ok', async () => {
  const [a, b] = [await crearCasa(), await crearCasa()];
  await db.insert(reservas).values(reservaBase(a, '2027-01-15', '2027-01-17', 'aprobada'));
  await db.insert(reservas).values(reservaBase(b, '2027-01-15', '2027-01-17', 'aprobada'));
});

test('días contiguos → ok', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-01-15', '2027-01-17', 'aprobada'));
  await db.insert(reservas).values(reservaBase(c, '2027-01-18', '2027-01-19', 'pendiente'));
});

test('carrera: dos inserciones simultáneas en conexiones distintas → exactamente una gana', async () => {
  const c = await crearCasa();
  const pools = [new Pool({ connectionString: process.env.DATABASE_URL }), new Pool({ connectionString: process.env.DATABASE_URL })];
  const r = await Promise.allSettled(
    pools.map((p) => drizzle(p).insert(reservas).values(reservaBase(c, '2027-03-01', '2027-03-03', 'pendiente'))),
  );
  await Promise.all(pools.map((p) => p.end()));
  expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
  const rechazada = r.find((x) => x.status === 'rejected') as PromiseRejectedResult;
  expect(['23P01', '40P01']).toContain(codigo(rechazada.reason));
});

test('desde > hasta → violación del CHECK (23514)', async () => {
  const c = await crearCasa();
  const err = await db.insert(reservas).values(reservaBase(c, '2027-01-18', '2027-01-15', 'pendiente')).catch((e) => e);
  expect(codigo(err)).toBe('23514');
});
