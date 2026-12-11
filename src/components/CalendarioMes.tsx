import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import type { CSSProperties } from 'react';
import type { EventoPublico } from '@/lib/consultas';
import { fmtLargo, fmtMes, semanasDelMes } from '@/lib/fechas';

type Props = { mes: string; eventos: EventoPublico[]; hoy: string; anterior: string | null; siguiente: string | null; enlace: (clave: string) => string; enlaceDia: (dia: string) => string };

const MAX = 3;

function Pildora({ e, href }: { e: EventoPublico; href: string }) {
  const clase = ['pil', e.pendiente && 'pil-pend', !e.casa && 'pil-sin'].filter(Boolean).join(' ');
  const texto = `${e.titulo}${e.lugar ? ` · ${e.lugar}` : ''}${e.pendiente ? ' (pendiente)' : ''}`;
  return <li className={clase} style={e.casa ? ({ '--c': e.casa.color } as CSSProperties) : undefined} title={texto}><Link href={href} scroll={false}><Pendiente />{e.titulo}</Link></li>;
}

export function CalendarioMes({ mes, eventos, hoy, anterior, siguiente, enlace, enlaceDia }: Props) {
  const semanas = semanasDelMes(mes);
  return (
    <div className="cal-mes">
      <div className="cal-mes-nav">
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
              {lista.length > 0 && <Link className="cd-ir" href={enlaceDia(s)} scroll={false} aria-label={`Ver actividades del ${fmtLargo(s)}`} />}
              <ul>
                {lista.slice(0, MAX).map((e) => <Pildora key={e.clave} e={e} href={enlace(e.clave)} />)}
              </ul>
              {lista.length > MAX && (
                <details>
                  <summary>+{lista.length - MAX} más</summary>
                  <ul>{lista.slice(MAX).map((e) => <Pildora key={e.clave} e={e} href={enlace(e.clave)} />)}</ul>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
