'use client';

import { useActionState, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { EstadoDia } from '@/components/MesGrid';
import { TIPOS } from '@/lib/fechas';
import { datosDeFormulario, MENSAJES, validarSolicitud } from '@/lib/validacion';
import { solicitar, type EstadoFormulario } from './acciones';
import { SelectorFechas } from './SelectorFechas';

type Props = { slug: string; casa: string; dias: Record<string, EstadoDia>; abiertos: string[]; hoy: string; centros: { id: number; nombre: string }[]; desde?: string };

const SIN_ERRORES: Partial<Record<string, string>> = {};

export function FormularioSolicitud({ slug, casa, dias, abiertos: listaAbiertos, hoy, centros, desde }: Props) {
  const bloqueados = useMemo(() => new Set(Object.keys(dias)), [dias]);
  const abiertos = useMemo(() => new Set(listaAbiertos), [listaAbiertos]);
  const router = useRouter();
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(solicitar, {});
  const [locales, setLocales] = useState<Partial<Record<string, string>> | null>(null);
  const [centro, setCentro] = useState('');
  const [tipo, setTipo] = useState('');
  const errores = locales ?? estado.errores ?? SIN_ERRORES;
  const v = estado.valores;

  useEffect(() => {
    if (estado.errores?.desde === MENSAJES.choque) router.refresh();
  }, [estado, router]);

  useEffect(() => {
    document.querySelector('#fsol .error')?.closest('fieldset, .form-error')?.scrollIntoView({ block: 'start' });
  }, [errores]);

  function comprobar(e: FormEvent<HTMLFormElement>) {
    const r = validarSolicitud(datosDeFormulario(new FormData(e.currentTarget)), { hoy, bloqueados, abiertos });
    if (r.ok) return setLocales(null);
    e.preventDefault();
    setLocales(r.errores);
  }

  const err = (k: string) => errores[k] && <span className="error" id={`e-${k}`}>{errores[k]}</span>;
  const campo = (k: string) => ({ name: k, 'aria-invalid': !!errores[k], 'aria-describedby': errores[k] ? `e-${k}` : undefined });

  return (
    <form id="fsol" action={accion} onSubmit={comprobar} noValidate aria-label={`Solicitar ${casa}`}>
      <fieldset className="bloque" aria-describedby={errores.desde ? 'e-desde' : undefined}>
        <legend>Fechas</legend>
        <SelectorFechas dias={dias} bloqueados={bloqueados} abiertos={abiertos} hoy={hoy} error={errores.desde} desde={desde} />
      </fieldset>
      <fieldset className="bloque">
        <legend>Centro</legend>
        <label className="campo">
          <span>Nombre del centro</span>
          <select {...campo('centro')} value={centro} onChange={(e) => setCentro(e.target.value)}>
            <option value="">Elige tu centro</option>
            {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            <option value="otro">Otro…</option>
          </select>
          {err('centro')}
        </label>
        {centro === 'otro' && (
          <label className="campo">
            <span>¿Qué centro?</span>
            <input {...campo('centroOtro')} defaultValue={v?.centroOtro} autoComplete="organization" required />
            {err('centroOtro')}
          </label>
        )}
      </fieldset>
      <fieldset className="bloque" aria-describedby={errores.tipo ? 'e-tipo' : undefined}>
        <legend>Tipo de actividad</legend>
        <div className="opciones">
          {[...TIPOS, 'otro'].map((t) => (
            <label key={t} className="opcion">
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} />
              <span>{t === 'otro' ? 'Otro' : t}</span>
            </label>
          ))}
        </div>
        {err('tipo')}
        {tipo === 'otro' && (
          <label className="campo">
            <span>¿Qué actividad?</span>
            <input {...campo('tipoOtro')} defaultValue={v?.tipoOtro} required />
            {err('tipoOtro')}
          </label>
        )}
      </fieldset>
      <fieldset className="bloque">
        <legend>Persona de contacto</legend>
        <label className="campo">
          <span>Nombre y apellidos</span>
          <input {...campo('nombre')} defaultValue={v?.nombre} autoComplete="name" required />
          {err('nombre')}
        </label>
        <label className="campo">
          <span>Correo</span>
          <input {...campo('email')} type="email" inputMode="email" defaultValue={v?.email} autoComplete="email" required />
          {err('email')}
        </label>
      </fieldset>
      <div className="sr-only" aria-hidden="true">
        <label>No rellenes este campo <input name="campo_extra" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
      </div>
      <input type="hidden" name="casaSlug" value={slug} />
      {errores.form && <p className="error form-error" role="alert">{errores.form}</p>}
      <button className="btn btn-pri btn-ancho" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
    </form>
  );
}
