'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { guardarDisponibilidad } from '@/lib/disponibilidad';
import { esFechaValida, hoyMadrid } from '@/lib/fechas';
import type { EstadoForm } from '@/lib/formularios';

const MAX_FECHAS = 1000;

const lista = (fd: FormData, k: string) => String(fd.get(k) ?? '').split(',').filter(Boolean);

export async function guardarDisponibilidadAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm> {
  await requireAdmin('/panel/casas');
  const id = leerId(String(fd.get('id') ?? ''));
  const [casa] = id === null ? [] : await db.select({ slug: casas.slug, solicitable: casas.solicitable }).from(casas).where(eq(casas.id, id));
  if (!casa?.solicitable || id === null) return { errores: { form: 'Esta casa no existe.' } };

  const abrir = lista(fd, 'abrir');
  const cerrar = lista(fd, 'cerrar');
  const hoy = hoyMadrid();
  const todas = [...abrir, ...cerrar];
  if (todas.length > MAX_FECHAS || !todas.every((f) => esFechaValida(f) && f >= hoy)) return { errores: { form: 'Hay fechas no válidas.' } };

  await guardarDisponibilidad(id, abrir, cerrar);
  for (const r of ['/panel/casas', '/casas', `/casas/${casa.slug}`]) revalidatePath(r);
  return { ok: true };
}
