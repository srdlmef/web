import type { Metadata } from 'next';
import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { Chip } from '@/components/Chip';
import { buscarCasas, zonas, type CasaPublica } from '@/lib/consultas';
import { leerFiltrosCasas, PLAZAS_OPCIONES } from '@/lib/filtros-casas';
import { fmtRango, hoyMadrid } from '@/lib/fechas';

export const metadata: Metadata = { title: 'Casas' };
export const dynamic = 'force-dynamic';

function Tarjeta({ c }: { c: CasaPublica }) {
  return (
    <li className={`casa${c.solicitable ? '' : ' casa-ext'}`}>
      <Link className="casa-link" href={`/casas/${c.slug}`}>
        <span className="casa-cab"><Chip casa={c} /><span className="casa-nom">{c.nombre}</span><Pendiente /></span>
        <span className="casa-meta">{[c.lugar, c.zona].filter(Boolean).join(', ')}{c.plazas ? ` · ${c.plazas} plazas` : ''}</span>
      </Link>
    </li>
  );
}

export default async function Casas({ searchParams }: PageProps<'/casas'>) {
  const q = await searchParams;
  const { zona, plazas, desde, hasta, rango } = leerFiltrosCasas(q);
  const hoy = hoyMadrid();

  const [lista, todasZonas] = await Promise.all([
    buscarCasas({ zona: zona || undefined, plazas: plazas || undefined, desde: rango ? desde : undefined, hasta: rango ? hasta : undefined }),
    zonas(),
  ]);

  return (
    <>
      <div className="cab">
        <h1>Casas</h1>
        <p className="sub">Las casas dlmEf se solicitan desde aquí. El resto, en su propia web.</p>
      </div>
      <form className="filtros" action="/casas" aria-label="Buscar casa">
        <label className="campo"><span>Zona</span>
          <select name="zona" defaultValue={zona}>
            <option value="">Todas</option>
            {todasZonas.filter(Boolean).map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label className="campo"><span>Plazas</span>
          <select name="plazas" defaultValue={String(plazas)}>
            <option value="0">Cualquiera</option>
            {PLAZAS_OPCIONES.map((n) => <option key={n} value={n}>{n} o más</option>)}
          </select>
        </label>
        <label className="campo"><span>Libre desde</span><input type="date" name="desde" min={hoy} defaultValue={desde} /></label>
        <label className="campo"><span>hasta</span><input type="date" name="hasta" min={desde || hoy} defaultValue={hasta} /></label>
        <button className="btn btn-pri" type="submit">Buscar</button>
      </form>
      {rango && (
        <p className="resumen">
          {lista.solicitables.length === 1 ? '1 casa libre' : `${lista.solicitables.length} casas libres`} del {fmtRango(desde, desde)} al {fmtRango(hasta, hasta)}.{' '}
          <Link href={`/casas?zona=${encodeURIComponent(zona)}&plazas=${plazas}`}>Quitar fechas<Pendiente /></Link>
        </p>
      )}
      <h2 className="grupo">Se solicitan por esta web</h2>
      {lista.solicitables.length
        ? <ul className="casas">{lista.solicitables.map((c) => <Tarjeta key={c.slug} c={c} />)}</ul>
        : <p className="vacio">Ninguna casa dlmEf cumple estos filtros. Prueba con otras fechas o quita la zona.</p>}
      <h2 className="grupo">Otras casas</h2>
      {lista.otras.length
        ? <ul className="casas">{lista.otras.map((c) => <Tarjeta key={c.slug} c={c} />)}</ul>
        : <p className="vacio">No hay otras casas con estos filtros.</p>}
      {rango && <p className="nota">De las otras casas no conocemos la ocupación: consulta su web.</p>}
    </>
  );
}
