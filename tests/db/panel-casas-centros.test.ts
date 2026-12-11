import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, casas, centros, disponibilidad, reservas } from '@/db/esquema';
import { crearCasa, crearCentro, limpiarBD, reservaBase } from '../helpers/bd';
import { hoyMadrid, sumarDias } from '@/lib/fechas';

const sesion = vi.hoisted(() => ({ actual: null as null | { user?: { email?: string | null } } }));
vi.mock('@/auth', () => ({ auth: async () => sesion.actual }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const put = vi.hoisted(() => vi.fn(async (nombre: string) => ({ url: `https://blob.test/${nombre}` })));
const del = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('@vercel/blob', () => ({ put, del }));
const handleUpload = vi.hoisted(() => vi.fn());
vi.mock('@vercel/blob/client', () => ({ handleUpload }));

const ca = await import('@/app/panel/(privado)/casas/acciones');
const ce = await import('@/app/panel/(privado)/centros/acciones');
const act = await import('@/app/panel/(privado)/actividades/acciones');
const { subirFichero, esUrlBlob } = await import('@/lib/subidas');
const ruta = await import('@/app/api/subidas/route');
const { centrosActivos, casasParaActividad } = await import('@/lib/consultas');

beforeEach(async () => {
  await limpiarBD();
  put.mockClear();
  sesion.actual = { user: { email: 'srdlmef@gmail.com' } };
});
afterAll(() => pool.end());

const fd = (p: Record<string, string | File>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(p)) f.set(k, v);
  return f;
};
const redirigeAEntrar = expect.objectContaining({ message: 'NEXT_REDIRECT', digest: expect.stringContaining('/panel/entrar') });
const FOTO = (n: string) => `https://abc.public.blob.vercel-storage.com/casas/${n}`;
const CASA = { nombre: 'Molino Pb', codigo: 'mp', color: '#2446b3', zona: 'Madrid', lugar: 'Pozuelo', plazas: '30' };

test('sin sesión ninguna acción escribe', async () => {
  const casa = await crearCasa();
  sesion.actual = null;
  await expect(ca.guardarCasaAccion({}, fd(CASA))).rejects.toEqual(redirigeAEntrar);
  await expect(ca.ocultarCasaAccion(fd({ id: String(casa.id), visible: 'false' }))).rejects.toEqual(redirigeAEntrar);
  await expect(ca.guardarFotoCasaAccion(fd({ id: String(casa.id), url: FOTO('a.png') }))).rejects.toEqual(redirigeAEntrar);
  await expect(ca.quitarFotoCasaAccion(fd({ id: String(casa.id), url: 'u' }))).rejects.toEqual(redirigeAEntrar);
  await expect(ca.borrarCasaAccion(fd({ id: String(casa.id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(ce.guardarCentroAccion({}, fd({ nombre: 'X' }))).rejects.toEqual(redirigeAEntrar);
  await expect(ce.activarCentroAccion(fd({ id: '1', activo: 'false' }))).rejects.toEqual(redirigeAEntrar);
  await expect(ce.borrarCentroAccion(fd({ id: '1' }))).rejects.toEqual(redirigeAEntrar);
  expect(await db.select().from(casas)).toHaveLength(1);
  expect(put).not.toHaveBeenCalled();
});

test('nueva casa «Molino Pb» → slug molino-pb y código en mayúsculas', async () => {
  const r = await ca.guardarCasaAccion({}, fd({ ...CASA, solicitable: 'on' }));
  expect(r.ok).toBe(true);
  const [c] = await db.select().from(casas);
  expect(c).toMatchObject({ slug: 'molino-pb', codigo: 'MP', plazas: 30, solicitable: true, urlExterna: null });
});

test('slug repetido → error de formulario, no excepción', async () => {
  await ca.guardarCasaAccion({}, fd(CASA));
  const r = await ca.guardarCasaAccion({}, fd(CASA));
  expect(r.errores?.nombre).toMatch(/Ya existe/);
  expect(r.valores?.nombre).toBe('Molino Pb');
  expect(await db.select().from(casas)).toHaveLength(1);
});

test('validaciones: color, url externa, plazas, código', async () => {
  const r = await ca.guardarCasaAccion({}, fd({ ...CASA, color: 'red; x', urlExterna: 'javascript:alert(1)', plazas: '-3', codigo: 'M' }));
  expect(Object.keys(r.errores ?? {}).sort()).toEqual(['codigo', 'color', 'plazas', 'urlExterna']);
  expect(await db.select().from(casas)).toHaveLength(0);
});

test('editar conserva el slug y ocultar/mostrar cambia visible', async () => {
  await ca.guardarCasaAccion({}, fd(CASA));
  const [c] = await db.select().from(casas);
  const r = await ca.guardarCasaAccion({}, fd({ ...CASA, id: String(c.id), nombre: 'Molino Nuevo', urlExterna: 'https://x.org/r' }));
  expect(r.ok).toBe(true);
  expect((await db.select().from(casas))[0]).toMatchObject({ slug: 'molino-pb', nombre: 'Molino Nuevo', urlExterna: 'https://x.org/r' });
  await ca.ocultarCasaAccion(fd({ id: String(c.id), visible: 'false' }));
  expect((await db.select().from(casas))[0].visible).toBe(false);
});

test('subirFichero rechaza un text/plain antes de llamar a Blob', async () => {
  await expect(subirFichero(new File(['hola'], 'a.txt', { type: 'text/plain' }), 'casas')).rejects.toThrow();
  await expect(subirFichero(new File(['x'], 'a.pdf', { type: 'application/pdf' }), 'casas')).rejects.toThrow();
  await expect(subirFichero(new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }), 'recursos')).rejects.toThrow();
  await expect(subirFichero(new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }), 'casas')).rejects.toThrow();
  await expect(subirFichero(new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'a.png', { type: 'image/png' }), 'casas')).rejects.toThrow();
  expect(put).not.toHaveBeenCalled();
  const url = await subirFichero(new File(['x'], 'a.png', { type: 'image/png' }), 'casas');
  expect(url).toMatch(/^https:\/\/blob\.test\/casas\//);
  expect(put).toHaveBeenCalledWith(expect.stringMatching(/^casas\//), expect.anything(), { access: 'public', addRandomSuffix: true });
});

test('guardar y quitar foto de casa', async () => {
  const casa = await crearCasa();
  expect((await ca.guardarFotoCasaAccion(fd({ id: String(casa.id), url: 'https://evil.com/casas/a.png' }))).errores?.foto).toBeTruthy();
  expect((await ca.guardarFotoCasaAccion(fd({ id: '9999', url: FOTO('a.png') }))).errores?.form).toBeTruthy();
  expect((await ca.guardarFotoCasaAccion(fd({ id: String(casa.id), url: FOTO('a.png') }))).ok).toBe(true);
  const [c] = await db.select().from(casas).where(eq(casas.id, casa.id));
  expect(c.fotos).toEqual([FOTO('a.png')]);
  await ca.quitarFotoCasaAccion(fd({ id: String(casa.id), url: c.fotos[0] }));
  expect((await db.select().from(casas))[0].fotos).toEqual([]);
  expect(del).toHaveBeenCalledWith(FOTO('a.png'));
});

test('esUrlBlob', () => {
  expect(esUrlBlob(FOTO('a.png'), 'casas')).toBe(true);
  expect(esUrlBlob('http://abc.public.blob.vercel-storage.com/casas/a.png', 'casas')).toBe(false);
  expect(esUrlBlob('https://abc.example.com/casas/a.png', 'casas')).toBe(false);
  expect(esUrlBlob(FOTO('a.png'), 'recursos')).toBe(false);
  expect(esUrlBlob('https://abc.public.blob.vercel-storage.com.evil.com/casas/a.png', 'casas')).toBe(false);
  expect(esUrlBlob('nada', 'casas')).toBe(false);
});

test('ruta de subidas: solo admin y solo carpetas conocidas', async () => {
  handleUpload.mockImplementation(async ({ onBeforeGenerateToken }) => ({ type: 'ok', cfg: await onBeforeGenerateToken((globalThis as { __p?: string }).__p!) }));
  const llamar = (p: string) => {
    (globalThis as { __p?: string }).__p = p;
    return ruta.POST(new Request('http://x/api/subidas', { method: 'POST', body: '{}' }));
  };
  expect((await llamar('casas/a.png')).status).toBe(200);
  const ok = await (await llamar('recursos/a.pdf')).json();
  expect(ok.cfg).toMatchObject({ allowedContentTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/avif'], maximumSizeInBytes: 10485760, addRandomSuffix: true });
  expect((await llamar('otra/a.png')).status).toBe(400);
  sesion.actual = { user: { email: 'otra@example.com' } };
  expect((await llamar('casas/a.png')).status).toBe(400);
  sesion.actual = null;
  expect((await llamar('casas/a.png')).status).toBe(400);
});

test('centros: crear, duplicado, renombrar, desactivar conserva el nombre en reservas', async () => {
  expect((await ce.guardarCentroAccion({}, fd({ nombre: ' Centro Norte ' }))).ok).toBe(true);
  expect((await ce.guardarCentroAccion({}, fd({ nombre: 'Centro Norte' }))).errores?.nombre).toMatch(/Ya existe/);
  expect((await ce.guardarCentroAccion({}, fd({ nombre: '' }))).errores?.nombre).toBeTruthy();
  const [c] = await db.select().from(centros);
  expect((await ce.guardarCentroAccion({}, fd({ id: String(c.id), nombre: 'Centro Sur' }))).ok).toBe(true);
  const casa = await crearCasa();
  await db.insert(reservas).values({ ...reservaBase(casa, '2027-03-01', '2027-03-02', 'aprobada'), centroId: c.id });
  expect(await centrosActivos()).toHaveLength(1);
  await ce.activarCentroAccion(fd({ id: String(c.id), activo: 'false' }));
  expect(await centrosActivos()).toHaveLength(0);
  const [r] = await db.select({ nombre: centros.nombre }).from(reservas).innerJoin(centros, eq(centros.id, reservas.centroId));
  expect(r.nombre).toBe('Centro Sur');
});

test('actividad enlazada a una casa oculta conserva la casa al editar', async () => {
  const casa = await crearCasa({ solicitable: false });
  const base = { titulo: 'Retiro', desde: '2027-05-10', hasta: '2027-05-12', lugar: 'Madrid', organiza: 'delegacion', para: 'Todos' };
  await act.guardarActividadAccion({}, fd({ ...base, casaId: String(casa.id) }));
  await ca.ocultarCasaAccion(fd({ id: String(casa.id), visible: 'false' }));
  expect(await casasParaActividad()).toHaveLength(0);
  expect((await casasParaActividad(casa.id)).map((c) => c.id)).toEqual([casa.id]);
  const [a] = await db.select().from(actividades);
  const r = await act.guardarActividadAccion({}, fd({ ...base, id: String(a.id), titulo: 'Retiro 2', casaId: String(casa.id) }));
  expect(r.ok).toBe(true);
  expect((await db.select().from(actividades))[0].casaId).toBe(casa.id);
  const otra = await act.guardarActividadAccion({}, fd({ ...base, casaId: String(casa.id) }));
  expect(otra.errores?.casaId).toBeTruthy();
});

test('mover casas cambia el orden y las nuevas van al final', async () => {
  const a = await crearCasa({ nombre: 'A', slug: 'a', codigo: 'AA' });
  const b = await crearCasa({ nombre: 'B', slug: 'b', codigo: 'BB' });
  const nombres = async () => (await db.select().from(casas).orderBy(asc(casas.orden), asc(casas.nombre))).map((c) => c.nombre);
  await ca.moverCasaAccion(fd({ id: String(b.id), direccion: 'arriba' }));
  expect(await nombres()).toEqual(['B', 'A']);
  await ca.guardarCasaAccion({}, fd({ ...CASA, nombre: 'Nueva' }));
  expect(await nombres()).toEqual(['B', 'A', 'Nueva']);
  await ca.moverCasaAccion(fd({ id: String(a.id), direccion: 'abajo' }));
  expect(await nombres()).toEqual(['B', 'Nueva', 'A']);
});

test('eliminar una casa sin historial borra su disponibilidad y sus fotos', async () => {
  const casa = await crearCasa({ fotos: [FOTO('a.png')] });
  await db.insert(disponibilidad).values({ casaId: casa.id, dia: '2027-03-01' });
  del.mockClear();
  expect((await ca.borrarCasaAccion(fd({ id: String(casa.id) }))).ok).toBe(true);
  expect(await db.select().from(casas)).toHaveLength(0);
  expect(await db.select().from(disponibilidad)).toHaveLength(0);
  expect(del).toHaveBeenCalledWith(FOTO('a.png'));
  expect((await ca.borrarCasaAccion(fd({ id: String(casa.id) }))).errores?.form).toMatch(/ya no existe/);
});

test('eliminar una casa: bloquea con reservas o actividades próximas, borra las pasadas', async () => {
  const casa = await crearCasa();
  const hoy = hoyMadrid();
  const ayer = sumarDias(hoy, -1);
  await db.insert(reservas).values([
    reservaBase(casa, '2020-03-01', '2020-03-02', 'aprobada'),
    reservaBase(casa, '2099-03-01', '2099-03-02', 'denegada'),
  ]);
  const [pasada] = await db.insert(actividades).values({ titulo: 'Vieja', desde: '2021-01-01', hasta: ayer, lugar: 'x', casaId: casa.id, organiza: 'delegacion', para: 'todos' }).returning();
  await db.insert(reservas).values({ ...reservaBase(casa, '2021-01-01', ayer, 'aprobada'), origen: 'actividad', actividadId: pasada.id });

  const [futura] = await db.insert(reservas).values(reservaBase(casa, hoy, hoy, 'pendiente')).returning();
  expect((await ca.borrarCasaAccion(fd({ id: String(casa.id) }))).errores?.form).toMatch(/Se ha ocultado/);
  await db.delete(reservas).where(eq(reservas.id, futura.id));

  const [act] = await db.insert(actividades).values({ titulo: 'Nueva', desde: hoy, hasta: '2099-01-01', lugar: 'x', casaId: casa.id, organiza: 'delegacion', para: 'todos' }).returning();
  expect((await ca.borrarCasaAccion(fd({ id: String(casa.id) }))).errores?.form).toMatch(/próximas/);
  expect(await db.select().from(casas)).toHaveLength(1);
  expect((await db.select().from(casas))[0].visible).toBe(false);
  await db.delete(actividades).where(eq(actividades.id, act.id));

  expect((await ca.borrarCasaAccion(fd({ id: String(casa.id) }))).ok).toBe(true);
  expect(await db.select().from(casas)).toHaveLength(0);
  expect(await db.select().from(reservas)).toHaveLength(0);
  expect(await db.select().from(actividades)).toHaveLength(0);
});

test('eliminar un centro: bloquea con reservas próximas, borra las pasadas', async () => {
  const libre = await crearCentro('Libre');
  const usado = await crearCentro('Usado');
  const casa = await crearCasa();
  await db.insert(reservas).values([
    { ...reservaBase(casa, '2020-03-01', '2020-03-02', 'aprobada'), centroId: libre.id },
    { ...reservaBase(casa, '2099-03-01', '2099-03-02', 'cancelada'), centroId: libre.id },
    { ...reservaBase(casa, '2099-03-01', '2099-03-02', 'aprobada'), centroId: usado.id },
  ]);
  expect((await ce.borrarCentroAccion(fd({ id: String(libre.id) }))).ok).toBe(true);
  expect((await ce.borrarCentroAccion(fd({ id: String(usado.id) }))).errores?.form).toMatch(/Se ha desactivado/);
  expect(await db.select({ nombre: centros.nombre, activo: centros.activo }).from(centros)).toEqual([{ nombre: 'Usado', activo: false }]);
  expect(await db.select().from(reservas)).toHaveLength(1);
});
