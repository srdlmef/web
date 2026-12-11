import { cache } from 'react';
import { and, asc, desc, eq, gte, inArray, isNull, lte, ne, notExists, or, sql, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import { diasEntre, hoyMadrid } from '@/lib/fechas';
import { actividades, casas, categoriasRecurso, centros, disponibilidad, recursos, reservas, type EstadoReserva } from '@/db/esquema';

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
  descripcion: string;
  enlace: string | null;
  pendiente: boolean;
  delegacion: boolean;
};

const resumen = {
  slug: casas.slug, nombre: casas.nombre, codigo: casas.codigo, color: casas.color, solicitable: casas.solicitable,
};

const activa = inArray(reservas.estado, ['pendiente', 'aprobada']);

// cache: the calendar page and opcionesFiltroCalendario ask for the same unfiltered events in one render
export const eventosProximos = cache(async (hoy: string, filtro = ''): Promise<EventoPublico[]> => {
  const deCasa = filtro && filtro !== 'delegacion' ? eq(casas.slug, filtro) : undefined;

  const [rs, as] = await Promise.all([filtro === 'delegacion' ? [] : db
    .select({
      id: reservas.id, desde: reservas.desde, hasta: reservas.hasta, titulo: reservas.tipoActividad, estado: reservas.estado,
      centro: centros.nombre, centroOtro: reservas.centroOtro, casa: resumen,
    })
    .from(reservas)
    .innerJoin(casas, eq(casas.id, reservas.casaId))
    .leftJoin(centros, eq(centros.id, reservas.centroId))
    .where(and(activa, isNull(reservas.actividadId), gte(reservas.hasta, hoy), eq(casas.visible, true), deCasa)),
  db
    .select({
      id: actividades.id, titulo: actividades.titulo, desde: actividades.desde, hasta: actividades.hasta,
      lugar: actividades.lugar, para: actividades.para, descripcion: actividades.descripcion, enlace: actividades.enlace, organiza: actividades.organiza, casa: resumen,
    })
    .from(actividades)
    .leftJoin(casas, eq(casas.id, actividades.casaId))
    .where(and(
      eq(actividades.visible, true), gte(actividades.hasta, hoy), or(isNull(actividades.casaId), eq(casas.visible, true)),
      filtro === 'delegacion' ? eq(actividades.organiza, 'delegacion') : deCasa,
    )),
  ]);

  return [
    ...rs.map((r): EventoPublico => ({
      clave: `r${r.id}`, tipo: 'reserva', titulo: r.titulo, desde: r.desde, hasta: r.hasta, casa: r.casa,
      lugar: r.casa.nombre, detalle: r.centro ?? r.centroOtro ?? '', descripcion: '', enlace: null, pendiente: r.estado === 'pendiente', delegacion: false,
    })),
    ...as.map((a): EventoPublico => ({
      clave: `a${a.id}`, tipo: 'actividad', titulo: a.titulo, desde: a.desde, hasta: a.hasta, casa: a.casa,
      lugar: a.lugar, detalle: a.para ? `Para ${a.para}` : '', descripcion: a.descripcion,
      enlace: a.enlace && /^https?:\/\//i.test(a.enlace) ? a.enlace : null, pendiente: false, delegacion: a.organiza === 'delegacion',
    })),
  ].sort((x, y) => x.desde.localeCompare(y.desde) || x.hasta.localeCompare(y.hasta));
});

export async function opcionesFiltroCalendario(hoy: string): Promise<{ valor: string; texto: string }[]> {
  const [eventos, lista] = await Promise.all([
    eventosProximos(hoy, ''),
    db.select({ slug: casas.slug, nombre: casas.nombre, solicitable: casas.solicitable })
      .from(casas).where(eq(casas.visible, true)).orderBy(asc(casas.orden), asc(casas.nombre)),
  ]);
  const conEventos = new Set(eventos.map((e) => e.casa?.slug));
  return [
    { valor: '', texto: 'Todo' },
    { valor: 'delegacion', texto: 'Delegación' },
    ...lista.filter((c) => c.solicitable || conEventos.has(c.slug)).map((c) => ({ valor: c.slug, texto: c.nombre })),
  ];
}

