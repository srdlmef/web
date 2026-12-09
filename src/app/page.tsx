import Link from 'next/link';
import { Chip } from '@/components/Chip';
import { SelloFecha } from '@/components/SelloFecha';
import { eventosProximos, opcionesFiltroCalendario, proximaOcupacionPorCasa, type EventoPublico } from '@/lib/consultas';
import { fmtLargo, fmtMes, fmtRango, hoyMadrid } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

function FilaEvento({ e }: { e: EventoPublico }) {
  return (
    <li className={e.casa ? 'ev' : 'ev ev-sin-casa'}>
      <SelloFecha desde={e.desde} hasta={e.hasta} pendiente={e.pendiente} delegacion={e.delegacion} />
      <span className="ev-cuerpo">
        <span className="ev-tit">{e.titulo}</span>
        {(e.casa || e.lugar || e.detalle) && (
          <span className="ev-meta">
            {e.casa && <Chip casa={e.casa} />} {e.casa ? <Link href={`/casas/${e.casa.slug}`}>{e.lugar}</Link> : e.lugar}
            {e.detalle && ` · ${e.detalle}`}
          </span>
        )}
        {e.descripcion && <span className="ev-meta">{e.descripcion}</span>}
        {e.enlace && <span className="ev-meta"><a href={e.enlace} target="_blank" rel="noopener">Más información</a></span>}
      </span>
      {e.pendiente ? <span className="tag tag-pend">Pendiente</span> : e.delegacion && <span className="tag tag-dlg">Delegación</span>}
      <span className="sr-only">{fmtLargo(e.desde)}{e.desde !== e.hasta && ` a ${fmtLargo(e.hasta)}`}</span>
    </li>
  );
}

export default async function Calendario({ searchParams }: PageProps<'/'>) {
  const { f } = await searchParams;
  const filtro = typeof f === 'string' ? f : '';
  const hoy = hoyMadrid();
  const [eventos, opciones, casas] = await Promise.all([
    eventosProximos(hoy, filtro || undefined), opcionesFiltroCalendario(hoy), proximaOcupacionPorCasa(hoy),
  ]);
  const meses = Map.groupBy(eventos, (e) => e.desde.slice(0, 7));

  return (
    <>
      <div className="cab">
        <h1>Calendario de actividades</h1>
        <p className="sub">Próximas actividades en las casas y las que organiza la delegación.</p>
      </div>
      <div className="chips" role="group" aria-label="Filtrar">
        {opciones.map((o) => (
          <Link key={o.valor} className="chip" href={o.valor ? `/?f=${encodeURIComponent(o.valor)}` : '/'}
            aria-current={o.valor === filtro ? 'true' : undefined}>{o.texto}</Link>
        ))}
      </div>
      <div className="cal-layout">
        <div className="cal-lista">
          {meses.size ? [...meses].map(([mes, lista]) => (
            <section key={mes} className="mes">
              <h2 className="mes-tit">{fmtMes(mes)}</h2>
              <ul className="evs">{lista.map((e) => <FilaEvento key={e.clave} e={e} />)}</ul>
            </section>
          )) : <p className="vacio">No hay actividades próximas con este filtro.</p>}
        </div>
        <aside className="cal-aside" aria-labelledby="aside-tit">
          <h2 id="aside-tit" className="grupo">Casas dlmEf</h2>
          <p className="nota">Mira su ocupación y solicítalas.</p>
          <ul className="casas">
            {casas.map((c) => (
              <li key={c.slug} className="casa">
                <Link className="casa-link" href={`/casas/${c.slug}`}>
                  <span className="casa-cab"><Chip casa={c} /><span className="casa-nom">{c.nombre}</span></span>
                  <span className="casa-meta">{[c.lugar, c.zona].filter(Boolean).join(', ')}{c.plazas ? ` · ${c.plazas} plazas` : ''}</span>
                  <span className="casa-estado">
                    {c.proxima ? `Próxima ocupación: ${fmtRango(c.proxima.desde, c.proxima.hasta)}` : 'Sin ocupaciones próximas'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
