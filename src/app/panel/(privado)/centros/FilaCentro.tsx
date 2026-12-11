'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState, useEffect, useState } from 'react';
import { AccionFila } from '@/components/AccionFila';
import { Ico, ICONO } from '@/components/IconosAccion';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import type { Centro } from '@/db/esquema';
import type { EstadoForm } from '@/lib/formularios';
import { activarCentroAccion, borrarCentroAccion, guardarCentroAccion } from './acciones';

export function FormularioCentro({ centro, alTerminar }: { centro?: Centro; alTerminar?: () => void }) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarCentroAccion, centro ? 'Centro renombrado' : 'Centro creado'), {});
  useCerrarAlGuardar(estado.ok);
  useEffect(() => { if (estado.ok) alTerminar?.(); }, [estado, alTerminar]);
  const e = estado.errores ?? {};
  return (
    <form action={accion} className={centro ? 'fila-edicion' : 'form-panel'} noValidate>
      {!centro && <h2 className="grupo">Nuevo centro</h2>}
      {centro && <input type="hidden" name="id" value={centro.id} />}
      <label className="campo">
        <span className={centro ? 'sr-only' : undefined}>Nombre del centro</span>
        <input key={estado.valores?.nombre} name="nombre" maxLength={100} autoFocus defaultValue={estado.valores?.nombre ?? centro?.nombre ?? ''} aria-invalid={!!e.nombre} />
        {e.nombre && <small className="error" role="alert">{e.nombre}</small>}
      </label>
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        {centro
          ? <button type="button" className="btn btn-corto" onClick={alTerminar}>Cancelar</button>
          : <Link className="btn" href="/panel/centros" scroll={false}>Cancelar<Pendiente /></Link>}
        <button className="btn btn-corto btn-pri" disabled={enviando}>{centro ? 'Guardar' : 'Crear centro'}</button>
      </div>
    </form>
  );
}

export function FilaCentro({ centro }: { centro: Centro }) {
  const [editando, setEditando] = useState(false);
  if (editando) return <li><FormularioCentro centro={centro} alTerminar={() => setEditando(false)} /></li>;
  return (
    <li>
      <span className="al-nom">{centro.nombre}</span>
      <span className={`tag ${centro.activo ? 'tag-ocup' : 'tag-pend'}`}>{centro.activo ? 'Activo' : 'Inactivo'}</span>
      <button type="button" className="btn-icono" aria-label={`Renombrar ${centro.nombre}`} title="Renombrar" onClick={() => setEditando(true)}>
        <Ico d={ICONO.editar} />
      </button>
      <AccionFila
        accion={activarCentroAccion}
        campos={{ id: centro.id, activo: String(!centro.activo) }}
        texto={<Ico d={centro.activo ? ICONO.desactivar : ICONO.activar} />}
        etiqueta={centro.activo ? 'Desactivar' : 'Activar'}
        exito={centro.activo ? 'Centro desactivado' : 'Centro activado'}
        icono
      />
      <AccionFila accion={borrarCentroAccion} campos={{ id: centro.id }} texto={<Ico d={ICONO.borrar} />} etiqueta="Eliminar" icono exito="Centro eliminado" nombre={centro.nombre} confirmar="Vas a eliminar este centro y sus reservas pasadas. Si tiene reservas próximas, se desactivará en lugar de eliminarse. Esta acción no se puede deshacer." />
    </li>
  );
}
