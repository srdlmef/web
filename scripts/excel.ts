import { CASAS } from './datos/casas';

export type FilaExcel = {
  inicio: string; fin: string; actividad: string; tipo: string; lugar: string; asociacion: string; estado: string; observaciones: string;
};

export type Clasificacion =
  | { accion: 'saltar'; motivo: string }
  | { accion: 'reserva'; casa: string; tipoActividad: string; centro: { nombre: string } | { otro: string } }
  | { accion: 'actividad'; titulo: string; casa: string; aRevisar: boolean };

export const CENTROS_OFICIALES = [
  'Zurbarán', 'Torrelaguna', 'Recoletos', 'Traina', 'Somosierra', 'Abedul', 'Roca', 'Naira', 'Gara', 'Peñalén', 'Anchara', 'Zinglar',
];

const ALIAS_CENTRO: Record<string, string> = { zbn: 'Zurbarán', tlg: 'Torrelaguna' };

const TIPOS: Record<string, string> = {
  'curso de retiro': 'Curso de retiro sr',
  sg: 'Curso de retiro sg',
  convivencia: 'Convivencia',
  'jornadas de reflexion': 'Jornadas de reflexión',
};

const DELEGACION = ['dl', 'dlmef'];

const plano = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

export function serialAIso(v: number | Date): string {
  const d = v instanceof Date ? v : new Date((Math.floor(v) - 25569) * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function normalizarCentro(asociacion: string): { nombre: string } | { otro: string } {
  const a = asociacion.trim();
  const nombre = ALIAS_CENTRO[plano(a)] ?? CENTROS_OFICIALES.find((c) => plano(c) === plano(a));
  return nombre ? { nombre } : { otro: a };
}

export function normalizarTipo(tipo: string): string {
  const t = TIPOS[plano(tipo)];
  if (!t) throw new Error(`Tipo desconocido: «${tipo}».`);
  return t;
}

export const claveFila = (f: FilaExcel) => `xlsx:${f.inicio}:${f.fin}:${f.lugar}:${f.asociacion}`;

export function clasificar(f: FilaExcel): Clasificacion {
  if (!f.actividad.trim()) return { accion: 'saltar', motivo: 'hueco' };
  const estado = f.estado.trim();
  if (estado === 'Anulado') return { accion: 'saltar', motivo: 'anulado' };
  if (estado !== 'Confirmado' && estado !== 'Pendiente de confirmar') throw new Error(`Estado desconocido «${f.estado}» en la fila ${JSON.stringify(f)}`);
  const casa = CASAS.find((c) => plano(c.nombre) === plano(f.lugar))?.slug;
  if (!casa) throw new Error(`Casa desconocida «${f.lugar}» en la fila ${JSON.stringify(f)}`);
  if (DELEGACION.includes(plano(f.asociacion))) {
    return { accion: 'actividad', titulo: f.actividad.trim(), casa, aRevisar: estado === 'Pendiente de confirmar' };
  }
  if (estado !== 'Confirmado') throw new Error(`Reserva sin confirmar en la fila ${JSON.stringify(f)}`);
  return { accion: 'reserva', casa, tipoActividad: normalizarTipo(f.tipo), centro: normalizarCentro(f.asociacion) };
}
