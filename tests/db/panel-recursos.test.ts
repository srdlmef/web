import { afterAll, beforeEach, expect, test, vi } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { categoriasRecurso, recursos } from '@/db/esquema';
import { crearRecurso, limpiarBD } from '../helpers/bd';

const sesion = vi.hoisted(() => ({ actual: null as null | { user?: { email?: string | null } } }));
vi.mock('@/auth', () => ({ auth: async () => sesion.actual }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
const del = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('@vercel/blob', () => ({ del }));

const a = await import('@/app/panel/(privado)/recursos/acciones');

beforeEach(async () => {
  del.mockClear();
  await limpiarBD();
  sesion.actual = { user: { email: 'srdlmef@gmail.com' } };
});
afterAll(() => pool.end());

const fd = (p: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(p)) f.set(k, v);
  return f;
};
const redirigeAEntrar = expect.objectContaining({ message: 'NEXT_REDIRECT', digest: expect.stringContaining('/panel/entrar') });
const PDF = 'https://abc.public.blob.vercel-storage.com/recursos/guia.pdf';
const ordenes = async () => (await db.select().from(recursos).orderBy(asc(recursos.orden), asc(recursos.id))).map((r) => r.titulo);

test('sin sesión ninguna acción escribe', async () => {
  const { recurso, categoria } = await crearRecurso('Guías');
  sesion.actual = null;
  await expect(a.guardarRecursoAccion({}, fd({ categoriaId: String(categoria.id), titulo: 'X', enlace: 'https://x.org' }))).rejects.toEqual(redirigeAEntrar);
  await expect(a.moverRecursoAccion(fd({ id: String(recurso.id), direccion: 'abajo' }))).rejects.toEqual(redirigeAEntrar);
  await expect(a.borrarRecursoAccion(fd({ id: String(recurso.id) }))).rejects.toEqual(redirigeAEntrar);
  await expect(a.guardarCategoriaAccion({}, fd({ nombre: 'N' }))).rejects.toEqual(redirigeAEntrar);
  await expect(a.moverCategoriaAccion(fd({ id: String(categoria.id), direccion: 'abajo' }))).rejects.toEqual(redirigeAEntrar);
  expect(await db.select().from(recursos)).toHaveLength(1);
  expect(await db.select().from(categoriasRecurso)).toHaveLength(1);
});

test('sin fichero ni enlace → error', async () => {
  const { categoria } = await crearRecurso('Guías');
  const r = await a.guardarRecursoAccion({}, fd({ categoriaId: String(categoria.id), titulo: 'Nuevo', tipo: 'web' }));
  expect(r.errores?.enlace).toBeTruthy();
  expect(r.valores?.titulo).toBe('Nuevo');
  expect(await db.select().from(recursos)).toHaveLength(1);
});

test('enlace que no es http(s) → error', async () => {
  const { categoria } = await crearRecurso('Guías');
  for (const enlace of ['ftp://x.org/a', 'javascript:alert(1)', 'www.x.org']) {
    const r = await a.guardarRecursoAccion({}, fd({ categoriaId: String(categoria.id), titulo: 'N', tipo: 'web', enlace }));
    expect(r.errores?.enlace).toBeTruthy();
  }
  expect(await db.select().from(recursos)).toHaveLength(1);
});

test('PDF subido → tipo pdf; URL que no es del blob de recursos → error', async () => {
  const { categoria } = await crearRecurso('Guías');
  const base = { categoriaId: String(categoria.id), titulo: 'Guía', tipo: 'web' };
  expect((await a.guardarRecursoAccion({}, fd({ ...base, urlSubida: 'https://evil.org/recursos/a.pdf' }))).errores?.enlace).toBeTruthy();
  expect((await a.guardarRecursoAccion({}, fd({ ...base, urlSubida: 'https://abc.public.blob.vercel-storage.com/casas/a.png' }))).errores?.enlace).toBeTruthy();
  const r = await a.guardarRecursoAccion({}, fd({ ...base, urlSubida: PDF }));
  expect(r.ok).toBe(true);
  expect((await db.select().from(recursos).where(eq(recursos.titulo, 'Guía')))[0]).toMatchObject({ tipo: 'pdf', url: PDF, orden: 1, visible: true });
  const IMG = 'https://abc.public.blob.vercel-storage.com/recursos/lista-x1.png';
  expect((await a.guardarRecursoAccion({}, fd({ ...base, titulo: 'Lista', urlSubida: IMG }))).ok).toBe(true);
  expect((await db.select().from(recursos).where(eq(recursos.titulo, 'Lista')))[0]).toMatchObject({ tipo: 'imagen', url: IMG });
});

test('enlace pegado con tipo; validaciones de categoría, título y tipo', async () => {
  const { categoria } = await crearRecurso('Guías');
  const ok = await a.guardarRecursoAccion({}, fd({ categoriaId: String(categoria.id), titulo: 'Vídeo', tipo: 'video', enlace: 'https://youtu.be/x' }));
  expect(ok.ok).toBe(true);
  const r = await a.guardarRecursoAccion({}, fd({ categoriaId: '9999', titulo: '', tipo: 'otro', enlace: 'https://x.org' }));
  expect(Object.keys(r.errores ?? {}).sort()).toEqual(['categoriaId', 'tipo', 'titulo']);
});

test('editar sin nueva URL conserva la existente', async () => {
  const { recurso, categoria } = await crearRecurso('Guías');
  const r = await a.guardarRecursoAccion({}, fd({ id: String(recurso.id), categoriaId: String(categoria.id), titulo: 'Renombrado', tipo: 'pdf' }));
  expect(r.ok).toBe(true);
  expect((await db.select().from(recursos))[0]).toMatchObject({ titulo: 'Renombrado', url: recurso.url });
});

test('mover el primero hacia arriba no cambia nada; el segundo arriba intercambia', async () => {
  const { categoria } = await crearRecurso('Guías', { titulo: 'A' });
  const [b] = (await db.insert(recursos).values({ categoriaId: categoria.id, titulo: 'B', tipo: 'web', url: 'https://x.org' }).returning());
  const [aa] = await db.select().from(recursos).where(eq(recursos.titulo, 'A'));
  await a.moverRecursoAccion(fd({ id: String(aa.id), direccion: 'arriba' }));
  expect(await ordenes()).toEqual(['A', 'B']);
  await a.moverRecursoAccion(fd({ id: String(b.id), direccion: 'abajo' }));
  expect(await ordenes()).toEqual(['A', 'B']);
  await a.moverRecursoAccion(fd({ id: String(b.id), direccion: 'arriba' }));
  expect(await ordenes()).toEqual(['B', 'A']);
});

test('mover solo afecta a la misma categoría', async () => {
  await crearRecurso('Uno', { titulo: 'A' });
  const { recurso } = await crearRecurso('Dos', { titulo: 'B' }, 1);
  await a.moverRecursoAccion(fd({ id: String(recurso.id), direccion: 'arriba' }));
  expect(await ordenes()).toEqual(['A', 'B']);
});

test('borrar elimina el recurso y su fichero del blob', async () => {
  const { recurso } = await crearRecurso('Guías', { url: PDF });
  await a.borrarRecursoAccion(fd({ id: String(recurso.id) }));
  expect(await db.select().from(recursos)).toHaveLength(0);
  expect(del).toHaveBeenCalledWith(PDF);
});

test('borrar un enlace externo no toca el blob; id inexistente da error', async () => {
  const { recurso } = await crearRecurso('Guías', { tipo: 'web', url: 'https://example.com' });
  await a.borrarRecursoAccion(fd({ id: String(recurso.id) }));
  expect(del).not.toHaveBeenCalled();
  expect((await a.borrarRecursoAccion(fd({ id: String(recurso.id) }))).errores?.form).toBeTruthy();
});

test('sustituir el fichero borra el anterior del blob', async () => {
  const { recurso, categoria } = await crearRecurso('Guías', { url: PDF });
  const nuevo = 'https://abc.public.blob.vercel-storage.com/recursos/otra.pdf';
  await a.guardarRecursoAccion({}, fd({ id: String(recurso.id), categoriaId: String(categoria.id), titulo: 'X', tipo: 'pdf', urlSubida: nuevo }));
  expect(del).toHaveBeenCalledWith(PDF);
});

test('categorías: crear, renombrar, validar y mover', async () => {
  expect((await a.guardarCategoriaAccion({}, fd({ nombre: ' ' }))).errores?.nombre).toBeTruthy();
  await a.guardarCategoriaAccion({}, fd({ nombre: 'Primera' }));
  await a.guardarCategoriaAccion({}, fd({ nombre: 'Segunda' }));
  const [c1, c2] = await db.select().from(categoriasRecurso).orderBy(asc(categoriasRecurso.orden));
  expect([c1.nombre, c2.nombre]).toEqual(['Primera', 'Segunda']);
  await a.guardarCategoriaAccion({}, fd({ id: String(c1.id), nombre: 'Uno' }));
  await a.moverCategoriaAccion(fd({ id: String(c1.id), direccion: 'arriba' }));
  await a.moverCategoriaAccion(fd({ id: String(c2.id), direccion: 'arriba' }));
  const l = await db.select().from(categoriasRecurso).orderBy(asc(categoriasRecurso.orden));
  expect(l.map((c) => c.nombre)).toEqual(['Segunda', 'Uno']);
});

test('mover con id o dirección inválidos no hace nada', async () => {
  await crearRecurso('Guías');
  const r = await a.moverRecursoAccion(fd({ id: 'x', direccion: 'arriba' }));
  expect(r.errores?.form).toBeTruthy();
  const r2 = await a.moverRecursoAccion(fd({ id: '1', direccion: 'lado' }));
  expect(r2.errores?.form).toBeTruthy();
});
