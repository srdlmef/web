'use server';

import { revalidatePath } from 'next/cache';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { categoriasRecurso, recursos } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { enlaceValido, texto, valoresDe, type EstadoForm } from '@/lib/formularios';
import { esUrlBlob } from '@/lib/subidas';

const DESDE = '/panel/recursos';
const TIPOS = ['pdf', 'video', 'web', 'imagen'] as const;

const revalidar = () => { for (const r of [DESDE, '/recursos']) revalidatePath(r); };

const direccionDe = (fd: FormData) => {
  const d = fd.get('direccion');
  return d === 'arriba' || d === 'abajo' ? d : null;
};

async function intercambiar(ids: number[], id: number, direccion: 'arriba' | 'abajo', actualizar: (id: number, orden: number) => Promise<unknown>) {
  const i = ids.indexOf(id);
  const j = direccion === 'arriba' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [orden, x] of ids.entries()) await actualizar(x, orden);
}

export async function guardarRecursoAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const errores: Record<string, string> = {};
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Este recurso no existe.' } };

  const categoriaId = leerId(texto(fd, 'categoriaId', 12));
  const titulo = texto(fd, 'titulo', 200);
  const descripcion = texto(fd, 'descripcion', 1000);
  const tipoTexto = texto(fd, 'tipo', 10);
  const enlace = texto(fd, 'enlace', 1000);
  const urlSubida = texto(fd, 'urlSubida', 1000);

  if (categoriaId === null || !(await db.select({ id: categoriasRecurso.id }).from(categoriasRecurso).where(eq(categoriasRecurso.id, categoriaId)))[0]) errores.categoriaId = 'Elige una categoría.';
  if (!titulo) errores.titulo = 'Escribe el título.';
  if (!(TIPOS as readonly string[]).includes(tipoTexto)) errores.tipo = 'Elige un tipo.';

  let url = '';
  let tipo = tipoTexto as (typeof TIPOS)[number];
  if (urlSubida) {
    if (esUrlBlob(urlSubida, 'recursos')) { url = urlSubida; tipo = /\.pdf$/i.test(new URL(urlSubida).pathname) ? 'pdf' : 'imagen'; } else errores.enlace = 'El fichero no es válido.';
  } else if (enlace) {
    if (enlaceValido(enlace)) url = enlace; else errores.enlace = 'Escribe un enlace completo, con https://.';
  } else if (id === undefined) {
    errores.enlace = 'Sube un PDF o una imagen, o pega un enlace.';
  }

  if (Object.keys(errores).length) return { errores, valores: valoresDe(fd) };
  const datos = { categoriaId: categoriaId!, titulo, descripcion, tipo, ...(url ? { url } : {}) };
  if (id === undefined) {
    const [{ m }] = await db.select({ m: sql<number>`coalesce(max(${recursos.orden}), -1)::int` }).from(recursos).where(eq(recursos.categoriaId, categoriaId!));
    await db.insert(recursos).values({ ...datos, url, orden: m + 1 });
  } else {
    const [r] = await db.update(recursos).set(datos).where(eq(recursos.id, id)).returning({ id: recursos.id });
    if (!r) return { errores: { form: 'Este recurso ya no existe.' }, valores: valoresDe(fd) };
  }
  revalidar();
  return { ok: true };
}

export async function moverRecursoAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const direccion = direccionDe(fd);
  if (id === null || !direccion) return { errores: { form: 'No se puede mover.' } };
  const movido = await db.transaction(async (tx) => {
    const [r] = await tx.select({ categoriaId: recursos.categoriaId }).from(recursos).where(eq(recursos.id, id));
    if (!r) return false;
    const fila = await tx.select({ id: recursos.id }).from(recursos).where(eq(recursos.categoriaId, r.categoriaId)).orderBy(asc(recursos.orden), asc(recursos.id)).for('update');
    await intercambiar(fila.map((f) => f.id), id, direccion, (x, orden) => tx.update(recursos).set({ orden }).where(eq(recursos.id, x)));
    return true;
  });
  revalidar();
  return movido ? { ok: true } : { errores: { form: 'Este recurso ya no existe.' } };
}

export async function ocultarRecursoAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const [r] = id === null ? [] : await db.update(recursos).set({ visible: fd.get('visible') === 'true' }).where(eq(recursos.id, id)).returning({ id: recursos.id });
  revalidar();
  return r ? { ok: true } : { errores: { form: 'Este recurso ya no existe.' } };
}

export async function guardarCategoriaAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Esta categoría no existe.' } };
  const nombre = texto(fd, 'nombre', 100);
  if (!nombre) return { errores: { nombre: 'Escribe el nombre.' }, valores: valoresDe(fd) };
  if (id === undefined) {
    const [{ m }] = await db.select({ m: sql<number>`coalesce(max(${categoriasRecurso.orden}), -1)::int` }).from(categoriasRecurso);
    await db.insert(categoriasRecurso).values({ nombre, orden: m + 1 });
  } else {
    const [c] = await db.update(categoriasRecurso).set({ nombre }).where(eq(categoriasRecurso.id, id)).returning({ id: categoriasRecurso.id });
    if (!c) return { errores: { form: 'Esta categoría ya no existe.' }, valores: valoresDe(fd) };
  }
  revalidar();
  return { ok: true };
}

export async function moverCategoriaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const direccion = direccionDe(fd);
  if (id === null || !direccion) return { errores: { form: 'No se puede mover.' } };
  await db.transaction(async (tx) => {
    const fila = await tx.select({ id: categoriasRecurso.id }).from(categoriasRecurso).orderBy(asc(categoriasRecurso.orden), asc(categoriasRecurso.id)).for('update');
    await intercambiar(fila.map((f) => f.id), id, direccion, (x, orden) => tx.update(categoriasRecurso).set({ orden }).where(eq(categoriasRecurso.id, x)));
  });
  revalidar();
  return { ok: true };
}
