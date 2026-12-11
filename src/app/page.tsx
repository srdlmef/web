import Link from 'next/link';
import { CalendarioMes } from '@/components/CalendarioMes';
import { Pendiente } from '@/components/Pendiente';
import { Chip } from '@/components/Chip';
import { ModalEdicion } from '@/components/ModalEdicion';
import { SelloFecha } from '@/components/SelloFecha';
import { eventosProximos, opcionesFiltroCalendario, proximaOcupacionPorCasa, type EventoPublico } from '@/lib/consultas';
import { fmtLargo, fmtMes, fmtRango, hoyMadrid, mesSiguiente } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

function FilaEvento({ e }: { e: EventoPublico }) {
  return (
    <li className={e.casa ? 'ev' : 'ev ev-sin-casa'}>
      <SelloFecha desde={e.desde} hasta={e.hasta} pendiente={e.pendiente} delegacion={e.delegacion} tipo={e.tipo === 'reserva' ? e.titulo : undefined} />
      <span className="ev-cuerpo">
        <span className="ev-tit">{e.titulo}</span>
        {(e.casa || e.lugar || e.detalle) && (
          <span className="ev-meta">
            {e.casa && <Chip casa={e.casa} />} {e.casa ? <Link href={`/casas/${e.casa.slug}`}>{e.lugar}<Pendiente /></Link> : e.lugar}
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
  const { f, v, m, e: claveEvento, d } = await searchParams;
  const filtro = typeof f === 'string' ? f : '';
  const vista = v === 'lista' ? 'lista' : 'cal';
  const hoy = hoyMadrid();
  const mesHoy = hoy.slice(0, 7);
  const [eventos, opciones, casas] = await Promise.all([
    eventosProximos(hoy, filtro || undefined), opcionesFiltroCalendario(hoy), proximaOcupacionPorCasa(hoy),
  ]);
  const meses = Map.groupBy(eventos, (e) => e.desde.slice(0, 7));
  const ultimo = eventos.reduce((mx, e) => (e.hasta.slice(0, 7) > mx ? e.hasta.slice(0, 7) : mx), mesHoy);
  const mes = typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && m >= mesHoy && m <= ultimo ? m : mesHoy;
  const url = (o: { f?: string; v?: string; m?: string; e?: string; d?: string }) => {
    const q = new URLSearchParams();
    if (o.f) q.set('f', o.f);
    if (o.v) q.set('v', o.v);
    if (o.m && o.m !== mesHoy) q.set('m', o.m);
    if (o.e) q.set('e', o.e);
    if (o.d) q.set('d', o.d);
    return q.size ? `/?${q}` : '/';
  };
  const lista = vista === 'lista' ? 'lista' : undefined;
  const abierto = typeof claveEvento === 'string' ? eventos.find((e) => e.clave === claveEvento) : undefined;
  const cierre = url({ f: filtro, v: lista, m: mes });
  const dia = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined;
  const delDia = dia ? eventos.filter((e) => e.desde <= dia && dia <= e.hasta) : [];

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
      {abierto && (
        <ModalEdicion volver={cierre} titulo={abierto.titulo}>
          <ul className="evs modal-ev"><FilaEvento e={abierto} /></ul>
          <div className="sol-acc"><Link className="btn" href={cierre} replace scroll={false}>Cerrar<Pendiente /></Link></div>
        </ModalEdicion>
      )}
      {dia && delDia.length > 0 && (
        <ModalEdicion volver={cierre} titulo={fmtLargo(dia)}>
          <h2 className="grupo modal-dia">{fmtLargo(dia)}</h2>
          <ul className="evs">{delDia.map((e) => <FilaEvento key={e.clave} e={e} />)}</ul>
          <div className="sol-acc"><Link className="btn" href={cierre} replace scroll={false}>Cerrar<Pendiente /></Link></div>
        </ModalEdicion>
      )}
      <div className="vistas" role="group" aria-label="Vista">
        <Link className="chip" href={url({ f: filtro })} aria-current={vista === 'cal' ? 'true' : undefined}>Calendario<Pendiente /></Link>
        <Link className="chip" href={url({ f: filtro, v: 'lista' })} aria-current={vista === 'lista' ? 'true' : undefined}>Lista<Pendiente /></Link>
      </div>
      <div className={`cal-layout vista-${vista}`}>
        <div className="cal-mes-caja">
          <CalendarioMes mes={mes} eventos={eventos} hoy={hoy} enlace={(clave) => url({ f: filtro, v: lista, m: mes, e: clave })} enlaceDia={(dia) => url({ f: filtro, m: mes, d: dia })}
            anterior={mes > mesHoy ? url({ f: filtro, m: mesSiguiente(mes, -1) }) : null}
            siguiente={mes < ultimo ? url({ f: filtro, m: mesSiguiente(mes, 1) }) : null} />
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
