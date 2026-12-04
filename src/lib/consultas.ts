import { and, asc, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import { db } from '@/db';
import { actividades, casas, centros, reservas } from '@/db/esquema';

export type CasaResumen = { slug: string; nombre: string; codigo: string; color: string; solicitable: boolean };

export type EventoPublico = {
  clave: string;
  tipo: 'reserva' | 'actividad';
  titulo: string;
  desde: string;
  hasta: string;
  casa: CasaResumen | null;
  lugar: string;
  detalle: string;
  pendiente: boolean;
  delegacion: boolean;
};

const resumen = {
  slug: casas.slug, nombre: casas.nombre, codigo: casas.codigo, color: casas.color, solicitable: casas.solicitable,
};

const activa = inArray(reservas.estado, ['pendiente', 'aprobada']);

export async function eventosProximos(hoy: string, filtro?: string): Promise<EventoPublico[]> {
  const deCasa = filtro && filtro !== 'delegacion' ? eq(casas.slug, filtro) : undefined;

  const rs = filtro === 'delegacion' ? [] : await db
    .select({
      id: reservas.id, desde: reservas.desde, hasta: reservas.hasta, titulo: reservas.tipoActividad, estado: reservas.estado,
      centro: centros.nombre, centroOtro: reservas.centroOtro, casa: resumen,
    })
    .from(reservas)
    .innerJoin(casas, eq(casas.id, reservas.casaId))
    .leftJoin(centros, eq(centros.id, reservas.centroId))
    .where(and(activa, isNull(reservas.actividadId), gte(reservas.hasta, hoy), eq(casas.visible, true), deCasa));

  const as = await db
    .select({
      id: actividades.id, titulo: actividades.titulo, desde: actividades.desde, hasta: actividades.hasta,
      lugar: actividades.lugar, para: actividades.para, organiza: actividades.organiza, casa: resumen,
    })
    .from(actividades)
    .leftJoin(casas, eq(casas.id, actividades.casaId))
    .where(and(
      eq(actividades.visible, true), gte(actividades.hasta, hoy), or(isNull(actividades.casaId), eq(casas.visible, true)),
      filtro === 'delegacion' ? eq(actividades.organiza, 'delegacion') : deCasa,
    ));

  return [
    ...rs.map((r): EventoPublico => ({
      clave: `r${r.id}`, tipo: 'reserva', titulo: r.titulo, desde: r.desde, hasta: r.hasta, casa: r.casa,
      lugar: r.casa.nombre, detalle: r.centro ?? r.centroOtro ?? '', pendiente: r.estado === 'pendiente', delegacion: false,
    })),
    ...as.map((a): EventoPublico => ({
      clave: `a${a.id}`, tipo: 'actividad', titulo: a.titulo, desde: a.desde, hasta: a.hasta, casa: a.casa,
      lugar: a.lugar, detalle: `Para ${a.para}`, pendiente: false, delegacion: a.organiza === 'delegacion',
    })),
  ].sort((x, y) => x.desde.localeCompare(y.desde) || x.hasta.localeCompare(y.hasta));
}

export async function opcionesFiltroCalendario(hoy: string): Promise<{ valor: string; texto: string }[]> {
  const conEventos = new Set((await eventosProximos(hoy)).map((e) => e.casa?.slug));
  const lista = await db.select({ slug: casas.slug, nombre: casas.nombre, solicitable: casas.solicitable })
    .from(casas).where(eq(casas.visible, true)).orderBy(asc(casas.orden), asc(casas.nombre));
  return [
    { valor: '', texto: 'Todo' },
    { valor: 'delegacion', texto: 'Delegación' },
    ...lista.filter((c) => c.solicitable || conEventos.has(c.slug)).map((c) => ({ valor: c.slug, texto: c.nombre })),
  ];
}

export async function proximaOcupacionPorCasa(hoy: string) {
  const lista = await db.select({ id: casas.id, ...resumen, lugar: casas.lugar, zona: casas.zona, plazas: casas.plazas })
    .from(casas).where(and(eq(casas.solicitable, true), eq(casas.visible, true))).orderBy(asc(casas.orden), asc(casas.nombre));
  const ocupadas = await db.select({ casaId: reservas.casaId, desde: reservas.desde, hasta: reservas.hasta })
    .from(reservas).where(and(activa, gte(reservas.hasta, hoy))).orderBy(asc(reservas.desde));
  return lista.map(({ id, ...c }) => {
    const r = ocupadas.find((o) => o.casaId === id);
    return { ...c, proxima: r ? { desde: r.desde, hasta: r.hasta } : null };
  });
}
