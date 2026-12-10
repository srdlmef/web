'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState } from 'react';
import type { Actividad } from '@/db/esquema';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import { hoyMadrid } from '@/lib/fechas';
import type { EstadoForm } from '@/lib/formularios';
import { guardarActividadAccion } from './acciones';

type Props = { casas: { id: number; nombre: string; solicitable: boolean }[]; editar?: Actividad };

export function FormularioActividad({ casas, editar }: Props) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarActividadAccion, editar ? 'Actividad guardada' : 'Actividad creada'), {});
  useCerrarAlGuardar(estado.ok);
  const e = estado.errores ?? {};
  const v = estado.valores;
  const campo = (k: string, etiqueta: string, p: { type?: string; max?: number; area?: boolean; def?: string | null; min?: string } = {}) => (
    <label className="campo">
      <span>{etiqueta}</span>
      {p.area
        ? <textarea name={k} rows={3} maxLength={p.max} defaultValue={v?.[k] ?? p.def ?? ''} aria-invalid={!!e[k]} />
        : <input type={p.type ?? 'text'} name={k} min={p.min} maxLength={p.max} defaultValue={v?.[k] ?? p.def ?? ''} aria-invalid={!!e[k]} />}
      {e[k] && <small className="error">{e[k]}</small>}
    </label>
  );

  return (
    <form action={accion} className="form-panel" noValidate>
      <h2 className="grupo">{editar ? 'Editar actividad' : 'Nueva actividad'}</h2>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      {campo('titulo', 'Título', { max: 150, def: editar?.titulo })}
      {campo('desde', 'Desde', { type: 'date', def: editar?.desde, min: editar ? undefined : hoyMadrid() })}
      {campo('hasta', 'Hasta (incluido)', { type: 'date', def: editar?.hasta, min: hoyMadrid() })}
      {campo('lugar', 'Lugar', { max: 150, def: editar?.lugar })}
      <label className="campo">
        <span>Casa (opcional)</span>
        <select key={v?.casaId} name="casaId" defaultValue={v?.casaId ?? editar?.casaId ?? ''} aria-invalid={!!e.casaId}>
          <option value="">Sin casa</option>
          {casas.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.solicitable ? '' : ' (se reserva en su web)'}</option>)}
        </select>
        <small className="nota">Si la casa se solicita por la web, la actividad ocupa sus fechas.</small>
        {e.casaId && <small className="error">{e.casaId}</small>}
      </label>
      <label className="campo">
        <span>Organiza</span>
        <select key={v?.organiza} name="organiza" defaultValue={v?.organiza ?? editar?.organiza ?? 'delegacion'} aria-invalid={!!e.organiza}>
          <option value="delegacion">Delegación</option>
          <option value="otro">Otro</option>
        </select>
        {e.organiza && <small className="error">{e.organiza}</small>}
      </label>
      {campo('para', 'Para quién', { max: 150, def: editar?.para })}
      {campo('descripcion', 'Descripción', { area: true, max: 2000, def: editar?.descripcion })}
      {campo('enlace', 'Enlace (opcional)', { type: 'url', max: 500, def: editar?.enlace })}
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        <Link className="btn" href="/panel/actividades" scroll={false}>Cancelar<Pendiente /></Link>
        <button className="btn btn-pri" disabled={enviando}>{editar ? 'Guardar cambios' : 'Crear actividad'}</button>
      </div>
    </form>
  );
}
