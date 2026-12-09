'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { actividades, casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { hoyMadrid } from '@/lib/fechas';
import { enlaceValido, leerFechas, mensajeChoque, texto, valoresDe, type EstadoForm } from '@/lib/formularios';
import { borrarActividad, guardarActividad, ocultarActividad } from '@/lib/reservas';

function revalidar() {
  revalidatePath('/panel/actividades');
  revalidatePath('/panel/ocupacion');
  revalidatePath('/');
}

export async function guardarActividadAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/actividades');
  const errores: Record<string, string> = {};
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Esta actividad no existe.' } };

  const titulo = texto(fd, 'titulo', 150);
  const lugar = texto(fd, 'lugar', 150);
  const para = texto(fd, 'para', 150);
  const descripcion = texto(fd, 'descripcion', 2000);
  const enlace = texto(fd, 'enlace', 500);
  const organiza = texto(fd, 'organiza', 20);
  if (!titulo) errores.titulo = 'Escribe el título.';
  if (!lugar) errores.lugar = 'Escribe el lugar.';
  if (!para) errores.para = 'Escribe a quién va dirigida.';
  if (organiza !== 'delegacion' && organiza !== 'otro') errores.organiza = 'Elige quién organiza.';
  if (enlace && !enlaceValido(enlace)) errores.enlace = 'Escribe un enlace completo, con https://.';
  const { desde, hasta } = leerFechas(fd, errores);
  const hoy = hoyMadrid();
  if (id === undefined && !errores.desde && desde < hoy) errores.desde = 'La fecha de inicio no puede ser anterior a hoy.';
  if (id !== undefined && !errores.hasta && hasta < hoy) errores.hasta = 'La fecha de fin no puede ser anterior a hoy.';

  const casaTexto = texto(fd, 'casaId', 12);
  let casaId: number | null = null;
  if (casaTexto) {
    casaId = leerId(casaTexto);
    const [actual] = id && casaId !== null ? await db.select({ casaId: actividades.casaId }).from(actividades).where(eq(actividades.id, id)) : [];
    const visible = actual?.casaId === casaId ? undefined : eq(casas.visible, true);
    const [c] = casaId === null ? [] : await db.select({ id: casas.id }).from(casas).where(and(eq(casas.id, casaId), visible));
    if (!c) errores.casaId = 'Elige una casa de la lista.';
  }

  if (Object.keys(errores).length) return { errores, valores: valoresDe(fd) };
  const r = await guardarActividad({
    id, titulo, desde, hasta, lugar, casaId, organiza: organiza as 'delegacion' | 'otro', para, descripcion, enlace: enlace || null,
  });
  revalidar();
  if (r.ok) return { ok: true };
  return { errores: { form: r.error === 'choque' ? mensajeChoque(r.choque) : 'Esta actividad ya no existe.' }, valores: valoresDe(fd) };
}

export async function ocultarActividadAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/actividades');
  const id = leerId(fd.get('id'));
  const r = id === null ? null : await ocultarActividad(id, fd.get('visible') === 'true');
  revalidar();
  return r?.ok ? { ok: true } : { errores: { form: 'Esta actividad ya no existe.' } };
}

export async function borrarActividadAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/actividades');
  const id = leerId(fd.get('id'));
  const r = id === null ? null : await borrarActividad(id);
  revalidar();
  return r?.ok ? { ok: true } : { errores: { form: 'Esta actividad ya no existe.' } };
}
