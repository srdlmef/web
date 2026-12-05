import Link from 'next/link';
import { asc } from 'drizzle-orm';
import { AccionFila } from '@/components/AccionFila';
import { ModalEdicion } from '@/components/ModalEdicion';
import { db } from '@/db';
import { categoriasRecurso, recursos } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { moverCategoriaAccion, moverRecursoAccion, ocultarRecursoAccion } from './acciones';
import { FormularioCategoria } from './FormularioCategoria';
import { FormularioRecurso } from './FormularioRecurso';

export const dynamic = 'force-dynamic';

export default async function PanelRecursos({ searchParams }: PageProps<'/panel/recursos'>) {
  await requireAdmin('/panel/recursos');
  const p = await searchParams;
  const categorias = await db.select().from(categoriasRecurso).orderBy(asc(categoriasRecurso.orden), asc(categoriasRecurso.id));
  const lista = await db.select().from(recursos).orderBy(asc(recursos.orden), asc(recursos.id));
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = lista.find((r) => r.id === editarId);

  return (
    <>
      <h2 className="grupo">Recursos</h2>
      {categorias.length ? categorias.map((c) => (
        <section key={c.id}>
          <h3 className="grupo">{c.nombre}</h3>
          <FormularioCategoria categoria={c} key={c.id} />
          <div className="sol-acc">
            <AccionFila accion={moverCategoriaAccion} campos={{ id: c.id, direccion: 'arriba' }} texto="↑ Categoría" />
            <AccionFila accion={moverCategoriaAccion} campos={{ id: c.id, direccion: 'abajo' }} texto="↓ Categoría" />
          </div>
          <ul className="sols">
            {lista.filter((r) => r.categoriaId === c.id).map((r) => (
              <li key={r.id} className="sol">
                <div className="sol-cab"><strong>{r.titulo}</strong></div>
                <div className="sol-tags">
                  <span className={`tag ${r.visible ? 'tag-ocup' : 'tag-pend'}`}>{r.visible ? 'Visible' : 'Oculto'}</span>
                  <span className="tag tag-ocup">{r.tipo}</span>
                </div>
                {r.descripcion && <p className="sol-det">{r.descripcion}</p>}
                <div className="sol-acc">
                  <AccionFila accion={moverRecursoAccion} campos={{ id: r.id, direccion: 'arriba' }} texto="↑ Subir" />
                  <AccionFila accion={moverRecursoAccion} campos={{ id: r.id, direccion: 'abajo' }} texto="↓ Bajar" />
                  <Link className="btn btn-corto" href={`/panel/recursos?editar=${r.id}`} scroll={false}>Editar</Link>
                  <AccionFila accion={ocultarRecursoAccion} campos={{ id: r.id, visible: String(!r.visible) }} texto={r.visible ? 'Ocultar' : 'Mostrar'} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )) : <p className="vacio">Todavía no hay categorías.</p>}
      <FormularioCategoria />
      {categorias.length > 0 && <FormularioRecurso categorias={categorias} />}
      {editar && (
        <ModalEdicion key={editar.id} volver="/panel/recursos" titulo={`Editar ${editar.titulo}`}>
          <FormularioRecurso categorias={categorias} editar={editar} />
        </ModalEdicion>
      )}
    </>
  );
}