export async function proximaOcupacionPorCasa(hoy: string) {
  const [lista, ocupadas] = await Promise.all([
    db.select({ id: casas.id, ...resumen, lugar: casas.lugar, zona: casas.zona, plazas: casas.plazas })
      .from(casas).where(and(eq(casas.solicitable, true), eq(casas.visible, true))).orderBy(asc(casas.orden), asc(casas.nombre)),
    db.select({ casaId: reservas.casaId, desde: reservas.desde, hasta: reservas.hasta })
      .from(reservas).where(and(activa, gte(reservas.hasta, hoy))).orderBy(asc(reservas.desde)),
  ]);
  return lista.map(({ id, ...c }) => {
    const r = ocupadas.find((o) => o.casaId === id);
    return { ...c, proxima: r ? { desde: r.desde, hasta: r.hasta } : null };
  });
}

export type CasaPublica = {
  id: number; slug: string; nombre: string; codigo: string; color: string; solicitable: boolean;
  zona: string; lugar: string; plazas: number | null; contacto: string | null; descripcion: string; fotos: string[]; urlExterna: string | null;
};

const publica = { id: casas.id, ...resumen, zona: casas.zona, lugar: casas.lugar, plazas: casas.plazas, contacto: casas.contacto, descripcion: casas.descripcion, fotos: casas.fotos, urlExterna: casas.urlExterna };
const ordenCasas = [asc(casas.orden), asc(casas.nombre)];

export async function buscarCasas(f: { zona?: string; plazas?: number; desde?: string; hasta?: string }) {
  const comunes = [
    eq(casas.visible, true),
    f.zona ? eq(casas.zona, f.zona) : undefined,
    f.plazas ? gte(casas.plazas, f.plazas) : undefined,
  ];
  const libre: SQL | undefined = f.desde && f.hasta
    ? notExists(db.select({ x: reservas.id }).from(reservas)
      .where(and(eq(reservas.casaId, casas.id), activa, lte(reservas.desde, f.hasta), gte(reservas.hasta, f.desde))))
    : undefined;
  const abierta: SQL | undefined = f.desde && f.hasta
    ? sql`(select count(*) from ${disponibilidad} where ${disponibilidad.casaId} = ${casas.id} and ${disponibilidad.dia} between ${f.desde} and ${f.hasta}) = (${f.hasta}::date - ${f.desde}::date + 1)`
    : undefined;
  const [solicitables, otras] = await Promise.all([
    db.select(publica).from(casas).where(and(...comunes, eq(casas.solicitable, true), libre, abierta)).orderBy(...ordenCasas),
    db.select(publica).from(casas).where(and(...comunes, eq(casas.solicitable, false))).orderBy(...ordenCasas),
  ]);
  return { solicitables, otras };
}

export async function zonas(): Promise<string[]> {
  const r = await db.selectDistinct({ zona: casas.zona }).from(casas).where(eq(casas.visible, true)).orderBy(asc(casas.zona));
  return r.map((x) => x.zona);
}

export async function casaPorSlug(slug: string): Promise<CasaPublica | null> {
  const [c] = await db.select(publica).from(casas).where(and(eq(casas.slug, slug), eq(casas.visible, true)));
  return c ?? null;
}

export async function ocupacionCasa(casaId: number, desde: string, hasta: string) {
  const rs = await db
    .select({ desde: reservas.desde, hasta: reservas.hasta, texto: reservas.tipoActividad, centro: centros.nombre, centroOtro: reservas.centroOtro, estado: reservas.estado, deActividad: reservas.actividadId, actividadVisible: actividades.visible })
    .from(reservas)
    .leftJoin(centros, eq(centros.id, reservas.centroId))
    .leftJoin(actividades, eq(actividades.id, reservas.actividadId))
    .where(and(eq(reservas.casaId, casaId), activa, lte(reservas.desde, hasta), gte(reservas.hasta, desde)))
    .orderBy(asc(reservas.desde));
  return rs.map((r) => ({ desde: r.desde, hasta: r.hasta, texto: r.deActividad && !r.actividadVisible ? 'Ocupado' : r.texto, centro: r.centro ?? r.centroOtro ?? '', pendiente: r.estado === 'pendiente' }));
}

