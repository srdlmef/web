import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { AccionFila } from '@/components/AccionFila';
import { Ico, EnlaceIcono, ICONO } from '@/components/IconosAccion';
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
  const nuevo = p.nuevo === '1';
  const casas = await casasParaActividad(editar?.casaId);
  const casaDe = (id: number | null) => casas.find((c) => c.id === id);

  return (
    <>
      <div className="panel-cab">
        <h2 className="grupo">Actividades</h2>
        <Link className="btn btn-corto btn-pri" href="/panel/actividades?nuevo=1" scroll={false}>Nueva actividad<Pendiente /></Link>
      </div>
      {lista.length
        ? (
          <ul className="sols">
            {lista.map((a) => (
              <li key={a.id} className="sol sol-fila">
                <div className="sol-cuerpo">
                <div className="sol-cab">
                  <strong>{a.titulo}</strong>
                  <span className="sol-f">{fmtRango(a.desde, a.hasta)}</span>
                </div>
                <div className="sol-tags">
                  <span className={`tag ${a.visible ? 'tag-ocup' : 'tag-pend'}`}>{a.visible ? 'Visible' : 'Oculta'}</span>
                  {casaDe(a.casaId) && <span className="tag tag-ocup">{casaDe(a.casaId)!.solicitable ? 'Ocupa ' : ''}{casaDe(a.casaId)!.nombre}</span>}
                </div>
                <p className="sol-det">{a.lugar} · {a.para}</p>
                </div>
                <div className="sol-iconos">
                  <EnlaceIcono href={`/panel/actividades?editar=${a.id}`} etiqueta="Editar" d={ICONO.editar} />
                  <AccionFila accion={ocultarActividadAccion} campos={{ id: a.id, visible: String(!a.visible) }} texto={<Ico d={a.visible ? ICONO.ocultar : ICONO.mostrar} />} etiqueta={a.visible ? 'Ocultar' : 'Mostrar'} exito={a.visible ? 'Actividad ocultada' : 'Actividad visible'} icono />
                  <AccionFila accion={borrarActividadAccion} campos={{ id: a.id }} texto={<Ico d={ICONO.borrar} />} etiqueta="Eliminar" icono exito="Actividad eliminada" nombre={a.titulo} confirmar="Vas a eliminar esta actividad y se liberará su casa. Esta acción no se puede deshacer." />
                </div>
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">Todavía no hay actividades.</p>}
      {(editar || nuevo) && (
        <ModalEdicion key={editar?.id ?? 'nueva'} volver="/panel/actividades" titulo={editar ? 'Editar actividad' : 'Nueva actividad'}>
          <FormularioActividad casas={casas} editar={editar} />
        </ModalEdicion>
      )}
    </>
  );
}
