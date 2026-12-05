import Link from 'next/link';
import { AccionFila } from '@/components/AccionFila';
import { ModalEdicion } from '@/components/ModalEdicion';
import { requireAdmin, leerId } from '@/lib/admin';
import { casasSolicitables, centrosActivos, ocupacionPanel } from '@/lib/consultas';
import { fmtRango } from '@/lib/fechas';
import { borrarOcupacionAccion } from './acciones';
import { FormularioOcupacion } from './FormularioOcupacion';

export const dynamic = 'force-dynamic';

const ORIGEN = { web: 'Solicitud web', panel: 'Panel', actividad: 'Actividad' };

export default async function Ocupacion({ searchParams }: PageProps<'/panel/ocupacion'>) {
  await requireAdmin('/panel/ocupacion');
  const p = await searchParams;
  const [casas, centros] = await Promise.all([casasSolicitables(), centrosActivos()]);
  if (!casas.length) return <p className="vacio">No hay casas que se soliciten por la web. Actívalo en la sección Casas.</p>;

  const pedida = leerId(typeof p.casa === 'string' ? p.casa : '');
  const casa = casas.find((c) => c.id === pedida) ?? casas[0];
  const filas = await ocupacionPanel(casa.id);
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = filas.find((f) => f.id === editarId && f.editable);
  const nuevo = p.nuevo === '1';

  return (
    <>
      <nav className="chips" aria-label="Casa">
        {casas.map((c) => (
          <Link key={c.id} className="chip" href={`/panel/ocupacion?casa=${c.id}`} aria-current={c.id === casa.id ? 'page' : undefined}>{c.nombre}</Link>
        ))}
      </nav>
      <div className="panel-cab">
        <h2 className="grupo">{casa.nombre}: próximas fechas</h2>
        <Link className="btn btn-corto btn-pri" href={`/panel/ocupacion?casa=${casa.id}&nuevo=1`} scroll={false}>Añadir</Link>
      </div>
      {filas.length
        ? (
          <ul className="sols">
            {filas.map((f) => (
              <li key={f.id} className="sol">
                <div className="sol-cab">
                  <strong>{fmtRango(f.desde, f.hasta)}</strong>
                  <span className={`tag ${f.estado === 'pendiente' ? 'tag-pend' : 'tag-ocup'}`}>{f.estado === 'pendiente' ? 'Pendiente' : ORIGEN[f.origen]}</span>
                </div>
                <p className="sol-det">{f.tipoActividad}{f.centro && ` · ${f.centro}`}</p>
                {f.editable
                  ? (
                    <div className="sol-acc">
                      <Link className="btn btn-corto" href={`/panel/ocupacion?casa=${casa.id}&editar=${f.id}`} scroll={false}>Editar</Link>
                      <AccionFila accion={borrarOcupacionAccion} campos={{ id: f.id }} texto="Borrar" peligro confirmar="¿Borrar esta ocupación?" />
                    </div>
                  )
                  : <p className="sol-env">{f.origen === 'web' ? 'Se gestiona desde Solicitudes.' : 'Se gestiona desde su actividad.'}</p>}
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">No hay fechas ocupadas próximamente.</p>}
      {(editar || nuevo) && (
        <ModalEdicion key={editar?.id ?? 'nueva'} volver={`/panel/ocupacion?casa=${casa.id}`} titulo={editar ? 'Editar ocupación' : 'Añadir ocupación'}>
          <FormularioOcupacion casas={casas} casaId={casa.id} centros={centros} editar={editar} />
        </ModalEdicion>
      )}
    </>
  );
}