export async function estadoDias(casaId: number, hoy: string): Promise<Record<string, 'ocupado' | 'pendiente'>> {
  const rs = await db.select({ desde: reservas.desde, hasta: reservas.hasta, estado: reservas.estado }).from(reservas)
    .where(and(eq(reservas.casaId, casaId), activa, gte(reservas.hasta, hoy)));
  const dias: Record<string, 'ocupado' | 'pendiente'> = {};
  for (const r of rs) {
    for (const d of diasEntre(r.desde < hoy ? hoy : r.desde, r.hasta)) dias[d] = r.estado === 'pendiente' ? 'pendiente' : 'ocupado';
  }
  return dias;
}

export async function diasBloqueados(casaId: number, hoy: string): Promise<string[]> {
  return Object.keys(await estadoDias(casaId, hoy)).sort();
}

export async function centrosActivos(): Promise<{ id: number; nombre: string }[]> {
  return db.select({ id: centros.id, nombre: centros.nombre }).from(centros).where(eq(centros.activo, true)).orderBy(asc(centros.nombre));
}

export async function solicitudEnviada(id: number) {
  const [r] = await db.select({ casa: casas.nombre, slug: casas.slug, desde: reservas.desde, hasta: reservas.hasta })
    .from(reservas).innerJoin(casas, eq(casas.id, reservas.casaId))
    .where(and(eq(reservas.id, id), eq(reservas.origen, 'web')));
  return r ?? null;
}

export type RecursoPublico = { id: number; titulo: string; descripcion: string; tipo: 'pdf' | 'video' | 'web' | 'imagen'; url: string };

const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function categoriasRecursos(): Promise<{ id: number; nombre: string }[]> {
  return db.select({ id: categoriasRecurso.id, nombre: categoriasRecurso.nombre }).from(categoriasRecurso)
    .orderBy(asc(categoriasRecurso.orden), asc(categoriasRecurso.id));
}

export async function recursosPublicos(f: { q?: string; categoria?: number }) {
  const filas = await db
    .select({
      categoriaId: categoriasRecurso.id, categoriaNombre: categoriasRecurso.nombre,
      id: recursos.id, titulo: recursos.titulo, descripcion: recursos.descripcion, tipo: recursos.tipo, url: recursos.url,
    })
    .from(recursos)
    .innerJoin(categoriasRecurso, eq(categoriasRecurso.id, recursos.categoriaId))
    .where(and(eq(recursos.visible, true), f.categoria ? eq(recursos.categoriaId, f.categoria) : undefined))
    .orderBy(asc(categoriasRecurso.orden), asc(categoriasRecurso.id), asc(recursos.orden), asc(recursos.id));
  const q = plano(f.q?.trim() ?? '');
  const grupos: { categoria: { id: number; nombre: string }; recursos: RecursoPublico[] }[] = [];
  for (const { categoriaId, categoriaNombre, ...r } of filas) {
    if (q && !plano(`${r.titulo} ${r.descripcion}`).includes(q)) continue;
    let g = grupos.at(-1);
    if (g?.categoria.id !== categoriaId) grupos.push((g = { categoria: { id: categoriaId, nombre: categoriaNombre }, recursos: [] }));
    g.recursos.push(r);
  }
  return grupos;
}

export type SolicitudPanel = {
  id: number; casa: { nombre: string; codigo: string; color: string }; desde: string; hasta: string;
  tipoActividad: string; centro: string; contactoNombre: string; contactoEmail: string;
  estado: EstadoReserva; motivo: string | null;
  correoPendiente: boolean; enviada: string; sinRespuesta: boolean;
};

