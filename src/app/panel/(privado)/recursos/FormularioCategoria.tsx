'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState, useEffect } from 'react';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import type { CategoriaRecurso } from '@/db/esquema';
import type { EstadoForm } from '@/lib/formularios';
import { guardarCategoriaAccion } from './acciones';

export function FormularioCategoria({ categoria, alTerminar }: { categoria?: CategoriaRecurso; alTerminar?: () => void }) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarCategoriaAccion, categoria ? 'Sección renombrada' : 'Sección creada'), {});
  useCerrarAlGuardar(estado.ok);
  useEffect(() => { if (estado.ok) alTerminar?.(); }, [estado, alTerminar]);
  const e = estado.errores ?? {};
  return (
    <form action={accion} className={categoria ? 'sec-renombrar' : 'form-panel'} noValidate>
      {!categoria && <h2 className="grupo">Nueva sección</h2>}
      {categoria && <input type="hidden" name="id" value={categoria.id} />}
      <label className="campo">
        <span className={categoria ? 'sr-only' : undefined}>Nombre de la sección</span>
        <input key={estado.valores?.nombre} name="nombre" maxLength={100} autoFocus defaultValue={estado.valores?.nombre ?? categoria?.nombre ?? ''} aria-invalid={!!e.nombre} />
        {e.nombre && <small className="error" role="alert">{e.nombre}</small>}
      </label>
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        {categoria
          ? <button type="button" className="btn btn-corto" onClick={alTerminar}>Cancelar</button>
          : <Link className="btn" href="/panel/recursos" scroll={false}>Cancelar<Pendiente /></Link>}
        <button className="btn btn-corto btn-pri" disabled={enviando}>{categoria ? 'Guardar' : 'Crear sección'}</button>
      </div>
    </form>
  );
}
