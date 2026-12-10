import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { pool, db } from '@/db';
import { reservas } from '@/db/esquema';
import { buzonFalso } from '@/lib/correo';
import { hoyMadrid, sumarDias } from '@/lib/fechas';
import { MENSAJES } from '@/lib/validacion';
import { abrirDias, crearCasa as crearCasaBase, crearCentro, crearReservaPendiente, limpiarBD, reservaBase } from '../helpers/bd';

const cab = vi.hoisted(() => ({ actual: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => cab.actual }));
vi.mock('next/navigation', () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT ${url}`); },
  notFound: () => { throw new Error('NOT_FOUND'); },
  useRouter: () => ({}),
}));

const { solicitar } = await import('@/app/casas/[slug]/solicitar/acciones');
const { default: Solicitar } = await import('@/app/casas/[slug]/solicitar/page');
const { FormularioSolicitud } = await import('@/app/casas/[slug]/solicitar/FormularioSolicitud');

beforeEach(async () => {
  await limpiarBD();
  buzonFalso.length = 0;
  cab.actual = new Headers({ 'x-forwarded-for': '9.9.9.9, 10.0.0.1' });
});
afterAll(() => pool.end());

const dia = (n: number) => sumarDias(hoyMadrid(), n);
const crearCasa = async () => {
  const c = await crearCasaBase();
  await abrirDias(c.id, dia(0), dia(60));
  return c;
};
const datos = (p: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({
    desde: dia(10), hasta: dia(12), centro: 'otro', centroOtro: 'Centro X', tipo: 'Convivencia',
    nombre: 'Marta Pérez', email: 'marta@ejemplo.es', campo_extra: '', ...p,
  })) fd.set(k, v);
  return fd;
};

test('trampa rellena → redirige sin guardar', async () => {
  const c = await crearCasa();
  await expect(solicitar({}, datos({ casaSlug: c.slug, campo_extra: 'spam' }))).rejects.toThrow('REDIRECT /solicitud-enviada');
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('un campo «web» autorrellenado no es la trampa: se guarda', async () => {
  const c = await crearCasa();
  await expect(solicitar({}, datos({ casaSlug: c.slug, web: 'https://mi-centro.es' }))).rejects.toThrow(/REDIRECT \/solicitud-enviada\?id=\d+/);
  expect(await db.select().from(reservas)).toHaveLength(1);
});

test('centro «otro» sin nombre → errores.centroOtro y conserva valores', async () => {
  const c = await crearCasa();
  const r = await solicitar({}, datos({ casaSlug: c.slug, centroOtro: '' }));
  expect(r.errores?.centroOtro).toBe('Escribe el nombre del centro.');
  expect(r.valores?.nombre).toBe('Marta Pérez');
  expect(r.valores).not.toHaveProperty('campo_extra');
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

test('sin x-forwarded-for usa x-real-ip para el límite', async () => {
  const c = await crearCasa();
  cab.actual = new Headers({ 'x-real-ip': '7.7.7.7' });
  for (let i = 0; i < 5; i++) await solicitar({}, datos({ casaSlug: c.slug, nombre: '' }));
  expect((await solicitar({}, datos({ casaSlug: c.slug, nombre: '' }))).errores?.form).toBe(MENSAJES.limite);
  cab.actual = new Headers({ 'x-forwarded-for': '1.1.1.1' });
  expect((await solicitar({}, datos({ casaSlug: c.slug, nombre: '' }))).errores?.form).toBeUndefined();
});

test('sin IP conocida no aplica el límite', async () => {
  const c = await crearCasa();
  cab.actual = new Headers();
  for (let i = 0; i < 6; i++) expect((await solicitar({}, datos({ casaSlug: c.slug, nombre: '' }))).errores?.form).toBeUndefined();
});

test('la página pasa al cliente los días pendientes y ocupados, sin datos de contacto', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: dia(5), hasta: dia(6) });
  await db.insert(reservas).values({ ...reservaBase(c, dia(8), dia(8), 'aprobada'), contactoNombre: 'Luisa', contactoEmail: 'luisa@example.com' });
  const arbol = await Solicitar({ params: Promise.resolve({ slug: c.slug }), searchParams: Promise.resolve({}) } as never);
  const form = (arbol.props.children as { type: unknown; props: Record<string, unknown> }[]).find((n) => n?.type === FormularioSolicitud)!;
  expect(Object.keys(form.props).sort()).toEqual(['abiertos', 'casa', 'centros', 'desde', 'dias', 'hoy', 'slug']);
  expect(form.props.dias).toEqual({ [dia(5)]: 'pendiente', [dia(6)]: 'pendiente', [dia(8)]: 'ocupado' });
  expect(JSON.stringify(form.props)).not.toMatch(/ana|luisa|example/i);
});

test('?desde preselecciona un día libre y se ignora si está ocupado o es inválido', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: dia(5), hasta: dia(5) });
  const desde = async (v: string) => {
    const arbol = await Solicitar({ params: Promise.resolve({ slug: c.slug }), searchParams: Promise.resolve({ desde: v }) } as never);
    return (arbol.props.children as { type: unknown; props: Record<string, unknown> }[]).find((n) => n?.type === FormularioSolicitud)!.props.desde;
  };
  expect(await desde(dia(3))).toBe(dia(3));
  expect(await desde(dia(5))).toBeUndefined();
  expect(await desde('2000-01-01')).toBeUndefined();
  expect(await desde('basura')).toBeUndefined();
});

test('rango con un día cerrado → error cerrado y sin guardar', async () => {
  const c = await crearCasaBase();
  await abrirDias(c.id, dia(10), dia(11));
  const r = await solicitar({}, datos({ casaSlug: c.slug, desde: dia(10), hasta: dia(12) }));
  expect(r.errores?.desde).toBe(MENSAJES.cerrado);
  expect(await db.select().from(reservas)).toHaveLength(0);
});

test('?desde en un día cerrado no se preselecciona y la página pasa los días abiertos', async () => {
  const c = await crearCasaBase();
  await abrirDias(c.id, dia(3), dia(4));
  const arbol = await Solicitar({ params: Promise.resolve({ slug: c.slug }), searchParams: Promise.resolve({ desde: dia(20) }) } as never);
  const form = (arbol.props.children as { type: unknown; props: Record<string, unknown> }[]).find((n) => n?.type === FormularioSolicitud)!;
  expect(form.props.desde).toBeUndefined();
  expect(form.props.abiertos).toEqual([dia(3), dia(4)]);
});
