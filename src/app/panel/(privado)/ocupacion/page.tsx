import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { AccionFila } from '@/components/AccionFila';
import { Ico, EnlaceIcono, ICONO } from '@/components/IconosAccion';
import { ModalEdicion } from '@/components/ModalEdicion';
import { requireAdmin, leerId } from '@/lib/admin';
import { casasSolicitables, centrosActivos, ocupacionPanel } from '@/lib/consultas';
import { fmtRango } from '@/lib/fechas';
import { borrarOcupacionAccion } from './acciones';
import { FormularioOcupacion } from './FormularioOcupacion';

export const dynamic = 'force-dynamic';

const EXITO = { panel: 'Ocupación eliminada', web: 'Solicitud cancelada y ocupación eliminada', actividad: 'Ocupación y actividad eliminadas' };

const AVISO = {
  panel: () => 'Vas a eliminar esta ocupación. Esta acción no se puede deshacer.',
  web: () => 'Esta ocupación viene de una solicitud web. Escribe el motivo: se le notificará a la persona que la solicitó.',
  actividad: (t: string) => `Esta ocupación pertenece a la actividad «${t}». Si continúas, también se eliminará esa actividad.`,
};

export default async function Ocupacion({ searchParams }: PageProps<'/panel/ocupacion'>) {
  await requireAdmin('/panel/ocupacion');
  const p = await searchParams;
  const [casas, centros] = await Promise.all([casasSolicitables(), centrosActivos()]);
  if (!casas.length) return <p className="vacio">No hay casas que se soliciten por la web. Actívalo en la sección Casas.</p>;

  const pedida = leerId(typeof p.casa === 'string' ? p.casa : '');
  const casa = casas.find((c) => c.id === pedida);
  const base = casa ? `/panel/ocupacion?casa=${casa.id}` : '/panel/ocupacion';
  const sep = casa ? '&' : '?';
  const filas = await ocupacionPanel(casa?.id);
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = filas.find((f) => f.id === editarId && f.editable);
  const nuevo = p.nuevo === '1';

  return (
    <>
      <nav className="chips" aria-label="Casa">
        <Link className="chip" href="/panel/ocupacion" aria-current={casa ? undefined : 'page'}>Todas<Pendiente /></Link>
        {casas.map((c) => (
          <Link key={c.id} className="chip" href={`/panel/ocupacion?casa=${c.id}`} aria-current={c.id === casa?.id ? 'page' : undefined}>{c.nombre}<Pendiente /></Link>
        ))}
      </nav>
      <div className="panel-cab">
        <h2 className="grupo">{casa ? `${casa.nombre}: próximas fechas` : 'Todas las casas: próximas fechas'}</h2>
        <Link className="btn btn-corto btn-pri" href={`${base}${sep}nuevo=1`} scroll={false}>Añadir<Pendiente /></Link>
      </div>
      {filas.length
        ? (
          <ul className="sols">
            {filas.map((f) => (
              <li key={f.id} className="sol sol-fila">
                <div className="sol-cuerpo">
                <div className="sol-cab">
                  <strong>{fmtRango(f.desde, f.hasta)}</strong>
                  {!casa && <span className="tag tag-ocup">{f.casa}</span>}
                  {f.estado === 'pendiente' && <span className="tag tag-pend">Pendiente</span>}
                </div>
                <p className="sol-det">{f.tipoActividad}{f.centro && ` · ${f.centro}`}</p>
                </div>
                <div className="sol-iconos">
                  {f.editable && <EnlaceIcono href={`${base}${sep}editar=${f.id}`} etiqueta="Editar" d={ICONO.editar} />}
                  <AccionFila
                    accion={borrarOcupacionAccion} campos={{ id: f.id }} texto={<Ico d={ICONO.borrar} />} etiqueta="Eliminar" icono
                    nombre={`${f.tipoActividad} (${fmtRango(f.desde, f.hasta)})`} pedirMotivo={f.origen === 'web'} exito={EXITO[f.origen]}
                    confirmar={AVISO[f.origen](f.tipoActividad)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">No hay fechas ocupadas próximamente.</p>}
      {(editar || nuevo) && (
        <ModalEdicion key={editar?.id ?? 'nueva'} volver={base} titulo={editar ? 'Editar ocupación' : 'Añadir ocupación'}>
          <FormularioOcupacion casas={casas} casaId={casa?.id} centros={centros} editar={editar} />
        </ModalEdicion>
      )}
    </>
  );
}
