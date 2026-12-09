'use client';

import { upload } from '@vercel/blob/client';
import { useRef, useState, useTransition } from 'react';
import { useAvisar } from '@/components/Avisos';
import { guardarFotoCasaAccion } from './acciones';

const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX = 10 * 1024 * 1024;

export function FormularioFoto({ id }: { id: number }) {
  const [error, setError] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [guardando, empezar] = useTransition();
  const avisar = useAvisar();
  const entrada = useRef<HTMLInputElement>(null);

  async function subir() {
    const f = entrada.current?.files?.[0];
    if (!f) return;
    if (!TIPOS.includes(f.type)) return setError('Sube una imagen JPG, PNG, WebP o AVIF.');
    if (f.size > MAX) return setError('La imagen no puede superar los 10 MB.');
    setError('');
    setSubiendo(true);
    try {
      const blob = await upload(`casas/${f.name}`, f, { access: 'public', handleUploadUrl: '/api/subidas' });
      const fd = new FormData();
      fd.set('id', String(id));
      fd.set('url', blob.url);
      empezar(async () => {
        const r = await guardarFotoCasaAccion(fd);
        if (entrada.current && r.ok) entrada.current.value = '';
        if (r.ok) avisar('Foto añadida');
        setError(r.errores?.foto ?? r.errores?.form ?? '');
      });
    } catch {
      setError('No se pudo subir la imagen. Inténtalo de nuevo.');
    }
    setSubiendo(false);
  }

  return (
    <div className="campo">
      <span>Añadir foto</span>
      <input ref={entrada} type="file" accept={TIPOS.join(',')} onChange={subir} disabled={subiendo || guardando} />
      {(subiendo || guardando) && <small className="nota" role="status">Subiendo…</small>}
      {error && <small className="error" role="alert">{error}</small>}
    </div>
  );
}