async function filasPanel(where: SQL, orden: SQL): Promise<SolicitudPanel[]> {
  const hoy = hoyMadrid();
  const rs = await db
    .select({
      id: reservas.id, casa: { nombre: casas.nombre, codigo: casas.codigo, color: casas.color }, desde: reservas.desde, hasta: reservas.hasta,
      tipoActividad: reservas.tipoActividad, centro: centros.nombre, centroOtro: reservas.centroOtro,
      contactoNombre: reservas.contactoNombre, contactoEmail: reservas.contactoEmail, estado: reservas.estado,
      motivo: reservas.motivo, correoPendiente: reservas.correoPendiente, creada: reservas.creada,
    })
    .from(reservas)
    .innerJoin(casas, eq(casas.id, reservas.casaId))
    .leftJoin(centros, eq(centros.id, reservas.centroId))
    .where(and(eq(reservas.origen, 'web'), where))
    .orderBy(orden, asc(reservas.id));
  return rs.map(({ centro, centroOtro, creada, ...r }) => ({
    ...r, centro: centro ?? centroOtro ?? '', contactoNombre: r.contactoNombre ?? '', contactoEmail: r.contactoEmail ?? '',
    enviada: hoyMadrid(creada), sinRespuesta: r.estado === 'pendiente' && r.hasta < hoy,
  }));
}

export async function solicitudesPanel(q?: string) {
  const [pendientes, todas] = await Promise.all([
    filasPanel(eq(reservas.estado, 'pendiente'), asc(reservas.creada)),
    filasPanel(ne(reservas.estado, 'pendiente'), desc(reservas.creada)),
  ]);
  const b = plano(q?.trim() ?? '');
  const historial = b ? todas.filter((s) => plano(`${s.casa.nombre} ${s.centro} ${s.contactoNombre} ${s.contactoEmail}`).includes(b)) : todas;
  return { pendientes, historial };
}

export async function solicitudPanel(id: number): Promise<SolicitudPanel | null> {
  const [s] = await filasPanel(eq(reservas.id, id), asc(reservas.id));
  return s ?? null;
}

export async function casasSolicitables(): Promise<{ id: number; nombre: string }[]> {
  return db.select({ id: casas.id, nombre: casas.nombre }).from(casas).where(eq(casas.solicitable, true)).orderBy(asc(casas.orden), asc(casas.nombre));
}

export type OcupacionPanel = {
  id: number; casaId: number; casa: string; contactoNombre: string | null; contactoEmail: string | null; desde: string; hasta: string; tipoActividad: string; centro: string; centroId: number | null; centroOtro: string | null;
  estado: EstadoReserva; origen: 'web' | 'panel' | 'actividad'; editable: boolean;
};

export async function ocupacionPanel(casaId?: number): Promise<OcupacionPanel[]> {
  const rs = await db
    .select({
      id: reservas.id, casaId: reservas.casaId, casa: casas.nombre, contactoNombre: reservas.contactoNombre, contactoEmail: reservas.contactoEmail, desde: reservas.desde, hasta: reservas.hasta, tipoActividad: reservas.tipoActividad, centro: centros.nombre,
      centroId: reservas.centroId, centroOtro: reservas.centroOtro, estado: reservas.estado, origen: reservas.origen,
    })
    .from(reservas)
    .innerJoin(casas, eq(casas.id, reservas.casaId))
    .leftJoin(centros, eq(centros.id, reservas.centroId))
    .where(and(casaId ? eq(reservas.casaId, casaId) : eq(casas.solicitable, true), activa, gte(reservas.hasta, hoyMadrid())))
    .orderBy(asc(reservas.desde), asc(reservas.id));
  return rs.map(({ centro, ...r }) => ({ ...r, centro: centro ?? r.centroOtro ?? '', editable: r.origen !== 'actividad' }));
}

export async function actividadesPanel() {
  return db.select().from(actividades).orderBy(desc(actividades.desde), asc(actividades.id));
}

export async function casasParaActividad(incluirId?: number | null): Promise<{ id: number; nombre: string; solicitable: boolean }[]> {
  return db.select({ id: casas.id, nombre: casas.nombre, solicitable: casas.solicitable }).from(casas)
    .where(incluirId ? or(eq(casas.visible, true), eq(casas.id, incluirId)) : eq(casas.visible, true)).orderBy(asc(casas.orden), asc(casas.nombre));
}
