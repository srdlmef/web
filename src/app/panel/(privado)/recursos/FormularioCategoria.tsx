'use client';

import { useActionState } from 'react';
import type { CategoriaRecurso } from '@/db/esquema';
import type { EstadoForm } from '@/lib/formularios';
import { guardarCategoriaAccion } from './acciones';

export function FormularioCategoria({ categoria }: { categoria?: CategoriaRecurso }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(guardarCategoriaAccion, {});
  return (
    <form action={accion} className="campo" noValidate>
      {categoria && <input type="hidden" name="id" value={categoria.id} />}
      <label>
        <span>{categoria ? 'Nombre' : 'Nueva categoría'}</span>
        <input key={estado.valores?.nombre} name="nombre" maxLength={100} defaultValue={estado.valores?.nombre ?? categoria?.nombre ?? ''} aria-invalid={!!estado.errores?.nombre} />
      </label>
      {estado.errores?.nombre && <small className="error" role="alert">{estado.errores.nombre}</small>}
      {estado.errores?.form && <small className="error" role="alert">{estado.errores.form}</small>}
      <div className="sol-acc">
        <button className="btn btn-corto btn-pri" disabled={enviando}>{categoria ? 'Renombrar' : 'Añadir categoría'}</button>
      </div>
    </form>
  );
}
