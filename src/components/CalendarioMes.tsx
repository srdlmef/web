import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { FilaEvento } from '@/components/FilaEvento';
import { Popup } from '@/components/Popup';
import type { CSSProperties } from 'react';
import type { EventoPublico } from '@/lib/consultas';
import { fmtLargo, fmtMes, semanasDelMes } from '@/lib/fechas';

type Props = { mes: string; eventos: EventoPublico[]; hoy: string; anterior: string | null; siguiente: string | null };

const MAX = 3;

function Pildora({ e }: { e: EventoPublico }) {
  const clase = ['pil', e.pendiente && 'pil-pend', !e.casa && 'pil-sin'].filter(Boolean).join(' ');
  const texto = `${e.titulo}${e.lugar ? ` · ${e.lugar}` : ''}${e.pendiente ? ' (pendiente)' : ''}`;
  return (
    <li className={clase} style={e.casa ? ({ '--c': e.casa.color } as CSSProperties) : undefined} title={texto}>
      <Popup titulo={e.titulo} boton={e.titulo}><ul className="evs modal-ev"><FilaEvento e={e} /></ul></Popup>
    </li>
  );
}

export function CalendarioMes({ mes, eventos, hoy, anterior, siguiente }: Props) {
  const semanas = semanasDelMes(mes);
  return (
    <div className="cal-mes">
      <div className="cal-mes-nav" id="cal-mes">
        {anterior ? <Link className="chip" href={anterior} aria-label="Mes anterior">←<Pendiente /></Link> : <span />}
        <h2 className="mes-tit">{fmtMes(mes)}</h2>
        {siguiente ? <Link className="chip" href={siguiente} aria-label="Mes siguiente">→<Pendiente /></Link> : <span />}
      </div>
      <div className="cal-mes-sem" aria-hidden="true">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="cal-mes-dias" style={{ '--semanas': semanas.length } as CSSProperties}>
        {semanas.flat().map((s, i) => {
          if (!s) return <div key={`v${i}`} className="cd cd-vacio" />;
          const lista = eventos.filter((e) => e.desde <= s && s <= e.hasta);
          return (
            <div key={s} className={`cd${s < hoy ? ' cd-pasado' : ''}${s === hoy ? ' cd-hoy' : ''}`}>
              <span className="cd-num" aria-label={fmtLargo(s)}>{Number(s.slice(8))}</span>
              {lista.length > 0 && (
                <Popup className="cd-ir" etiqueta={`Ver actividades del ${fmtLargo(s)}`} titulo={fmtLargo(s)}>
                  <h2 className="grupo modal-dia">{fmtLargo(s)}</h2>
                  <ul className="evs">{lista.map((e) => <FilaEvento key={e.clave} e={e} />)}</ul>
                </Popup>
              )}
              <ul>
                {lista.slice(0, MAX).map((e) => <Pildora key={e.clave} e={e} />)}
              </ul>
              {lista.length > MAX && (
                <details>
                  <summary>+{lista.length - MAX} más</summary>
                  <ul>{lista.slice(MAX).map((e) => <Pildora key={e.clave} e={e} />)}</ul>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
