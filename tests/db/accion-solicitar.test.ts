import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { pool, db } from '@/db';
import { reservas } from '@/db/esquema';
import { buzonFalso } from '@/lib/correo';
import { hoyMadrid, sumarDias } from '@/lib/fechas';
import { crearCasa, crearCentro, limpiarBD } from '../helpers/bd';

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '9.9.9.9, 10.0.0.1' }) }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); },
}));

const { solicitar } = await import('@/app/casas/[slug]/solicitar/acciones');

beforeEach(async () => { await limpiarBD(); buzonFalso.length = 0; });
afterAll(() => pool.end());

const dia = (n: number) => sumarDias(hoyMadrid(), n);
const datos = (p: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({
    desde: dia(10), hasta: dia(12), centro: 'otro', centroOtro: 'Centro X', tipo: 'Convivencia',
    nombre: 'Marta Pérez', email: 'marta@ejemplo.es', web: '', ...p,
  })) fd.set(k, v);
  return fd;
};

test('trampa rellena → redirige sin guardar', async () => {
  const c = await crearCasa();
  await expect(solicitar({}, datos({ casaSlug: c.slug, web: 'http://spam' }))).rejects.toThrow('REDIRECT /solicitud-enviada');
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('centro «otro» sin nombre → errores.centroOtro y conserva valores', async () => {
  const c = await crearCasa();
  const r = await solicitar({}, datos({ casaSlug: c.slug, centroOtro: '' }));
  expect(r.errores?.centroOtro).toBe('Escribe el nombre del centro.');
  expect(r.valores?.nombre).toBe('Marta Pérez');
  expect(r.valores).not.toHaveProperty('web');
});

test('válida → guarda y redirige con el id', async () => {
  const c = await crearCasa();
  const centro = await crearCentro();
  await expect(solicitar({}, datos({ casaSlug: c.slug, centro: String(centro.id) }))).rejects.toThrow(/REDIRECT \/solicitud-enviada\?id=\d+/);
  expect(await db.select().from(reservas)).toHaveLength(1);
});

test('centro inexistente → errores.centro, sin 500', async () => {
  const c = await crearCasa();
  const r = await solicitar({}, datos({ casaSlug: c.slug, centro: '999' }));
  expect(r.errores?.centro).toBeDefined();
});

test('dos envíos en paralelo con días en común → uno redirige, el otro ve el choque', async () => {
  const c = await crearCasa();
  const r = await Promise.allSettled([
    solicitar({}, datos({ casaSlug: c.slug })),
    solicitar({}, datos({ casaSlug: c.slug, desde: dia(11), hasta: dia(14) })),
  ]);
  expect(r.filter((x) => x.status === 'rejected').map((x) => String(x.reason))).toEqual([expect.stringMatching(/REDIRECT \/solicitud-enviada\?id=/)]);
  const perdedora = r.find((x) => x.status === 'fulfilled');
  expect(perdedora?.status === 'fulfilled' && perdedora.value.errores?.desde).toBe('Alguien acaba de pedir esas fechas; elige otras.');
  expect(await db.select().from(reservas)).toHaveLength(1);
});

test('más de 5 envíos por hora desde la misma IP → errores.form', async () => {
  const c = await crearCasa();
  for (let i = 0; i < 5; i++) await solicitar({}, datos({ casaSlug: c.slug, nombre: '' }));
  const r = await solicitar({}, datos({ casaSlug: c.slug }));
  expect(r.errores?.form).toBe('Has enviado demasiadas solicitudes. Prueba dentro de una hora.');
});
