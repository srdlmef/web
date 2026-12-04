'use server';

import { revalidatePath } from 'next/cache';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { enlaceValido, esUnica, texto, valoresDe, type EstadoForm } from '@/lib/formularios';
import { subirFichero } from '@/lib/subidas';

const DESDE = '/panel/casas';

function revalidar(slug?: string) {
  for (const r of [DESDE, '/', '/casas', '/panel/ocupacion', '/panel/actividades']) revalidatePath(r);
  if (slug) revalidatePath(`/casas/${slug}`);
}

const slugDe = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export async function guardarCasaAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const errores: Record<string, string> = {};
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Esta casa no existe.' } };

  const nombre = texto(fd, 'nombre', 100);
  const codigo = texto(fd, 'codigo', 2).toUpperCase();
  const color = texto(fd, 'color', 7);
  const zona = texto(fd, 'zona', 100);
  const lugar = texto(fd, 'lugar', 150);
  const plazasTexto = texto(fd, 'plazas', 6);
  const descripcion = texto(fd, 'descripcion', 3000);
  const contacto = texto(fd, 'contacto', 300);
  const urlExterna = texto(fd, 'urlExterna', 500);
  const ordenTexto = texto(fd, 'orden', 6);
  const slug = slugDe(nombre);

  if (!nombre || !slug) errores.nombre = 'Escribe el nombre.';
  if (!/^[A-ZÁÉÍÓÚÑ]{2}$/.test(codigo)) errores.codigo = 'El código son 2 letras.';
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) errores.color = 'Elige un color válido.';
  if (!zona) errores.zona = 'Escribe la zona.';
  if (!lugar) errores.lugar = 'Escribe el lugar.';
  const plazas = plazasTexto ? Number(plazasTexto) : null;
  if (plazas !== null && !(Number.isInteger(plazas) && plazas >= 1 && plazas <= 9999)) errores.plazas = 'Escribe un número de plazas entre 1 y 9999, o déjalo vacío.';
  const orden = ordenTexto ? Number(ordenTexto) : 0;
  if (!Number.isInteger(orden) || orden < 0 || orden > 9999) errores.orden = 'Escribe un número entre 0 y 9999.';
  if (urlExterna && !enlaceValido(urlExterna)) errores.urlExterna = 'Escribe un enlace completo, con https://.';

  if (Object.keys(errores).length) return { errores, valores: valoresDe(fd) };
  const datos = {
    nombre, codigo, color: color.toLowerCase(), zona, lugar, plazas, descripcion, contacto: contacto || null,
    solicitable: fd.get('solicitable') === 'on', urlExterna: urlExterna || null, orden,
  };
  try {
    if (id === undefined) {
      await db.insert(casas).values({ ...datos, slug });
      revalidar(slug);
    } else {
      const [c] = await db.update(casas).set(datos).where(eq(casas.id, id)).returning({ slug: casas.slug });
      if (!c) return { errores: { form: 'Esta casa ya no existe.' }, valores: valoresDe(fd) };
      revalidar(c.slug);
    }
  } catch (e) {
    if (!esUnica(e)) throw e;
    return { errores: { nombre: 'Ya existe una casa con un nombre igual.' }, valores: valoresDe(fd) };
  }
  return { ok: true };
}

export async function ocultarCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const [c] = id === null ? [] : await db.update(casas).set({ visible: fd.get('visible') === 'true' }).where(eq(casas.id, id)).returning({ slug: casas.slug });
  revalidar(c?.slug);
  return c ? { ok: true } : { errores: { form: 'Esta casa ya no existe.' } };
}

export async function subirFotoCasaAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const foto = fd.get('foto');
  if (id === null) return { errores: { form: 'Esta casa no existe.' } };
  if (!(foto instanceof File) || foto.size === 0) return { errores: { foto: 'Elige una imagen.' } };
  let url: string;
  try {
    url = await subirFichero(foto, 'casas');
  } catch (e) {
    return { errores: { foto: e instanceof Error ? e.message : 'No se pudo subir la imagen.' } };
  }
  const [c] = await db.update(casas).set({ fotos: sql`array_append(${casas.fotos}, ${url})` }).where(eq(casas.id, id)).returning({ slug: casas.slug });
  revalidar(c?.slug);
  return c ? { ok: true } : { errores: { form: 'Esta casa ya no existe.' } };
}

export async function quitarFotoCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const url = texto(fd, 'url', 1000);
  const [c] = id === null ? [] : await db.update(casas).set({ fotos: sql`array_remove(${casas.fotos}, ${url})` }).where(eq(casas.id, id)).returning({ slug: casas.slug });
  revalidar(c?.slug);
  return c ? { ok: true } : { errores: { form: 'Esta casa ya no existe.' } };
}
