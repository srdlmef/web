'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { casas, centros, reservas } from '@/db/esquema';
import { enviarCorreos } from '@/lib/correo';
import { leerId, requireAdmin } from '@/lib/admin';
import { hoyMadrid, TIPOS } from '@/lib/fechas';
import { leerFechas, mensajeChoque, texto, valoresDe, type EstadoForm } from '@/lib/formularios';
import { eliminarOcupacion, guardarOcupacion } from '@/lib/reservas';

function revalidar() {
  revalidatePath('/panel/ocupacion');
  revalidatePath('/');
  revalidatePath('/panel');
  revalidatePath('/panel/actividades');
}

export async function guardarOcupacionAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/ocupacion');
  const errores: Record<string, string> = {};
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Esta ocupación no existe.' } };

  const casaId = leerId(texto(fd, 'casaId', 12));
  if (casaId === null) errores.casaId = 'Elige una casa.';
  else {
    const [casa] = await db.select({ solicitable: casas.solicitable }).from(casas).where(eq(casas.id, casaId));
    if (!casa?.solicitable) errores.casaId = 'Elige una casa de la lista.';
  }

  const { desde, hasta } = leerFechas(fd, errores);
  const hoy = hoyMadrid();
  if (id === undefined && !errores.desde && desde < hoy) errores.desde = 'La fecha de inicio no puede ser anterior a hoy.';
  if (id !== undefined && !errores.hasta && hasta < hoy) errores.hasta = 'La fecha de fin no puede ser anterior a hoy.';

  const tipo = texto(fd, 'tipo', 40);
  const tipoOtro = texto(fd, 'tipoOtro', 100);
  let tipoActividad = tipo;
  if (tipo === 'otro') {
    if (!tipoOtro) errores.tipoOtro = 'Escribe qué tipo de actividad es.';
    tipoActividad = tipoOtro;
  } else if (!(TIPOS as readonly string[]).includes(tipo)) errores.tipo = 'Elige el tipo de actividad.';

  const centro = texto(fd, 'centro', 12);
  const centroOtro = texto(fd, 'centroOtro', 100);
  let centroId: number | null = null;
  if (centro === 'otro') {
    if (!centroOtro) errores.centroOtro = 'Escribe el nombre del centro.';
  } else {
    centroId = leerId(centro);
    const [c] = centroId === null ? [] : await db.select({ id: centros.id }).from(centros).where(eq(centros.id, centroId));
    if (!c) errores.centro = 'Elige un centro, o «Otro».';
  }

  if (Object.keys(errores).length) return { errores, valores: valoresDe(fd) };
  const r = await guardarOcupacion({
    id, casaId: casaId!, desde, hasta, tipoActividad, centroId, centroOtro: centro === 'otro' ? centroOtro : null,
  });
  if (r.ok && id !== undefined && fd.get('avisar') === '1') {
    const [w] = await db.select({ id: reservas.id }).from(reservas).where(and(eq(reservas.id, id), eq(reservas.origen, 'web')));
    if (w && !(await enviarCorreos(id, 'modificada'))) {
      await db.update(reservas).set({ correoPendiente: false }).where(eq(reservas.id, id));
      revalidar();
      return { ok: true, aviso: 'Se han guardado los cambios, pero no se ha podido enviar el correo.' };
    }
  }
  revalidar();
  if (r.ok) return { ok: true };
  return { errores: { form: r.error === 'choque' ? mensajeChoque(r.choque) : 'Esta ocupación ya no se puede editar.' }, valores: valoresDe(fd) };
}

export async function borrarOcupacionAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/ocupacion');
  const id = leerId(fd.get('id'));
  const r = id === null ? null : await eliminarOcupacion(id, texto(fd, 'motivo', 1000));
  revalidar();
  if (r?.ok) return { ok: true };
  return { errores: { form: r?.error === 'motivo' ? 'Escribe el motivo.' : 'Esta ocupación ya no existe o no se puede eliminar.' } };
}
