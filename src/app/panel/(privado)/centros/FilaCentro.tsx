'use client';

import { useActionState } from 'react';
import { AccionFila } from '@/components/AccionFila';
import type { Centro } from '@/db/esquema';
import type { EstadoForm } from '@/lib/formularios';
import { activarCentroAccion, guardarCentroAccion } from './acciones';

export function FilaCentro({ centro }: { centro?: Centro }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(guardarCentroAccion, {});
  return (
    <li className="sol">
      <form action={accion} className="campo" noValidate>
        {centro && <input type="hidden" name="id" value={centro.id} />}
        <label>
          <span>{centro ? 'Nombre' : 'Nuevo centro'}</span>
          <input key={estado.valores?.nombre} name="nombre" maxLength={100} defaultValue={estado.valores?.nombre ?? centro?.nombre ?? ''} aria-invalid={!!estado.errores?.nombre} />
        </label>
        {estado.errores?.nombre && <small className="error" role="alert">{estado.errores.nombre}</small>}
        {estado.errores?.form && <small className="error" role="alert">{estado.errores.form}</small>}
        <div className="sol-acc">
          <button className="btn btn-corto btn-pri" disabled={enviando}>{centro ? 'Renombrar' : 'Añadir centro'}</button>
        </div>
      </form>
      {centro && (
        <div className="sol-acc">
          <AccionFila accion={activarCentroAccion} campos={{ id: centro.id, activo: String(!centro.activo) }} texto={centro.activo ? 'Desactivar' : 'Activar'} />
        </div>
      )}
      {centro && <div className="sol-tags"><span className={`tag ${centro.activo ? 'tag-ocup' : 'tag-pend'}`}>{centro.activo ? 'Activo' : 'Inactivo'}</span></div>}
    </li>
  );
}
