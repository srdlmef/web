import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { db, pool } from '@/db';
import { disponibilidad } from '@/db/esquema';
import { diasAbiertos } from '@/lib/disponibilidad';
import { hoyMadrid, sumarDias } from '@/lib/fechas';
import { crearCasa, limpiarBD } from '../helpers/bd';

const sesion = vi.hoisted(() => ({ actual: null as null | { user?: { email?: string | null } } }));
vi.mock('@/auth', () => ({ auth: async () => sesion.actual }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const { guardarDisponibilidadAccion } = await import('@/app/panel/(privado)/casas/[id]/disponibilidad/acciones');

beforeEach(async () => {
  await limpiarBD();
  sesion.actual = { user: { email: 'srdlmef@gmail.com' } };
});
afterAll(() => pool.end());

const dia = (n: number) => sumarDias(hoyMadrid(), n);
const fd = (p: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(p)) f.set(k, v);
  return f;
};
const guardar = (id: number, abrir: string[], cerrar: string[] = []) =>
  guardarDisponibilidadAccion({}, fd({ id: String(id), abrir: abrir.join(','), cerrar: cerrar.join(',') }));
const nada = async () => expect(await db.select().from(disponibilidad)).toHaveLength(0);

test('sin sesión no escribe', async () => {
  const c = await crearCasa();
  sesion.actual = null;
  await expect(guardar(c.id, [dia(5)])).rejects.toEqual(expect.objectContaining({ message: 'NEXT_REDIRECT', digest: expect.stringContaining('/panel/entrar') }));
  await nada();
});

test('abre y cierra', async () => {
  const c = await crearCasa();
  expect(await guardar(c.id, [dia(5), dia(6)])).toEqual({ ok: true });
  expect(await diasAbiertos(c.id, dia(0))).toEqual([dia(5), dia(6)]);
  expect(await guardar(c.id, [], [dia(5)])).toEqual({ ok: true });
  expect(await diasAbiertos(c.id, dia(0))).toEqual([dia(6)]);
});

test('fecha pasada, mal formada o más de 1000 → error y nada escrito', async () => {
  const c = await crearCasa();
  const error = { errores: { form: 'Hay fechas no válidas.' } };
  expect(await guardar(c.id, [dia(5), dia(-1)])).toEqual(error);
  expect(await guardar(c.id, [dia(5), '2027-02-31'])).toEqual(error);
  expect(await guardar(c.id, Array.from({ length: 1001 }, (_, i) => dia(i + 1)))).toEqual(error);
  await nada();
});

test('casa no solicitable o inexistente → error', async () => {
  const c = await crearCasa({ solicitable: false });
  const error = { errores: { form: 'Esta casa no existe.' } };
  expect(await guardar(c.id, [dia(5)])).toEqual(error);
  expect(await guardar(9999, [dia(5)])).toEqual(error);
  await nada();
});
