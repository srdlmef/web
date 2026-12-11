'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, gte, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { centros, reservas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { hoyMadrid } from '@/lib/fechas';
import { esReferenciada, esUnica, texto, valoresDe, type EstadoForm } from '@/lib/formularios';

const DESDE = '/panel/centros';

function revalidar() {
  revalidatePath(DESDE);
  revalidatePath('/panel/ocupacion');
  revalidatePath('/casas/[slug]/solicitar', 'page');
}

export async function guardarCentroAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const idTexto = texto(fd, 'id', 12);
  const id = idTexto ? leerId(idTexto) : undefined;
  if (id === null) return { errores: { form: 'Este centro no existe.' } };
  const nombre = texto(fd, 'nombre', 100);
  if (!nombre) return { errores: { nombre: 'Escribe el nombre.' }, valores: valoresDe(fd) };
  try {
    if (id === undefined) await db.insert(centros).values({ nombre });
    else {
      const f = await db.update(centros).set({ nombre }).where(eq(centros.id, id)).returning({ id: centros.id });
      if (!f.length) return { errores: { form: 'Este centro ya no existe.' }, valores: valoresDe(fd) };
    }
  } catch (e) {
    if (!esUnica(e)) throw e;
    return { errores: { nombre: 'Ya existe un centro con ese nombre.' }, valores: valoresDe(fd) };
  }
  revalidar();
  return { ok: true };
}

export async function activarCentroAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  const f = id === null ? [] : await db.update(centros).set({ activo: fd.get('activo') === 'true' }).where(eq(centros.id, id)).returning({ id: centros.id });
  revalidar();
  return f.length ? { ok: true } : { errores: { form: 'Este centro ya no existe.' } };
}

export async function borrarCentroAccion(fd: FormData): Promise<EstadoForm> {
  await requireAdmin(DESDE);
  const id = leerId(fd.get('id'));
  if (id === null) return { errores: { form: 'Este centro ya no existe.' } };
  const hoy = hoyMadrid();
  const ocupado = { errores: { form: 'Este centro tiene reservas próximas. Se ha desactivado en lugar de eliminarlo.' } };
  let r: 'ok' | 'ocupado' | 'no-existe';
  try {
    r = await db.transaction(async (tx) => {
      const [prox] = await tx.select({ id: reservas.id }).from(reservas)
        .where(and(eq(reservas.centroId, id), gte(reservas.hasta, hoy), inArray(reservas.estado, ['pendiente', 'aprobada']))).limit(1);
      if (prox) {
        await tx.update(centros).set({ activo: false }).where(eq(centros.id, id));
        return 'ocupado';
      }
      await tx.delete(reservas).where(eq(reservas.centroId, id));
      const f = await tx.delete(centros).where(eq(centros.id, id)).returning({ id: centros.id });
      return f.length ? 'ok' : 'no-existe';
    });
  } catch (e) {
    if (!esReferenciada(e)) throw e;
    r = 'ocupado';
    await db.update(centros).set({ activo: false }).where(eq(centros.id, id));
  }
  revalidar();
  if (r === 'ocupado') return ocupado;
  return r === 'ok' ? { ok: true } : { errores: { form: 'Este centro ya no existe.' } };
}
