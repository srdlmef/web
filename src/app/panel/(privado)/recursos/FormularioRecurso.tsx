'use client';

import { upload } from '@vercel/blob/client';
import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState, useRef, useState, useTransition } from 'react';
import type { CategoriaRecurso, Recurso } from '@/db/esquema';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import type { EstadoForm } from '@/lib/formularios';
import { MAX_BYTES, TIPOS_SUBIDA } from '@/lib/subidas';
import { guardarRecursoAccion } from './acciones';

export function FormularioRecurso({ categorias, editar }: { categorias: CategoriaRecurso[]; editar?: Recurso }) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarRecursoAccion, editar ? 'Recurso guardado' : 'Recurso creado'), {});
  useCerrarAlGuardar(estado.ok);
  const [, empezar] = useTransition();
  const [errorSubida, setErrorSubida] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [tipo, setTipo] = useState<string>(editar?.tipo ?? '');
  const actual = !!editar && (editar.tipo === 'pdf' || editar.tipo === 'imagen');
  const fichero = useRef<HTMLInputElement>(null);
  const e = estado.errores ?? {};
  const v = estado.valores;

  async function enviar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    const f = fichero.current?.files?.[0];
    setErrorSubida('');
    if (f) {
      if (!(TIPOS_SUBIDA.recursos as readonly string[]).includes(f.type)) return setErrorSubida('Sube un PDF o una imagen JPG, PNG, WebP o AVIF.');
      if (f.size > MAX_BYTES) return setErrorSubida('El fichero no puede superar los 10 MB.');
      setSubiendo(true);
      try {
        const blob = await upload(`recursos/${f.name}`, f, { access: 'public', handleUploadUrl: '/api/subidas' });
        fd.set('urlSubida', blob.url);
      } catch {
        setSubiendo(false);
        return setErrorSubida('No se pudo subir el fichero. Inténtalo de nuevo.');
      }
      setSubiendo(false);
    }
    fd.delete('fichero');
    empezar(() => accion(fd));
  }

  return (
    <form onSubmit={enviar} className="form-panel" noValidate key={editar?.id ?? 'nuevo'}>
      <h2 className="grupo">{editar ? `Editar ${editar.titulo}` : 'Nuevo recurso'}</h2>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      <label className="campo">
        <span>Sección</span>
        <select name="categoriaId" defaultValue={v?.categoriaId ?? editar?.categoriaId ?? ''} aria-invalid={!!e.categoriaId}>
          <option value="" disabled>Elige una sección</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        {e.categoriaId && <small className="error">{e.categoriaId}</small>}
      </label>
      <label className="campo">
        <span>Título</span>
        <input name="titulo" maxLength={200} defaultValue={v?.titulo ?? editar?.titulo ?? ''} aria-invalid={!!e.titulo} />
        {e.titulo && <small className="error">{e.titulo}</small>}
      </label>
      <label className="campo">
        <span>Descripción (opcional)</span>
        <textarea name="descripcion" rows={3} maxLength={1000} defaultValue={v?.descripcion ?? editar?.descripcion ?? ''} />
      </label>
      <label className="campo">
        <span>Tipo</span>
        <select name="tipo" defaultValue={v?.tipo ?? tipo} onChange={(ev) => setTipo(ev.target.value)} aria-invalid={!!e.tipo}>
          <option value="" disabled>Elige un tipo</option>
          <option value="web">Web</option>
          <option value="video">Vídeo</option>
          <option value="pdf">PDF</option>
          <option value="imagen">Imagen</option>
        </select>
        {e.tipo && <small className="error">{e.tipo}</small>}
      </label>
      {(tipo === 'pdf' || tipo === 'imagen') && (
        <label className="campo">
          <span>{actual ? 'Sustituir PDF o imagen' : 'Subir PDF o imagen'}</span>
          {actual && (editar.tipo === 'imagen'
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className="prev-recurso" src={editar.url} alt="Imagen actual" />
            : <a href={editar.url} target="_blank" rel="noreferrer">Ver el PDF actual</a>)}
          <input ref={fichero} type="file" name="fichero" accept={TIPOS_SUBIDA.recursos.join(',')} />
          {actual && <small className="nota">Ya hay un fichero subido. Si eliges otro, lo sustituye.</small>}
          {errorSubida && <small className="error" role="alert">{errorSubida}</small>}
          {e.enlace && <small className="error" role="alert">{e.enlace}</small>}
        </label>
      )}
      {(tipo === 'web' || tipo === 'video') && (
        <label className="campo">
          <span>Enlace (opcional)</span>
          <input type="url" name="enlace" maxLength={1000} defaultValue={v?.enlace ?? editar?.url ?? ''} aria-invalid={!!e.enlace} />
          {e.enlace && <small className="error">{e.enlace}</small>}
        </label>
      )}
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        <Link className="btn" href="/panel/recursos" scroll={false}>Cancelar<Pendiente /></Link>
        <button className="btn btn-pri" disabled={enviando || subiendo}>{subiendo ? 'Subiendo…' : editar ? 'Guardar cambios' : 'Crear recurso'}</button>
      </div>
    </form>
  );
}
