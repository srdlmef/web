import { afterAll, beforeEach, expect, test } from 'vitest';
import { pool } from '@/db';
import { permitirSolicitud } from '@/lib/limite';
import { limpiarBD } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

test('permite 5 solicitudes por hora y IP; la 6.ª no; pasada la hora vuelve a permitir', async () => {
  const ahora = new Date('2027-01-10T10:00:00Z');
  const r: boolean[] = [];
  for (let i = 0; i < 6; i++) r.push(await permitirSolicitud('1.2.3.4', ahora));
  expect(r).toEqual([true, true, true, true, true, false]);
  expect(await permitirSolicitud('5.6.7.8', ahora)).toBe(true);
  expect(await permitirSolicitud('1.2.3.4', new Date(ahora.getTime() + 61 * 60_000))).toBe(true);
});
