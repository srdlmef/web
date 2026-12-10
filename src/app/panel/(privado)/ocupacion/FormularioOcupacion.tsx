'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { useActionState, useRef, useState } from 'react';
import type { OcupacionPanel } from '@/lib/consultas';
import { hoyMadrid, TIPOS } from '@/lib/fechas';
import { conAviso, useAvisar } from '@/components/Avisos';
import { useCerrarAlGuardar } from '@/components/ModalEdicion';
import type { EstadoForm } from '@/lib/formularios';
import { guardarOcupacionAccion } from './acciones';

type Props = { casas: { id: number; nombre: string }[]; casaId?: number; centros: { id: number; nombre: string }[]; editar?: OcupacionPanel };

export function FormularioOcupacion({ casas, casaId, centros, editar }: Props) {
  const avisar = useAvisar();
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, guardarOcupacionAccion, editar ? 'Ocupación guardada' : 'Ocupación creada'), {});
  useCerrarAlGuardar(estado.ok);
  const e = estado.errores ?? {};
  const v = estado.valores;
  const tipoInicial = !editar ? '' : (TIPOS as readonly string[]).includes(editar.tipoActividad) ? editar.tipoActividad : 'otro';
  const centroInicial = !editar ? '' : editar.centroId ? String(editar.centroId) : 'otro';
  const dialogo = useRef<HTMLDialogElement>(null);
  const avisable = editar?.origen === 'web';
  const [tipo, setTipo] = useState(tipoInicial);
  const [centro, setCentro] = useState(centroInicial);

  return (
    <form action={accion} className="form-panel" noValidate>
      <h2 className="grupo">{editar ? 'Editar ocupación' : 'Añadir ocupación'}</h2>
      {editar && <input type="hidden" name="id" value={editar.id} />}
      <label className="campo">
        <span>Casa</span>
        <select key={v?.casaId} name="casaId" defaultValue={v?.casaId ?? editar?.casaId ?? casaId ?? ''} aria-invalid={!!e.casaId}>
          <option value="">Elige…</option>
          {casas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        {e.casaId && <small className="error">{e.casaId}</small>}
      </label>
      <label className="campo">
        <span>Desde</span>
        <input type="date" name="desde" min={editar ? undefined : hoyMadrid()} defaultValue={v?.desde ?? editar?.desde} aria-invalid={!!e.desde} />
        {e.desde && <small className="error">{e.desde}</small>}
      </label>
      <label className="campo">
        <span>Hasta (incluido)</span>
        <input type="date" name="hasta" min={hoyMadrid()} defaultValue={v?.hasta ?? editar?.hasta} aria-invalid={!!e.hasta} />
        {e.hasta && <small className="error">{e.hasta}</small>}
      </label>
      <label className="campo">
        <span>Tipo de actividad</span>
        <select key={v?.tipo} name="tipo" defaultValue={v?.tipo ?? tipoInicial} onChange={(ev) => setTipo(ev.target.value)} aria-invalid={!!e.tipo}>
          <option value="">Elige…</option>
          {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
          <option value="otro">Otro</option>
        </select>
        {e.tipo && <small className="error">{e.tipo}</small>}
      </label>
      {tipo === 'otro' && (
        <label className="campo">
          <span>¿Qué tipo?</span>
          <input name="tipoOtro" maxLength={100} defaultValue={v?.tipoOtro ?? (editar && tipoInicial === 'otro' ? editar.tipoActividad : '')} aria-invalid={!!e.tipoOtro} />
          {e.tipoOtro && <small className="error">{e.tipoOtro}</small>}
        </label>
      )}
      <label className="campo">
        <span>Centro</span>
        <select key={v?.centro} name="centro" defaultValue={v?.centro ?? centroInicial} onChange={(ev) => setCentro(ev.target.value)} aria-invalid={!!e.centro}>
          <option value="">Elige…</option>
          {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          <option value="otro">Otro</option>
        </select>
        {e.centro && <small className="error">{e.centro}</small>}
      </label>
      {centro === 'otro' && (
        <label className="campo">
          <span>Nombre del centro</span>
          <input name="centroOtro" maxLength={100} defaultValue={v?.centroOtro ?? editar?.centroOtro ?? ''} aria-invalid={!!e.centroOtro} />
          {e.centroOtro && <small className="error">{e.centroOtro}</small>}
        </label>
      )}
      <div className="sol-acc">
        {e.form && <p className="error" role="alert">{e.form}</p>}
        <Link className="btn" href={casaId ? `/panel/ocupacion?casa=${casaId}` : '/panel/ocupacion'} scroll={false}>Cancelar<Pendiente /></Link>
        {avisable
          ? <button type="button" className="btn btn-pri" disabled={enviando} onClick={() => dialogo.current?.showModal()}>Guardar cambios</button>
          : <button className="btn btn-pri" disabled={enviando}>{editar ? 'Guardar cambios' : 'Añadir'}</button>}
      </div>
      {avisable && (
        <dialog ref={dialogo} className="modal modal-confirmar" aria-label="Avisar por correo">
          <h2 className="grupo">¿Avisar por correo?</h2>
          <p>
            Esta ocupación viene de una solicitud web de {editar.contactoNombre || 'una persona'}
            {editar.contactoEmail ? ` (${editar.contactoEmail})` : ''}. ¿Quieres avisarle por correo de los cambios?
          </p>
          <div className="sol-acc">
            <button type="button" className="btn btn-corto" onClick={() => dialogo.current?.close()}>Cancelar</button>
            <button type="submit" name="avisar" value="0" className="btn btn-corto" onClick={() => dialogo.current?.close()}>Guardar sin avisar</button>
            <button type="submit" name="avisar" value="1" className="btn btn-corto btn-pri" onClick={() => dialogo.current?.close()}>Guardar y avisar</button>
          </div>
        </dialog>
      )}
    </form>
  );
}
