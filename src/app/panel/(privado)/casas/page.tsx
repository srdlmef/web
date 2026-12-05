import Link from 'next/link';
import { asc } from 'drizzle-orm';
import { AccionFila } from '@/components/AccionFila';
import { ModalEdicion } from '@/components/ModalEdicion';
import { db } from '@/db';
import { casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { ocultarCasaAccion, quitarFotoCasaAccion } from './acciones';
import { FormularioCasa } from './FormularioCasa';
import { FormularioFoto } from './FormularioFoto';

export const dynamic = 'force-dynamic';

export default async function PanelCasas({ searchParams }: PageProps<'/panel/casas'>) {
  await requireAdmin('/panel/casas');
  const p = await searchParams;
  const lista = await db.select().from(casas).orderBy(asc(casas.orden), asc(casas.nombre));
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = lista.find((c) => c.id === editarId);
  const nuevo = p.nuevo === '1';

  return (
    <>
      <div className="panel-cab">
        <h2 className="grupo">Casas</h2>
        <Link className="btn btn-corto btn-pri" href="/panel/casas?nuevo=1" scroll={false}>Nueva casa</Link>
      </div>
      {lista.length
        ? (
          <ul className="sols">
            {lista.map((c) => (
              <li key={c.id} className="sol">
                <div className="sol-cab">
                  <strong>{c.nombre}</strong>
                  <span className="sol-f">{c.codigo}</span>
                </div>
                <div className="sol-tags">
                  <span className={`tag ${c.visible ? 'tag-ocup' : 'tag-pend'}`}>{c.visible ? 'Visible' : 'Oculta'}</span>
                  <span className="tag tag-ocup">{c.solicitable ? 'Se solicita por esta web' : 'Reserva en su web'}</span>
                </div>
                <p className="sol-det">{c.lugar}, {c.zona}{c.plazas ? ` · ${c.plazas} plazas` : ''}</p>
                {c.fotos.map((f) => (
                  <div key={f} className="foto-fila">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f} alt={`Foto de ${c.nombre}`} loading="lazy" width={72} height={72} />
                    <AccionFila accion={quitarFotoCasaAccion} campos={{ id: c.id, url: f }} texto="Quitar foto" peligro confirmar="¿Quitar esta foto?" />
                  </div>
                ))}
                <div className="sol-acc">
                  <Link className="btn btn-corto" href={`/panel/casas?editar=${c.id}`} scroll={false}>Editar</Link>
                  <AccionFila accion={ocultarCasaAccion} campos={{ id: c.id, visible: String(!c.visible) }} texto={c.visible ? 'Ocultar' : 'Mostrar'} />
                </div>
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">Todavía no hay casas.</p>}
      {nuevo && !editar && (
        <ModalEdicion key="nueva" volver="/panel/casas" titulo="Nueva casa">
          <FormularioCasa />
        </ModalEdicion>
      )}
      {editar && (
        <ModalEdicion key={editar.id} volver="/panel/casas" titulo={`Editar ${editar.nombre}`}>
          <FormularioCasa editar={editar}>
            <FormularioFoto id={editar.id} />
          </FormularioCasa>
        </ModalEdicion>
      )}
    </>
  );
}
