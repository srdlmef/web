import Link from 'next/link';
import { CalendarioMes } from '@/components/CalendarioMes';
import { Pendiente } from '@/components/Pendiente';
import { Chip } from '@/components/Chip';
import { FilaEvento } from '@/components/FilaEvento';
import { eventosProximos, opcionesFiltroCalendario, proximaOcupacionPorCasa } from '@/lib/consultas';
import { fmtMes, fmtRango, hoyMadrid, mesSiguiente } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

export default async function Calendario({ searchParams }: PageProps<'/'>) {
  const { f, v, m } = await searchParams;
  const filtro = typeof f === 'string' ? f : '';
  const vista = v === 'lista' ? 'lista' : 'cal';
  const hoy = hoyMadrid();
  const mesHoy = hoy.slice(0, 7);
  const [eventos, opciones, casas] = await Promise.all([
    eventosProximos(hoy, filtro), opcionesFiltroCalendario(hoy), proximaOcupacionPorCasa(hoy),
  ]);
  const meses = Map.groupBy(eventos, (e) => e.desde.slice(0, 7));
  const ultimo = eventos.reduce((mx, e) => (e.hasta.slice(0, 7) > mx ? e.hasta.slice(0, 7) : mx), mesHoy);
  const mes = typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m >= mesHoy && m <= ultimo ? m : mesHoy;
  const url = (o: { f?: string; v?: string; m?: string }) => {
    const q = new URLSearchParams();
    if (o.f) q.set('f', o.f);
    if (o.v) q.set('v', o.v);
    if (o.m && o.m !== mesHoy) q.set('m', o.m);
    return q.size ? `/?${q}` : '/';
  };
  const lista = vista === 'lista' ? 'lista' : undefined;

  return (
    <>
      <div className="cab">
        <h1>Calendario de actividades</h1>
        <p className="sub">Próximas actividades en las casas y las que organiza la delegación.</p>
      </div>
      <div className="chips" role="group" aria-label="Filtrar">
        {opciones.map((o) => (
          <Link key={o.valor} className="chip" href={url({ f: o.valor, v: lista })} aria-current={o.valor === filtro ? 'true' : undefined}>{o.texto}<Pendiente /></Link>
        ))}
      </div>
      <div className="vistas" role="group" aria-label="Vista">
        <Link className="chip" href={url({ f: filtro })} aria-current={vista === 'cal' ? 'true' : undefined}>Calendario<Pendiente /></Link>
        <Link className="chip" href={url({ f: filtro, v: 'lista' })} aria-current={vista === 'lista' ? 'true' : undefined}>Lista<Pendiente /></Link>
      </div>
      <div className={`cal-layout vista-${vista}`}>
        <div className="cal-mes-caja">
          <CalendarioMes mes={mes} eventos={eventos} hoy={hoy}
            anterior={mes > mesHoy ? `${url({ f: filtro, m: mesSiguiente(mes, -1) })}#cal-mes` : null}
            siguiente={mes < ultimo ? `${url({ f: filtro, m: mesSiguiente(mes, 1) })}#cal-mes` : null} />
        </div>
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
                  <span className="casa-cab"><Chip casa={c} /><span className="casa-nom">{c.nombre}</span><Pendiente /></span>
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
