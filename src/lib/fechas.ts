export type Rango = { desde: string; hasta: string };

export const TIPOS = ['Curso de retiro sr', 'Curso de retiro sg', 'Convivencia', 'Jornadas de reflexión'] as const;

const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MES3 = MES.map((m) => m.slice(0, 3));
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const D = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
const dd = (s: string) => D(s).getUTCDate();
const mm = (s: string) => D(s).getUTCMonth();

export const hoyMadrid = (ahora: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(ahora);

export const sumarDias = (f: string, n: number) => {
  const d = D(f);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};

export const esFechaValida = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && sumarDias(s, 0) === s;

export const diasEntre = (desde: string, hasta: string) => {
  const out: string[] = [];
  for (let s = desde; s <= hasta; s = sumarDias(s, 1)) out.push(s);
  return out;
};

export const solapan = (a: Rango, b: Rango) => a.desde <= b.hasta && b.desde <= a.hasta;

export const rangoLibre = (desde: string, hasta: string, bloqueados: Set<string>) =>
  diasEntre(desde, hasta).every((d) => !bloqueados.has(d));

export const rangoAbierto = (desde: string, hasta: string, abiertos: Set<string>) =>
  diasEntre(desde, hasta).every((d) => abiertos.has(d));

export type FiltroDias = 'todos' | 'finde' | 'entre';

const DIAS_FILTRO: Record<FiltroDias, number[]> = { todos: [0, 1, 2, 3, 4, 5, 6], finde: [5, 6, 0], entre: [1, 2, 3, 4] };

export const diasDelRango = (desde: string, hasta: string, filtro: FiltroDias) =>
  diasEntre(desde, hasta).filter((d) => DIAS_FILTRO[filtro].includes(D(d).getUTCDay()));

export const fmtRango = (desde: string, hasta: string) => {
  if (desde === hasta) return `${dd(desde)} ${MES3[mm(desde)]}`;
  if (mm(desde) === mm(hasta)) return `${dd(desde)}–${dd(hasta)} ${MES3[mm(desde)]}`;
  return `${dd(desde)} ${MES3[mm(desde)]} – ${dd(hasta)} ${MES3[mm(hasta)]}`;
};

export const fmtLargo = (f: string) => `${DIA[D(f).getUTCDay()]} ${dd(f)} de ${MES[mm(f)]}`;

export const fmtMes = (yyyymm: string) => {
  const [y, m] = yyyymm.split('-').map(Number);
  return `${MES[m - 1]} ${y}`;
};

export const mesSiguiente = (yyyymm: string, n: number) => {
  const [y, m] = yyyymm.split('-').map(Number);
  return iso(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
};

export const semanasDelMes = (yyyymm: string) => {
  const primero = `${yyyymm}-01`;
  const total = diasEntre(primero, sumarDias(`${mesSiguiente(yyyymm, 1)}-01`, -1));
  const huecos = (D(primero).getUTCDay() + 6) % 7;
  const celdas: (string | null)[] = [...Array(huecos).fill(null), ...total];
  while (celdas.length % 7) celdas.push(null);
  const semanas: (string | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
};
