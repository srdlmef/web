import { and, asc, eq, gte, inArray, lte, ne, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { actividades, casas, reservas, type EstadoReserva, type NuevaActividad } from '@/db/esquema';
import { enviarCorreos, eventoDeEstado } from '@/lib/correo';
import type { SolicitudValida } from '@/lib/validacion';

export type ChoqueInfo = { texto: string; desde: string; hasta: string; estado: string };
export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; error: 'choque' | 'estado' | 'no-existe'; choque?: ChoqueInfo };
type Fallo = Extract<Resultado, { ok: false }>;

export const esChoque = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } };
  return ['23P01', '40P01'].includes(err?.cause?.code ?? err?.code ?? '');
};

async function choque(casaId: number, desde: string, hasta: string, excluirReservaId?: number): Promise<Fallo> {
  return { ok: false, error: 'choque', choque: (await buscarChoque(casaId, desde, hasta, excluirReservaId)) ?? undefined };
}

export async function buscarChoque(casaId: number, desde: string, hasta: string, excluirReservaId?: number): Promise<ChoqueInfo | null> {
  const [r] = await db
    .select({ tipo: reservas.tipoActividad, titulo: actividades.titulo, desde: reservas.desde, hasta: reservas.hasta, estado: reservas.estado })
    .from(reservas)
    .leftJoin(actividades, eq(actividades.id, reservas.actividadId))
    .where(and(
      eq(reservas.casaId, casaId),
      inArray(reservas.estado, ['pendiente', 'aprobada']),
      lte(reservas.desde, hasta),
      gte(reservas.hasta, desde),
      excluirReservaId === undefined ? undefined : ne(reservas.id, excluirReservaId),
    ))
    .orderBy(asc(reservas.desde))
    .limit(1);
  return r ? { texto: r.titulo ?? r.tipo, desde: r.desde, hasta: r.hasta, estado: r.estado } : null;
}

async function falloDe(id: number): Promise<Fallo> {
  const [r] = await db.select({ id: reservas.id }).from(reservas).where(eq(reservas.id, id));
  return { ok: false, error: r ? 'estado' : 'no-existe' };
}

export async function crearSolicitud(s: SolicitudValida): Promise<Resultado<{ id: number }>> {
  const [casa] = await db.select({ id: casas.id }).from(casas)
    .where(and(eq(casas.slug, s.casaSlug), eq(casas.solicitable, true), eq(casas.visible, true)));
  if (!casa) return { ok: false, error: 'no-existe' };
  let id: number;
  try {
    [{ id }] = await db.insert(reservas).values({
      casaId: casa.id, desde: s.desde, hasta: s.hasta, tipoActividad: s.tipoActividad, centroId: s.centroId,
      centroOtro: s.centroOtro, contactoNombre: s.contactoNombre, contactoEmail: s.contactoEmail,
      estado: 'pendiente', origen: 'web',
    }).returning({ id: reservas.id });
  } catch (e) {
    if (esChoque(e)) return choque(casa.id, s.desde, s.hasta);
    throw e;
  }
  await enviarCorreos(id, 'recibida');
  return { ok: true, id };
}

async function resolver(id: number, desde: EstadoReserva, a: EstadoReserva, motivo: string | null, extra?: SQL): Promise<Resultado> {
  const filas = await db.update(reservas)
    .set({ estado: a, motivo, resuelta: new Date() })
    .where(and(eq(reservas.id, id), eq(reservas.estado, desde), extra))
    .returning({ id: reservas.id });
  if (!filas.length) return falloDe(id);
  await enviarCorreos(id, eventoDeEstado(a));
  return { ok: true };
}

export const aceptar = (id: number) => resolver(id, 'pendiente', 'aprobada', null);
export const denegar = (id: number, motivo: string) => resolver(id, 'pendiente', 'denegada', motivo);
export const cancelar = (id: number, motivo: string) => resolver(id, 'aprobada', 'cancelada', motivo, eq(reservas.origen, 'web'));

export async function reenviar(id: number): Promise<boolean> {
  const [r] = await db.select({ estado: reservas.estado }).from(reservas)
    .where(and(eq(reservas.id, id), eq(reservas.origen, 'web'), eq(reservas.correoPendiente, true)));
  return r ? enviarCorreos(id, eventoDeEstado(r.estado)) : false;
}

