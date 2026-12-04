import Link from 'next/link';
import { Chip } from '@/components/Chip';
import { buscarCasas, zonas, type CasaPublica } from '@/lib/consultas';
import { fmtRango, hoyMadrid } from '@/lib/fechas';

export const dynamic = 'force-dynamic';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function Tarjeta({ c }: { c: CasaPublica }) {
  return (
    <li className={`casa${c.solicitable ? '' : ' casa-ext'}`}>
      <Link className="casa-link" href={`/casas/${c.slug}`}>
        <span className="casa-cab"><Chip casa={c} /><span className="casa-nom">{c.nombre}</span></span>
        <span className="casa-meta">{c.lugar}, {c.zona}{c.plazas ? ` · ${c.plazas} plazas` : ''}</span>
        <span className="casa-estado">{c.solicitable ? 'Se solicita en esta web' : 'Se reserva en su web'}</span>
      </Link>
    </li>
  );
}

export default async function Casas({ searchParams }: PageProps<'/casas'>) {
  const q = await searchParams;
  const un = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : '');
  const zona = un('zona');
  const plazas = Number(un('plazas')) || 0;
  const hoy = hoyMadrid();
  const desde = FECHA.test(un('desde')) ? un('desde') : '';
  const hasta = FECHA.test(un('hasta')) ? un('hasta') : '';
  const rango = !!desde && !!hasta && hasta >= desde;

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
            {todasZonas.map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label className="campo"><span>Plazas</span>
          <select name="plazas" defaultValue={String(plazas)}>
            <option value="0">Cualquiera</option><option value="25">25 o más</option><option value="40">40 o más</option>
          </select>
        </label>
        <label className="campo"><span>Libre desde</span><input type="date" name="desde" min={hoy} defaultValue={desde} /></label>
        <label className="campo"><span>hasta</span><input type="date" name="hasta" min={desde || hoy} defaultValue={hasta} /></label>
        <button className="btn btn-pri" type="submit">Buscar</button>
      </form>
      {rango && (
        <p className="resumen">
          {lista.solicitables.length === 1 ? '1 casa libre' : `${lista.solicitables.length} casas libres`} del {fmtRango(desde, desde)} al {fmtRango(hasta, hasta)}.{' '}
          <Link href={`/casas?zona=${encodeURIComponent(zona)}&plazas=${plazas}`}>Quitar fechas</Link>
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
