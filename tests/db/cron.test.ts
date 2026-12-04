import { beforeEach, afterAll, afterEach, expect, test, vi } from 'vitest';
import { pool } from '@/db';
import { buzonFalso } from '@/lib/correo';
import { GET } from '@/app/api/cron/recordatorio/route';
import { crearReservaPendiente, limpiarBD } from '../helpers/bd';

beforeEach(async () => { await limpiarBD(); buzonFalso.length = 0; vi.stubEnv('CRON_SECRET', 's3cret'); });
afterEach(() => vi.unstubAllEnvs());
afterAll(() => pool.end());

const peticion = (auth?: string) => new Request('http://localhost/api/cron/recordatorio', { headers: auth ? { authorization: auth } : {} });
const haceDias = (n: number) => new Date(Date.now() - n * 86400000);

test('sin cabecera o con secreto erróneo responde 401 y no envía', async () => {
  await crearReservaPendiente({ creada: haceDias(4) });
  expect((await GET(peticion())).status).toBe(401);
  expect((await GET(peticion('Bearer otro'))).status).toBe(401);
  expect(buzonFalso).toHaveLength(0);
});

test('sin CRON_SECRET siempre 401', async () => {
  vi.stubEnv('CRON_SECRET', '');
  expect((await GET(peticion('Bearer '))).status).toBe(401);
  expect((await GET(peticion('Bearer undefined'))).status).toBe(401);
});

test('con secreto y una pendiente de hace 4 días envía un correo', async () => {
  await crearReservaPendiente({ creada: haceDias(4) });
  const res = await GET(peticion('Bearer s3cret'));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ enviadas: 1 });
  expect(buzonFalso).toHaveLength(1);
});

test('si el transporte falla responde 500 sin lanzar', async () => {
  vi.stubEnv('MAIL_TRANSPORT', 'roto');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await crearReservaPendiente({ creada: haceDias(4) });
  const res = await GET(peticion('Bearer s3cret'));
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: 'No se pudo enviar el recordatorio' });
});
