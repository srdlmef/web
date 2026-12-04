'use client';

import { useActionState } from 'react';
import type { EstadoForm } from '@/lib/formularios';
import { subirFotoCasaAccion } from './acciones';

export function FormularioFoto({ id }: { id: number }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(subirFotoCasaAccion, {});
  return (
    <form action={accion} className="campo">
      <input type="hidden" name="id" value={id} />
      <span>Añadir foto</span>
      <input type="file" name="foto" accept="image/*" required />
      {estado.errores?.foto && <small className="error" role="alert">{estado.errores.foto}</small>}
      {estado.errores?.form && <small className="error" role="alert">{estado.errores.form}</small>}
      <button className="btn btn-corto" disabled={enviando}>{enviando ? 'Subiendo…' : 'Subir foto'}</button>
    </form>
  );
}
