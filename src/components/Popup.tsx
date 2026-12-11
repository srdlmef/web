'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function Popup({ titulo, boton, etiqueta, className, children }: { titulo: string; boton?: ReactNode; etiqueta?: string; className?: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (abierto) dialogo.current?.showModal(); }, [abierto]);
  return (
    <>
      <button type="button" className={className} aria-label={etiqueta} onClick={() => setAbierto(true)}>{boton}</button>
      {/* portal: inside the calendar cell the dialog would inherit the pill/cell styles */}
      {abierto && createPortal(
        <dialog ref={dialogo} className="modal" aria-label={titulo} onClose={() => setAbierto(false)}>
          {children}
          <div className="sol-acc"><button type="button" className="btn" onClick={() => dialogo.current?.close()}>Cerrar</button></div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
