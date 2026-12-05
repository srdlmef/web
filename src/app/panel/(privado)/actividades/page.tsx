import Link from 'next/link';
import { AccionFila } from '@/components/AccionFila';
import { ModalEdicion } from '@/components/ModalEdicion';
import { leerId, requireAdmin } from '@/lib/admin';
import { actividadesPanel, casasParaActividad } from '@/lib/consultas';
import { fmtRango } from '@/lib/fechas';
import { borrarActividadAccion, ocultarActividadAccion } from './acciones';
import { FormularioActividad } from './FormularioActividad';

export const dynamic = 'force-dynamic';

export default async function Actividades({ searchParams }: PageProps<'/panel/actividades'>) {
  await requireAdmin('/panel/actividades');
  const p = await searchParams;
  const lista = await actividadesPanel();
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = lista.find((a) => a.id === editarId);
  const casas = await casasParaActividad(editar?.casaId);
  const casaDe = (id: number | null) => casas.find((c) => c.id === id);

  return (
    <>
      <h2 className="grupo">Actividades</h2>
      {lista.length
        ? (
          <ul className="sols">
            {lista.map((a) => (
              <li key={a.id} className="sol">
                <div className="sol-cab">
                  <strong>{a.titulo}</strong>
                  <span className="sol-f">{fmtRango(a.desde, a.hasta)}</span>
                </div>
                <div className="sol-tags">
                  <span className={`tag ${a.visible ? 'tag-ocup' : 'tag-pend'}`}>{a.visible ? 'Visible' : 'Oculta'}</span>
                  {casaDe(a.casaId) && <span className="tag tag-ocup">{casaDe(a.casaId)!.solicitable ? 'Ocupa ' : ''}{casaDe(a.casaId)!.nombre}</span>}
                </div>
                <p className="sol-det">{a.lugar} · {a.para}</p>
                <div className="sol-acc">
                  <Link className="btn btn-corto" href={`/panel/actividades?editar=${a.id}`} scroll={false}>Editar</Link>
                  <AccionFila accion={ocultarActividadAccion} campos={{ id: a.id, visible: String(!a.visible) }} texto={a.visible ? 'Ocultar' : 'Mostrar'} />
                  <AccionFila accion={borrarActividadAccion} campos={{ id: a.id }} texto="Borrar" peligro confirmar="¿Borrar esta actividad? También se libera su casa." />
                </div>
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">Todavía no hay actividades.</p>}
      <FormularioActividad key="nueva" casas={editar ? await casasParaActividad() : casas} />
      {editar && (
        <ModalEdicion key={editar.id} volver="/panel/actividades" titulo="Editar actividad">
          <FormularioActividad casas={casas} editar={editar} />
        </ModalEdicion>
      )}
    </>
  );
}
