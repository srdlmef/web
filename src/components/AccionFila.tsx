'use client';

import { useActionState, useRef, useState } from 'react';
import { useAvisar } from '@/components/Avisos';
import type { EstadoForm } from '@/lib/formularios';

type Props = {
  accion: (fd: FormData) => Promise<EstadoForm>;
  campos: Record<string, string | number>;
  texto: React.ReactNode;
  confirmar?: string;
  nombre?: string;
  pedirMotivo?: boolean;
  exito?: string;
  peligro?: boolean;
  etiqueta?: string;
  icono?: boolean;
};

export function AccionFila({ accion, campos, texto, confirmar, nombre, pedirMotivo, exito, peligro, etiqueta, icono }: Props) {
  const avisar = useAvisar();
  const [, enviar, enviando] = useActionState(async (_: EstadoForm, fd: FormData) => {
    const r = await accion(fd);
    if (r.errores?.form) avisar(r.errores.form, 'error');
    else if (r.ok && exito) avisar(exito);
    return r;
  }, {});
  const formulario = useRef<HTMLFormElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const confirmado = useRef(false);
  const [motivo, setMotivo] = useState('');
  const [falta, setFalta] = useState(false);
  return (
    <form
      ref={formulario}
      action={enviar}
      className="en-linea"
      onSubmit={(e) => {
        if (confirmar && !confirmado.current) { e.preventDefault(); dialogo.current?.showModal(); }
        confirmado.current = false;
      }}
    >
      {Object.entries(campos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={icono ? 'btn-icono' : `btn btn-corto${peligro ? ' btn-peligro' : ''}`} aria-label={etiqueta} title={etiqueta} disabled={enviando}>{texto}</button>
      {confirmar && (
        <dialog ref={dialogo} className="modal modal-confirmar" aria-label="Confirmar eliminación">
          <h2 className="grupo">Eliminar{nombre ? ` ${nombre}` : ''}</h2>
          <p>{confirmar}</p>
          {pedirMotivo && (
            <label className="campo">
              <span>Motivo</span>
              <textarea name="motivo" rows={3} maxLength={1000} value={motivo} onChange={(ev) => { setMotivo(ev.target.value); setFalta(false); }} aria-invalid={falta} />
              {falta && <small className="error" role="alert">Escribe el motivo.</small>}
            </label>
          )}
          <div className="sol-acc">
            <button type="button" className="btn btn-corto" onClick={() => dialogo.current?.close()}>Cancelar</button>
            <button type="button" className="btn btn-corto btn-peligro" onClick={() => { if (pedirMotivo && !motivo.trim()) return setFalta(true); confirmado.current = true; dialogo.current?.close(); formulario.current?.requestSubmit(); }}>Eliminar</button>
          </div>
        </dialog>
      )}
    </form>
  );
}
