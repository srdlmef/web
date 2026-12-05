import { afterEach, expect, test, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: async () => null }));
import { destinoPanel, esAdmin } from '@/lib/admin';

afterEach(() => vi.unstubAllEnvs());

const lista = 'srdlmef@gmail.com, otra@x.es';

test('compara sin mayúsculas y recorta la lista', () => {
  expect(esAdmin('SRDLMEF@gmail.com', lista)).toBe(true);
  expect(esAdmin(' otra@x.es ', lista)).toBe(true);
});

test('rechaza correos fuera de la lista, nulos o con lista vacía', () => {
  expect(esAdmin('otra@y.es', lista)).toBe(false);
  expect(esAdmin(null)).toBe(false);
  expect(esAdmin(undefined)).toBe(false);
  expect(esAdmin('', ',,')).toBe(false);
  expect(esAdmin('srdlmef@gmail.com', '')).toBe(false);
});

test('usa ADMIN_EMAILS por defecto y sin ella no deja entrar a nadie', () => {
  expect(esAdmin('srdlmef@gmail.com')).toBe(true);
  vi.stubEnv('ADMIN_EMAILS', '');
  expect(esAdmin('srdlmef@gmail.com')).toBe(false);
});

test('destinoPanel solo acepta rutas del panel y si no vuelve a /panel', () => {
  expect(destinoPanel('/panel')).toBe('/panel');
  expect(destinoPanel('/panel/solicitudes/12')).toBe('/panel/solicitudes/12');
  for (const v of ['//evil.com', 'https://evil.com', '/panel/../x', '/otra', '/panelx', '/panel/', '/panel?x=1',
    '/panel/entrar', '/panel/entrar/x', '/panel\\evil', '', undefined, null, ['/panel/casas']]) {
    expect(destinoPanel(v)).toBe('/panel');
  }
});

test('DEV_ADMIN_EMAIL solo vale en desarrollo', async () => {
  const { emailSesion } = await import('@/lib/admin');
  vi.stubEnv('DEV_ADMIN_EMAIL', 'srdlmef@gmail.com');
  vi.stubEnv('NODE_ENV', 'production');
  expect(await emailSesion()).toBeUndefined();
  vi.stubEnv('NODE_ENV', 'test');
  expect(await emailSesion()).toBeUndefined();
  vi.stubEnv('NODE_ENV', 'development');
  expect(await emailSesion()).toBe('srdlmef@gmail.com');
});
