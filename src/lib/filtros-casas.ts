import { esFechaValida } from './fechas';

export const PLAZAS_OPCIONES = [10, 20, 30, 40];

export function leerFiltrosCasas(q: Record<string, string | string[] | undefined>) {
  const un = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : '');
  const n = Number(un('plazas'));
  const plazas = PLAZAS_OPCIONES.includes(n) ? n : 0;
  const desde = esFechaValida(un('desde')) ? un('desde') : '';
  const hasta = esFechaValida(un('hasta')) ? un('hasta') : '';
  return { zona: un('zona'), plazas, desde, hasta, rango: !!desde && !!hasta && hasta >= desde };
}
