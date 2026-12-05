'use client';

import { useActionState } from 'react';
import type { EstadoForm } from '@/lib/formularios';

type Props = {
  accion: (fd: FormData) => Promise<EstadoForm>;
  campos: Record<string, string | number>;
  texto: string;
  confirmar?: string;
  peligro?: boolean;
  etiqueta?: string;
  icono?: boolean;
};

export function AccionFila({ accion, campos, texto, confirmar, peligro, etiqueta, icono }: Props) {
  const [estado, enviar, enviando] = useActionState((_: EstadoForm, fd: FormData) => accion(fd), {});
  return (
    <form
      action={enviar}
      className="en-linea"
      onSubmit={(e) => { if (confirmar && !window.confirm(confirmar)) e.preventDefault(); }}
    >
      {Object.entries(campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={icono ? 'btn-icono' : `btn btn-corto${peligro ? ' btn-peligro' : ''}`} aria-label={etiqueta} title={etiqueta} disabled={enviando}>{texto}</button>
      {estado.errores?.form && <p className="error" role="alert">{estado.errores.form}</p>}
    </form>
  );
}
