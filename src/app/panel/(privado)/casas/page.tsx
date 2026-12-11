import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { asc } from 'drizzle-orm';
import { AccionFila } from '@/components/AccionFila';
import { Ico, EnlaceIcono, ICONO } from '@/components/IconosAccion';
import { Chip } from '@/components/Chip';
import { ModalEdicion } from '@/components/ModalEdicion';
import { db } from '@/db';
import { casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { ultimosDiasAbiertos } from '@/lib/disponibilidad';
import { fmtLargo, hoyMadrid } from '@/lib/fechas';
import { borrarCasaAccion, moverCasaAccion, ocultarCasaAccion, quitarFotoCasaAccion } from './acciones';
import { FormularioCasa } from './FormularioCasa';
import { FormularioFoto } from './FormularioFoto';

export const dynamic = 'force-dynamic';

const PALETA = ['#2446b3', '#c2410c', '#15803d', '#a21caf', '#0e7490', '#b91c1c', '#854d0e', '#4d7c0f', '#6d28d9', '#be185d', '#0f766e', '#475569'];

function colorLibre(usados: string[]) {
  const u = new Set(usados.map((c) => c.toLowerCase()));
  return PALETA.find((c) => !u.has(c)) ?? `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
}

export default async function PanelCasas({ searchParams }: PageProps<'/panel/casas'>) {
  await requireAdmin('/panel/casas');
  const p = await searchParams;
  const [lista, ultimos] = await Promise.all([db.select().from(casas).orderBy(asc(casas.orden), asc(casas.nombre)), ultimosDiasAbiertos()]);
  const hoy = hoyMadrid();
  const editarId = leerId(typeof p.editar === 'string' ? p.editar : '');
  const editar = lista.find((c) => c.id === editarId);
  const nuevo = p.nuevo === '1';

  return (
    <>
      <div className="panel-cab">
        <h2 className="grupo">Casas</h2>
        <Link className="btn btn-corto btn-pri" href="/panel/casas?nuevo=1" scroll={false}>Nueva casa<Pendiente /></Link>
      </div>
      {lista.length
        ? (
          <ul className="sols">
            {lista.map((c) => (
              <li key={c.id} className="sol sol-fila">
                <div className="sol-cuerpo">
                <div className="sol-cab">
                  <strong>{c.nombre}</strong>
                  <span className="sol-f"><Chip casa={c} /></span>
                </div>
                <div className="sol-tags">
                  <span className={`tag ${c.visible ? 'tag-ocup' : 'tag-pend'}`}>{c.visible ? 'Visible' : 'Oculta'}</span>
                  <span className="tag tag-ocup">{c.solicitable ? 'Se solicita por esta web' : 'Reserva en su web'}</span>
                  {c.solicitable && (ultimos[c.id] >= hoy
                    ? <span className="tag tag-ocup">Disponible hasta el {fmtLargo(ultimos[c.id])}</span>
                    : <span className="tag tag-pend">Sin días disponibles</span>)}
                </div>
                <p className="sol-det">{[c.lugar, c.zona].filter(Boolean).join(', ')}{c.plazas ? ` · ${c.plazas} plazas` : ''}</p>
                {c.fotos.map((f) => (
                  <div key={f} className="foto-fila">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f} alt={`Foto de ${c.nombre}`} loading="lazy" width={72} height={72} />
                    <AccionFila accion={quitarFotoCasaAccion} campos={{ id: c.id, url: f }} texto="Quitar foto" peligro exito="Foto eliminada" nombre={`foto de ${c.nombre}`} confirmar="Vas a eliminar esta foto. Esta acción no se puede deshacer." />
                  </div>
                ))}
                </div>
                <div className="sol-iconos">
                  <AccionFila accion={moverCasaAccion} campos={{ id: c.id, direccion: 'arriba' }} texto={<Ico d={ICONO.subir} />} etiqueta="Subir" icono />
                  <AccionFila accion={moverCasaAccion} campos={{ id: c.id, direccion: 'abajo' }} texto={<Ico d={ICONO.bajar} />} etiqueta="Bajar" icono />
                  {c.solicitable && <EnlaceIcono href={`/panel/casas/${c.id}/disponibilidad`} etiqueta="Disponibilidad" d={ICONO.disponibilidad} />}
                  <EnlaceIcono href={`/panel/casas?editar=${c.id}`} etiqueta="Editar" d={ICONO.editar} />
                  <AccionFila accion={ocultarCasaAccion} campos={{ id: c.id, visible: String(!c.visible) }} texto={<Ico d={c.visible ? ICONO.ocultar : ICONO.mostrar} />} etiqueta={c.visible ? 'Ocultar' : 'Mostrar'} exito={c.visible ? 'Casa ocultada' : 'Casa visible'} icono />
                  <AccionFila accion={borrarCasaAccion} campos={{ id: c.id }} texto={<Ico d={ICONO.borrar} />} etiqueta="Eliminar" icono exito="Casa eliminada" nombre={c.nombre} confirmar="Vas a eliminar esta casa con sus días de disponibilidad, sus fotos y sus reservas y actividades pasadas. Si tiene reservas o actividades próximas, se ocultará en lugar de eliminarse. Esta acción no se puede deshacer." />
                </div>
              </li>
            ))}
          </ul>
        )
        : <p className="vacio">Todavía no hay casas.</p>}
      {nuevo && !editar && (
        <ModalEdicion key="nueva" volver="/panel/casas" titulo="Nueva casa">
          <FormularioCasa colorInicial={colorLibre(lista.map((c) => c.color))} />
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
