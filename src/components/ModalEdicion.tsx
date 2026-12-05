'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef } from 'react';

const Cerrar = createContext<(() => void) | null>(null);

export function useCerrarAlGuardar(ok: boolean | undefined) {
  const cerrar = useContext(Cerrar);
  useEffect(() => { if (ok) cerrar?.(); }, [ok, cerrar]);
}

export function ModalEdicion({ volver, titulo, children }: { volver: string; titulo: string; children: React.ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const cerrar = useCallback(() => router.replace(volver, { scroll: false }), [router, volver]);
  useEffect(() => { dialogo.current?.showModal(); }, []);
  return (
    <dialog ref={dialogo} className="modal" aria-label={titulo} onClose={cerrar}>
      <form method="dialog" className="modal-cab"><button className="btn btn-corto">Cerrar</button></form>
      <Cerrar.Provider value={cerrar}>{children}</Cerrar.Provider>
    </dialog>
  );
}
