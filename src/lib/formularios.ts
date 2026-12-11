import { esFechaValida, fmtRango } from '@/lib/fechas';
import type { ChoqueInfo } from '@/lib/reservas';

export type EstadoForm = { errores?: Record<string, string>; valores?: Record<string, string>; ok?: boolean; aviso?: string };

export const valoresDe = (fd: FormData) =>
  Object.fromEntries([...fd].filter(([k, v]) => typeof v === 'string' && !k.startsWith('$ACTION')).map(([k, v]) => [k, (v as string).slice(0, 2000)]));

export const texto = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').trim().slice(0, max);

export function leerFechas(fd: FormData, errores: Record<string, string>) {
  const desde = texto(fd, 'desde', 10);
  const hasta = texto(fd, 'hasta', 10);
  if (!esFechaValida(desde)) errores.desde = 'Elige una fecha de inicio válida.';
  if (!esFechaValida(hasta)) errores.hasta = 'Elige una fecha de fin válida.';
  else if (!errores.desde && hasta < desde) errores.hasta = 'La fecha de fin no puede ser anterior a la de inicio.';
  return { desde, hasta };
}

export const mensajeChoque = (c?: ChoqueInfo) =>
  c ? `Choca con ${c.texto}, ${fmtRango(c.desde, c.hasta)} (${c.estado}).` : 'Esas fechas chocan con otra ocupación.';

export function esUnica(e: unknown): boolean {
  const c = (e as { code?: string; cause?: { code?: string } } | null);
  return c?.code === '23505' || c?.cause?.code === '23505';
}

export function esReferenciada(e: unknown): boolean {
  const c = (e as { code?: string; cause?: { code?: string } } | null);
  return c?.code === '23503' || c?.cause?.code === '23503';
}

export function enlaceValido(s: string) {
  try {
    return ['http:', 'https:'].includes(new URL(s).protocol);
  } catch {
    return false;
  }
}
