import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { diasEntre } from '@/lib/fechas';
import {
  casas, categoriasRecurso, centros, disponibilidad, recursos, reservas, type NuevoRecurso, type Casa, type Centro, type NuevaCasa, type NuevaReserva, type Reserva,
} from '@/db/esquema';

export async function limpiarBD() {
  await db.execute(sql`TRUNCATE casas, disponibilidad, centros, actividades, reservas, categorias_recurso, recursos, intentos_solicitud RESTART IDENTITY CASCADE`);
}

let n = 0;
export async function crearCasa(p: Partial<NuevaCasa> = {}): Promise<Casa> {
  n++;
  const [c] = await db.insert(casas).values({
    slug: `casa-${n}`, nombre: `Casa ${n}`, codigo: 'CA', color: '#2446b3', zona: 'Zona', lugar: 'Lugar',
    solicitable: true, visible: true, ...p,
  }).returning();
  return c;
}

export async function crearCentro(nombre = 'Centro Test'): Promise<Centro> {
  const [c] = await db.insert(centros).values({ nombre }).returning();
  return c;
}

export function reservaBase(casa: Casa, desde: string, hasta: string, estado: Reserva['estado']): NuevaReserva {
  return { casaId: casa.id, desde, hasta, tipoActividad: 'Convivencia', estado, origen: 'panel' };
}

export async function crearReservaPendiente(p: Partial<NuevaReserva> = {}): Promise<number> {
  const casaId = p.casaId ?? (await crearCasa()).id;
  const [r] = await db.insert(reservas).values({
    casaId, desde: '2027-02-01', hasta: '2027-02-03', tipoActividad: 'Convivencia', estado: 'pendiente',
    origen: 'web', contactoNombre: 'Ana', contactoEmail: 'ana@example.com', ...p,
  }).returning({ id: reservas.id });
  return r.id;
}

export async function leerReserva(id: number): Promise<Reserva> {
  const [r] = await db.select().from(reservas).where(sql`${reservas.id} = ${id}`);
  return r;
}

export async function crearRecurso(categoria: string, p: Partial<NuevoRecurso> = {}, orden = 0) {
  let [c] = await db.select().from(categoriasRecurso).where(sql`${categoriasRecurso.nombre} = ${categoria}`);
  c ??= (await db.insert(categoriasRecurso).values({ nombre: categoria, orden }).returning())[0];
  const [r] = await db.insert(recursos).values({
    categoriaId: c.id, titulo: 'Recurso', tipo: 'pdf', url: 'https://example.com/a.pdf', ...p,
  }).returning();
  return { categoria: c, recurso: r };
}

export async function abrirDias(casaId: number, desde: string, hasta: string) {
  await db.insert(disponibilidad).values(diasEntre(desde, hasta).map((dia) => ({ casaId, dia }))).onConflictDoNothing();
}
