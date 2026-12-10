import Link from 'next/link';
import type { ReactNode } from 'react';
import { fmtLargo, fmtMes, semanasDelMes } from '@/lib/fechas';

export type EstadoDia = 'ocupado' | 'pendiente';

type Props = {
  mes: string;
  dias: Record<string, EstadoDia>;
  hoy: string;
  seleccion?: { a: string; b?: string };
  onDia?: (dia: string) => void;
  enlace?: (dia: string) => string;
  nav?: ReactNode;
};

export function MesGrid({ mes, dias, hoy, seleccion, onDia, enlace, nav }: Props) {
  const celdas = semanasDelMes(mes).flat();
  return (
    <div className="mes-grid" role="group" aria-label={fmtMes(mes)}>
      {nav}
      <div className="semana" aria-hidden="true">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="dias">
        {celdas.map((s, i) => {
          if (!s) return <span key={`v${i}`} className="d d-vacio" />;
          const e = dias[s];
          const pasado = s < hoy;
          const est = e === 'pendiente' ? 'pend' : e === 'ocupado' ? 'ocup' : pasado ? 'pasado' : 'libre';
          const texto = e === 'pendiente' ? 'pendiente de confirmar' : e === 'ocupado' ? 'ocupado' : pasado ? 'pasado' : 'libre';
          const etiqueta = `${fmtLargo(s)}: ${texto}`;
          const num = Number(s.slice(8));
          if (!onDia && enlace && est === 'libre') return <Link key={s} href={enlace(s)} className="d d-libre" aria-label={`${etiqueta}. Solicitar este día`}><span>{num}</span></Link>;
          if (!onDia) return <span key={s} className={`d d-${est}`} title={etiqueta} aria-label={etiqueta}><span>{num}</span></span>;
          const enSel = !!seleccion && (s === seleccion.a || (!!seleccion.b && s >= seleccion.a && s <= seleccion.b));
          const ext = !!seleccion && (s === seleccion.a || s === seleccion.b);
          return (
            <button key={s} type="button" className={`d d-${est}${enSel ? ' en-sel' : ''}${ext ? ' sel-ext' : ''}`}
              disabled={!!e || pasado} aria-pressed={enSel} aria-label={etiqueta} onClick={() => onDia?.(s)}>
              <span>{num}</span>
            </button>
          );
        })}
      </div>
      <div className="leyenda" aria-hidden="true">
        <span><i className="lg lg-ocup" />Ocupado</span><span><i className="lg lg-pend" />Pendiente</span><span><i className="lg lg-libre" />Libre</span>
      </div>
    </div>
  );
}
