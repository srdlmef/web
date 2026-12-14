import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Chip } from '@/components/Chip';
import { Pendiente } from '@/components/Pendiente';
import { MesGrid, type EstadoDia } from '@/components/MesGrid';
import { casaPorSlug, ocupacionCasa } from '@/lib/consultas';
import { diasAbiertos } from '@/lib/disponibilidad';
import { diasEntre, fmtMes, fmtRango, hoyMadrid, mesSiguiente } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

export async function generateMetadata({ params }: PageProps<'/casas/[slug]'>): Promise<Metadata> {
  const c = await casaPorSlug((await params).slug);
  return { title: c?.nombre };
}

export default async function Casa({ params, searchParams }: PageProps<'/casas/[slug]'>) {
  const [{ slug }, q] = await Promise.all([params, searchParams]);
  const c = await casaPorSlug(slug);
  if (!c) notFound();

  const hoy = hoyMadrid();
  const actual = hoy.slice(0, 7);
  const pedido = typeof q.mes === 'string' && MES.test(q.mes) ? q.mes : actual;
  const mes = pedido < actual ? actual : pedido;
  const [ocupaciones, abiertos] = c.solicitable ? await Promise.all([ocupacionCasa(c.id, hoy, '9999-12-31'), diasAbiertos(c.id, hoy)]) : [[], []];
  const dias: Record<string, EstadoDia> = {};
  for (const o of ocupaciones) {
    for (const d of diasEntre(o.desde, o.hasta)) if (d.startsWith(mes) && dias[d] !== 'ocupado') dias[d] = o.pendiente ? 'pendiente' : 'ocupado';
  }

  const nav = (
    <div className="mes-nav" id="cal-mes">
      {mes > actual
        ? <Link className="btn-ico" href={`/casas/${c.slug}?mes=${mesSiguiente(mes, -1)}#cal-mes`} aria-label="Mes anterior">‹<Pendiente /></Link>
        : <span className="btn-ico" aria-hidden="true" style={{ opacity: 0.3 }}>‹</span>}
      <strong>{fmtMes(mes)}</strong>
      <Link className="btn-ico" href={`/casas/${c.slug}?mes=${mesSiguiente(mes, 1)}#cal-mes`} aria-label="Mes siguiente">›<Pendiente /></Link>
    </div>
  );

  return (
    <>
      <Link className="volver" href="/casas">‹ Casas<Pendiente /></Link>
      <div className="cab casa-ficha-cab">
        <Chip casa={c} />
        <div>
          <h1>{c.nombre}</h1>
          <p className="sub">{[c.lugar, c.zona].filter(Boolean).join(', ')}{c.plazas ? ` · ${c.plazas} plazas` : ''}</p>
        </div>
      </div>
      {c.descripcion && <p className="casa-texto">{c.descripcion}</p>}
      {c.contacto && <p className="casa-texto">Contacto: {c.contacto}</p>}
      {c.fotos.length > 0 && (
        <div className="fotos">
          {c.fotos.map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f} src={f} alt={`Foto de ${c.nombre}`} loading="lazy" />
          ))}
        </div>
      )}
      <div className="accion">
        {c.solicitable
          ? <Link className="btn btn-pri" href={`/casas/${c.slug}/solicitar`}>Solicitar fechas<Pendiente /></Link>
          : c.urlExterna
            ? <a className="btn btn-pri" href={c.urlExterna} target="_blank" rel="noopener">Reservar en su web</a>
            : <span className="btn btn-off" aria-disabled="true">Enlace pendiente</span>}
      </div>
      {c.solicitable && (
        <>
          <section className="bloque"><h2>Ocupación</h2><p className="nota">Toca un día libre para solicitarlo.</p><MesGrid mes={mes} dias={dias} abiertos={new Set(abiertos)} hoy={hoy} nav={nav} enlace={(d) => `/casas/${c.slug}/solicitar?desde=${d}`} /></section>
          <section className="bloque">
            <h2>Fechas ocupadas</h2>
            {ocupaciones.length ? (
              <ul className="occ">
                {ocupaciones.map((o) => (
                  <li key={`${o.desde}${o.hasta}${o.texto}${o.centro}`}>
                    <span className="occ-f">{fmtRango(o.desde, o.hasta)}</span>
                    <span className="occ-t">{o.texto}<small>{o.centro}</small></span>
                    {o.pendiente ? <span className="tag tag-pend">Pendiente</span> : <span className="tag tag-ocup">Ocupado</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="vacio">Sin ocupaciones próximas.</p>}
          </section>
        </>
      )}
    </>
  );
}
