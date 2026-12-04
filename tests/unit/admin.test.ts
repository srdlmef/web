import { expect, test, vi } from 'vitest';

vi.mock('@/auth', () => ({ auth: async () => null }));
import { esAdmin } from '@/lib/admin';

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
  vi.unstubAllEnvs();
});
