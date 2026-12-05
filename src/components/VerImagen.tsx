'use client';

import { useRef } from 'react';

export function VerImagen({ url, titulo }: { url: string; titulo: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="rec-acc" onClick={() => dialogo.current?.showModal()}>
        Ver imagen<span className="sr-only">: {titulo}</span>
      </button>
      <dialog ref={dialogo} className="visor" aria-label={titulo} onClick={(e) => e.target === e.currentTarget && dialogo.current?.close()}>
        <form method="dialog">
          <a className="btn" href={`${url}?download=1`} download>Descargar</a>
          <button className="btn">Cerrar</button>
        </form>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={titulo} loading="lazy" />
      </dialog>
    </>
  );
}
