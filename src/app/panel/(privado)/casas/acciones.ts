'use server';

import { revalidatePath } from 'next/cache';
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import { db } from '@/db';
import { actividades, casas, reservas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { enlaceValido, esReferenciada, esUnica, texto, valoresDe, type EstadoForm } from '@/lib/formularios';
import { del } from '@vercel/blob';
import { hoyMadrid } from '@/lib/fechas';
import { direccionDe, intercambiar } from '@/lib/orden';
import { esUrlBlob } from '@/lib/subidas';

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
  const slug = slugDe(nombre);

  if (!nombre || !slug) errores.nombre = 'Escribe el nombre.';
  if (!/^[A-ZÁÉÍÓÚÑ]{2}$/.test(codigo)) errores.codigo = 'El código son 2 letras.';
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) errores.color = 'Elige un color válido.';
  if (!zona) errores.zona = 'Escribe la zona.';
  const plazas = plazasTexto && /^\d+$/.test(plazasTexto) ? Number(plazasTexto) : null;
  if (plazasTexto && (plazas === null || plazas < 1 || plazas > 9999)) errores.plazas = 'Escribe un número de plazas entre 1 y 9999, o déjalo vacío.';
  if (urlExterna && !enlaceValido(urlExterna)) errores.urlExterna = 'Escribe un enlace completo, con https://.';

  if (Object.keys(errores).length) return { errores, valores: valoresDe(fd) };
  const datos = {
    nombre, codigo, color: color.toLowerCase(), zona, lugar, plazas, descripcion, contacto: contacto || null,
    solicitable: fd.get('solicitable') === 'on', urlExterna: urlExterna || null,
  };
  try {
    if (id === undefined) {
      await db.insert(casas).values({ ...datos, slug, orden: sql`(select coalesce(max(${casas.orden}), -1) + 1 from ${casas})` });
      revalidar(slug);
    } else {
      const [c] = await db.update(casas).set(datos).where(eq(casas.id, id)).returning({ slug: casas.slug });
      if (!c) return { errores: { form: 'Esta casa ya no existe.' }, valores: valoresDe(fd) };
      revalidar(c.slug);
    }
  } catch (e) {
    if (!esUnica(e)) throw e;
    return { errores: { nombre: 'Ya existe una casa con un nombre parecido.' }, valores: valoresDe(fd) };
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

export async function borrarCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  if (id === null) return { errores: { form: 'Esta casa ya no existe.' } };
  const hoy = hoyMadrid();
  const ocupada = { errores: { form: 'Esta casa tiene reservas o actividades próximas. Se ha ocultado en lugar de eliminarla.' } };
  let r: { slug: string; fotos: string[] } | 'ocupada' | undefined;
  try {
    r = await db.transaction(async (tx) => {
      const [res] = await tx.select({ id: reservas.id }).from(reservas)
        .where(and(eq(reservas.casaId, id), gte(reservas.hasta, hoy), inArray(reservas.estado, ['pendiente', 'aprobada']))).limit(1);
      const [act] = await tx.select({ id: actividades.id }).from(actividades).where(and(eq(actividades.casaId, id), gte(actividades.hasta, hoy))).limit(1);
      if (res || act) {
        await tx.update(casas).set({ visible: false }).where(eq(casas.id, id));
        return 'ocupada';
      }
      await tx.delete(actividades).where(eq(actividades.casaId, id));
      await tx.delete(reservas).where(eq(reservas.casaId, id));
      const [c] = await tx.delete(casas).where(eq(casas.id, id)).returning({ slug: casas.slug, fotos: casas.fotos });
      return c;
    });
  } catch (e) {
    if (!esReferenciada(e)) throw e;
    r = 'ocupada';
    await db.update(casas).set({ visible: false }).where(eq(casas.id, id));
  }
  if (r === 'ocupada') {
    revalidar();
    return ocupada;
  }
  if (!r) return { errores: { form: 'Esta casa ya no existe.' } };
  await Promise.all(r.fotos.filter((f) => esUrlBlob(f, 'casas')).map((f) => del(f).catch(() => {})));
  revalidar(r.slug);
  return { ok: true };
}

export async function guardarFotoCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const url = texto(fd, 'url', 1000);
  if (!esUrlBlob(url, 'casas')) return { errores: { foto: 'La foto no es válida.' } };
  const [c] = id === null ? [] : await db.update(casas).set({ fotos: sql`array_append(${casas.fotos}, ${url})` }).where(eq(casas.id, id)).returning({ slug: casas.slug });
  revalidar(c?.slug);
  return c ? { ok: true } : { errores: { form: 'Esta casa ya no existe.' } };
}

export async function quitarFotoCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const url = texto(fd, 'url', 1000);
  const [c] = id === null ? [] : await db.update(casas).set({ fotos: sql`array_remove(${casas.fotos}, ${url})` }).where(eq(casas.id, id)).returning({ slug: casas.slug });
  if (c && esUrlBlob(url, 'casas')) await del(url).catch(() => {});
  revalidar(c?.slug);
  return c ? { ok: true } : { errores: { form: 'Esta casa ya no existe.' } };
}

export async function moverCasaAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const direccion = direccionDe(fd);
  if (id === null || !direccion) return { errores: { form: 'No se puede mover.' } };
  await db.transaction(async (tx) => {
    const fila = await tx.select({ id: casas.id }).from(casas).orderBy(asc(casas.orden), asc(casas.nombre)).for('update');
    await intercambiar(fila.map((f) => f.id), id, direccion, (x, orden) => tx.update(casas).set({ orden }).where(eq(casas.id, x)));
  });
  revalidar();
  return { ok: true };
}
