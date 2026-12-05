'use client';

import { useRef } from 'react';

const nombreFichero = (titulo: string, url: string) =>
  `${titulo.replace(/[\\/:*?"<>|]+/g, '').trim() || 'imagen'}${new URL(url).pathname.match(/\.\w+$/)?.[0] ?? ''}`;

export function VerImagen({ url, titulo }: { url: string; titulo: string }) {
  const dialogo = useRef<HTMLDialogElement>(null);

  async function descargar(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const respaldo = e.currentTarget.href;
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error();
      const enlace = document.createElement('a');
      enlace.href = URL.createObjectURL(await r.blob());
      enlace.download = nombreFichero(titulo, url);
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    } catch {
      location.href = respaldo;
    }
  }

  return (
    <>
      <button type="button" className="rec-acc" onClick={() => dialogo.current?.showModal()}>
        Ver imagen<span className="sr-only">: {titulo}</span>
      </button>
      <dialog ref={dialogo} className="visor" aria-label={titulo} onClick={(e) => e.target === e.currentTarget && dialogo.current?.close()}>
        <form method="dialog">
          <a className="btn" href={`${url}?download=1`} onClick={descargar}>Descargar</a>
          <button className="btn">Cerrar</button>
        </form>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={titulo} loading="lazy" />
      </dialog>
    </>
  );
}
