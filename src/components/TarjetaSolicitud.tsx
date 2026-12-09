'use client';

import { useActionState, useState } from 'react';
import { aceptarAccion, cancelarAccion, denegarAccion, reenviarAccion, type EstadoAccion } from '@/app/panel/(privado)/acciones';
import { useAvisar } from '@/components/Avisos';
import { Chip } from '@/components/Chip';
import type { SolicitudPanel } from '@/lib/consultas';
import { fmtLargo, fmtRango } from '@/lib/fechas';

const ACCIONES = { aceptar: aceptarAccion, denegar: denegarAccion, cancelar: cancelarAccion, reenviar: reenviarAccion };
const EXITO = { aceptar: 'Solicitud aceptada', denegar: 'Solicitud denegada', cancelar: 'Reserva cancelada', reenviar: 'Correo reenviado' };
const ESTADOS = { pendiente: 'Pendiente', aprobada: 'Aprobada', denegada: 'Denegada', cancelada: 'Cancelada' };

export function TarjetaSolicitud({ s }: { s: SolicitudPanel }) {
  const avisar = useAvisar();
  const [motivo, setMotivo] = useState(false);
  const [estado, enviar, enviando] = useActionState(async (_: EstadoAccion, fd: FormData) => {
    const accion = ACCIONES[fd.get('op') as keyof typeof ACCIONES];
    if (!accion) return {};
    const r = await accion(fd);
    if (!r.error) { setMotivo(false); avisar(EXITO[fd.get('op') as keyof typeof EXITO]); }
    return r;
  }, {});
  const pendiente = s.estado === 'pendiente';
  const aprobada = s.estado === 'aprobada';
  const nombre = s.contactoNombre.split(' ')[0];

  return (
    <li className="sol">
      <div className="sol-cab">
        <Chip casa={s.casa} />
        <strong>{s.casa.nombre}</strong>
        <span className="sol-f">{fmtRango(s.desde, s.hasta)}</span>
      </div>
      <div className="sol-tags">
        <span className={`tag ${pendiente ? 'tag-pend' : 'tag-ocup'}`}>{ESTADOS[s.estado]}</span>
        {s.sinRespuesta && <span className="tag tag-pend">Sin respuesta</span>}
        {s.correoPendiente && <span className="tag tag-pend">Correo no enviado</span>}
      </div>
      <p className="sol-det">{s.tipoActividad} · {s.centro}</p>
      <p className="sol-con">{s.contactoNombre} · <a href={`mailto:${s.contactoEmail}`}>{s.contactoEmail}</a></p>
      {s.motivo && <p className="sol-con">Motivo: {s.motivo}</p>}
      <p className="sol-env">Enviada el {fmtLargo(s.enviada)} de {s.enviada.slice(0, 4)}</p>
      {(pendiente || aprobada || s.correoPendiente) && (
        <form action={enviar}>
          <input type="hidden" name="id" value={s.id} />
          {motivo && (
            <label className="campo">
              <span>Motivo (se enviará a {nombre})</span>
              <textarea name="motivo" rows={3} maxLength={1000} required autoFocus />
            </label>
          )}
          {estado.error && <p className="error" role="alert">{estado.error}</p>}
          <div className="sol-acc">
            {s.correoPendiente && <button className="btn" name="op" value="reenviar" formNoValidate disabled={enviando}>Reenviar correo</button>}
            {(pendiente || aprobada) && (motivo
              ? <>
                <button type="button" className="btn" onClick={() => setMotivo(false)}>Volver</button>
                <button className="btn btn-peligro" name="op" value={pendiente ? 'denegar' : 'cancelar'} disabled={enviando}>
                  {pendiente ? 'Denegar y avisar' : 'Cancelar y avisar'}
                </button>
              </>
              : <>
                <button type="button" className="btn" onClick={() => setMotivo(true)}>{pendiente ? 'Denegar…' : 'Cancelar reserva…'}</button>
                {pendiente && <button className="btn btn-pri" name="op" value="aceptar" disabled={enviando}>Aceptar</button>}
              </>)}
          </div>
        </form>
      )}
    </li>
  );
}
