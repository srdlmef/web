import { fmtRango, TIPOS } from '@/lib/fechas';

type Props = { desde: string; hasta: string; pendiente?: boolean; delegacion?: boolean; tipo?: string };

export function SelloFecha({ desde, hasta, pendiente, delegacion, tipo }: Props) {
  const [d1, m1] = fmtRango(desde, desde).split(' ');
  const [d2, m2] = fmtRango(hasta, hasta).split(' ');
  const t = tipo ? TIPOS.indexOf(tipo as (typeof TIPOS)[number]) : -1;
  const clase = ['sello-fecha', t > 0 && `t${t}`, pendiente && 'is-pend', delegacion && 'is-dlg'].filter(Boolean).join(' ');
  return (
    <span className={clase} aria-hidden="true">
      <b>{desde === hasta ? d1 : `${d1}–${d2}`}</b>
      <i>{m1 === m2 ? m1 : `${m1}–${m2}`}</i>
    </span>
  );
}
