'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState, useState } from 'react';
import type { Casa } from '@/db/esquema';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import type { EstadoForm } from '@/lib/formularios';
import { guardarCasaAccion } from './acciones';

export function FormularioCasa({ editar, colorInicial, children }: { editar?: Casa; colorInicial?: string; children?: React.ReactNode }) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarCasaAccion, editar ? 'Casa guardada' : 'Casa creada'), {});
  useCerrarAlGuardar(estado.ok);
  const e = estado.errores ?? {};
  const v = estado.valores;
  const [solicitable, setSolicitable] = useState(v ? v.solicitable === 'on' : editar?.solicitable ?? false);
  const campo = (k: string, etiqueta: string, p: { type?: string; max?: number; area?: boolean; def?: string | number | null; nota?: string } = {}) => (
    <label className="campo">
      <span>{etiqueta}</span>
      {p.area
        ? <textarea name={k} rows={4} maxLength={p.max} defaultValue={v?.[k] ?? p.def ?? ''} aria-invalid={!!e[k]} />
        : <input type={p.type ?? 'text'} name={k} maxLength={p.max} defaultValue={v?.[k] ?? p.def ?? ''} aria-invalid={!!e[k]} inputMode={p.type === 'number' ? 'numeric' : undefined} />}
      {p.nota && <small className="nota">{p.nota}</small>}
      {e[k] && <small className="error">{e[k]}</small>}
    </label>
  );

  return (
    <form action={accion} className="form-panel" noValidate>
      <h2 className="grupo">{editar ? `Editar ${editar.nombre}` : 'Nueva casa'}</h2>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      {campo('nombre', 'Nombre', { max: 100, def: editar?.nombre })}
      {campo('codigo', 'Código (2 letras)', { max: 2, def: editar?.codigo })}
      {campo('color', 'Color', { type: 'color', def: editar?.color ?? colorInicial ?? '#2446b3' })}
      {campo('zona', 'Zona', { max: 100, def: editar?.zona })}
      {campo('lugar', 'Dirección (opcional)', { max: 150, def: editar?.lugar })}
      {campo('plazas', 'Plazas (opcional)', { type: 'number', def: editar?.plazas })}
      {campo('descripcion', 'Descripción', { area: true, max: 3000, def: editar?.descripcion })}
      {campo('contacto', 'Contacto (opcional)', { max: 300, def: editar?.contacto })}
      <label className="campo campo-check">
        <span><input type="checkbox" name="solicitable" checked={solicitable} onChange={(ev) => setSolicitable(ev.target.checked)} /> Se solicita por esta web</span>
        <small className="nota">Si no, la ficha enlaza a su propia web de reservas.</small>
      </label>
      {!solicitable && campo('urlExterna', 'Web de reservas (si no se solicita aquí)', { type: 'url', max: 500, def: editar?.urlExterna })}
      {children}
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        <Link className="btn" href="/panel/casas" scroll={false}>Cancelar<Pendiente /></Link>
        <button className="btn btn-pri" disabled={enviando}>{editar ? 'Guardar cambios' : 'Crear casa'}</button>
      </div>
    </form>
  );
}