export async function guardarOcupacion(o: {
  id?: number; casaId: number; desde: string; hasta: string; tipoActividad: string; centroId?: number | null; centroOtro?: string | null;
}): Promise<Resultado<{ id: number }>> {
  const datos = {
    casaId: o.casaId, desde: o.desde, hasta: o.hasta, tipoActividad: o.tipoActividad,
    centroId: o.centroId ?? null, centroOtro: o.centroOtro ?? null,
  };
  try {
    if (o.id === undefined) {
      const [r] = await db.insert(reservas).values({ ...datos, estado: 'aprobada', origen: 'panel' }).returning({ id: reservas.id });
      return { ok: true, id: r.id };
    }
    const filas = await db.update(reservas).set(datos)
      .where(and(eq(reservas.id, o.id), inArray(reservas.origen, ['panel', 'web'])))
      .returning({ id: reservas.id });
    return filas.length ? { ok: true, id: o.id } : falloDe(o.id);
  } catch (e) {
    if (esChoque(e)) return choque(o.casaId, o.desde, o.hasta, o.id);
    throw e;
  }
}

export async function borrarOcupacion(id: number): Promise<Resultado> {
  const filas = await db.delete(reservas)
    .where(and(eq(reservas.id, id), eq(reservas.origen, 'panel')))
    .returning({ id: reservas.id });
  return filas.length ? { ok: true } : falloDe(id);
}

export async function eliminarOcupacion(id: number, motivo: string): Promise<Resultado | { ok: false; error: 'motivo' }> {
  const [r] = await db.select({ origen: reservas.origen, estado: reservas.estado, actividadId: reservas.actividadId }).from(reservas).where(eq(reservas.id, id));
  if (!r) return { ok: false, error: 'no-existe' };
  if (r.origen === 'panel') return borrarOcupacion(id);
  if (r.origen === 'actividad') return r.actividadId ? borrarActividad(r.actividadId) : falloDe(id);
  if (!motivo) return { ok: false, error: 'motivo' };
  return r.estado === 'pendiente' ? denegar(id, motivo) : cancelar(id, motivo);
}

export async function guardarActividad(a: NuevaActividad & { id?: number }): Promise<Resultado<{ id: number }>> {
  const { id, ...datos } = a;
  try {
    return await db.transaction(async (tx) => {
      const [act] = id === undefined
        ? await tx.insert(actividades).values(datos).returning({ id: actividades.id })
        : await tx.update(actividades).set(datos).where(eq(actividades.id, id)).returning({ id: actividades.id });
      if (!act) return { ok: false, error: 'no-existe' } as const;
      const [casa] = datos.casaId == null ? [] : await tx.select({ solicitable: casas.solicitable }).from(casas).where(eq(casas.id, datos.casaId));
      if (casa?.solicitable) {
        const reserva = { casaId: datos.casaId!, desde: datos.desde, hasta: datos.hasta, tipoActividad: datos.titulo, estado: 'aprobada' as const };
        await tx.insert(reservas).values({ ...reserva, origen: 'actividad', actividadId: act.id })
          .onConflictDoUpdate({ target: reservas.actividadId, set: reserva });
      } else {
        await tx.delete(reservas).where(eq(reservas.actividadId, act.id));
      }
      return { ok: true, id: act.id } as const;
    });
  } catch (e) {
    if (!esChoque(e) || datos.casaId == null) throw e;
    const [propia] = id === undefined ? [] : await db.select({ id: reservas.id }).from(reservas).where(eq(reservas.actividadId, id));
    return choque(datos.casaId, datos.desde, datos.hasta, propia?.id);
  }
}

export async function ocultarActividad(id: number, visible: boolean): Promise<Resultado> {
  const filas = await db.update(actividades).set({ visible }).where(eq(actividades.id, id)).returning({ id: actividades.id });
  return filas.length ? { ok: true } : { ok: false, error: 'no-existe' };
}

export async function borrarActividad(id: number): Promise<Resultado> {
  const filas = await db.delete(actividades).where(eq(actividades.id, id)).returning({ id: actividades.id });
  return filas.length ? { ok: true } : { ok: false, error: 'no-existe' };
}
