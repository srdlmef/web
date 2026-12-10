import { and, asc, eq, gte, inArray, max } from 'drizzle-orm';
import { db } from '@/db';
import { disponibilidad } from '@/db/esquema';

export async function diasAbiertos(casaId: number, desde: string): Promise<string[]> {
  const rs = await db.select({ dia: disponibilidad.dia }).from(disponibilidad)
    .where(and(eq(disponibilidad.casaId, casaId), gte(disponibilidad.dia, desde)))
    .orderBy(asc(disponibilidad.dia));
  return rs.map((r) => r.dia);
}

export async function guardarDisponibilidad(casaId: number, abrir: string[], cerrar: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    if (abrir.length) await tx.insert(disponibilidad).values(abrir.map((dia) => ({ casaId, dia }))).onConflictDoNothing();
    if (cerrar.length) await tx.delete(disponibilidad).where(and(eq(disponibilidad.casaId, casaId), inArray(disponibilidad.dia, cerrar)));
  });
}

export async function ultimosDiasAbiertos(): Promise<Record<number, string>> {
  const rs = await db.select({ casaId: disponibilidad.casaId, ultimo: max(disponibilidad.dia) }).from(disponibilidad).groupBy(disponibilidad.casaId);
  return Object.fromEntries(rs.map((r) => [r.casaId, r.ultimo!]));
}
