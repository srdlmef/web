'use client';

import { useActionState, useEffect, useState } from 'react';
import { conAviso, useAvisar } from '@/components/Avisos';
import { MesGrid } from '@/components/MesGrid';
import { diasDelRango, fmtMes, mesSiguiente, type FiltroDias } from '@/lib/fechas';
import type { EstadoForm } from '@/lib/formularios';
import { guardarDisponibilidadAccion } from './acciones';

type Props = { id: number; hoy: string; abiertos: string[] };

export function EditorDisponibilidad({ id, hoy, abiertos: guardados }: Props) {
  const avisar = useAvisar();
  const actual = hoy.slice(0, 7);
  const [mes, setMes] = useState(actual);
  const [inicial, setInicial] = useState(() => new Set(guardados));
  const [abiertos, setAbiertos] = useState(() => new Set(guardados));
  const [accionRango, setAccionRango] = useState<'abrir' | 'cerrar'>('abrir');
  const [filtro, setFiltro] = useState<FiltroDias>('finde');
  const [desde, setDesde] = useState(hoy);
  const [hasta, setHasta] = useState('');
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(conAviso(avisar, async (p, fd) => {
    const r = await guardarDisponibilidadAccion(p, fd);
    if (r.ok) {
      const lista = (k: string) => String(fd.get(k) ?? '').split(',').filter(Boolean);
      setInicial((prev) => new Set([...[...prev].filter((d) => !lista('cerrar').includes(d)), ...lista('abrir')]));
    }
    return r;
  }, 'Disponibilidad guardada'), {});

  const abrir = [...abiertos].filter((d) => !inicial.has(d)).sort();
  const cerrar = [...inicial].filter((d) => !abiertos.has(d)).sort();
  const cambios = abrir.length + cerrar.length;

  useEffect(() => {
    if (!cambios) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    // beforeunload does not fire on client-side <Link> navigation
    const enlace = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('a[href]')) return;
      if (confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('beforeunload', aviso);
    document.addEventListener('click', enlace, true);
    return () => {
      window.removeEventListener('beforeunload', aviso);
      document.removeEventListener('click', enlace, true);
    };
  }, [cambios]);

  const cambiar = (dias: string[], abrirlos: boolean) => setAbiertos((prev) => {
    const s = new Set(prev);
    for (const d of dias) if (abrirlos) s.add(d); else s.delete(d);
    return s;
  });

  const nav = (
    <div className="mes-nav">
      <button type="button" className="btn-ico" aria-label="Mes anterior" disabled={mes <= actual} onClick={() => setMes(mesSiguiente(mes, -1))}>‹</button>
      <strong>{fmtMes(mes)}</strong>
      <button type="button" className="btn-ico" aria-label="Mes siguiente" onClick={() => setMes(mesSiguiente(mes, 1))}>›</button>
    </div>
  );

  return (
    <form action={accion} className="form-panel">
      <MesGrid mes={mes} dias={{}} hoy={hoy} abiertos={abiertos} editable nav={nav} onDia={(d) => cambiar([d], !abiertos.has(d))} />
      <fieldset className="bloque">
        <legend>Cambiar varios días a la vez</legend>
        <label className="campo"><span>Acción</span>
          <select value={accionRango} onChange={(e) => setAccionRango(e.target.value as 'abrir' | 'cerrar')}>
            <option value="abrir">Marcar como disponibles</option>
            <option value="cerrar">Marcar como no disponibles</option>
          </select>
        </label>
        <label className="campo"><span>Qué días</span>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value as FiltroDias)}>
            <option value="todos">Todos los días</option>
            <option value="finde">Fines de semana (vie–dom)</option>
            <option value="entre">Entre semana (lun–jue)</option>
          </select>
        </label>
        <label className="campo"><span>Desde</span><input type="date" min={hoy} value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
        <label className="campo"><span>Hasta</span><input type="date" min={desde || hoy} value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        <button type="button" className="btn" disabled={!desde || !hasta || hasta < desde}
          onClick={() => cambiar(diasDelRango(desde < hoy ? hoy : desde, hasta, filtro), accionRango === 'abrir')}>Aplicar</button>
      </fieldset>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="abrir" value={abrir.join(',')} />
      <input type="hidden" name="cerrar" value={cerrar.join(',')} />
      <div className="sol-acc">
        {estado.errores?.form && <p className="error" role="alert">{estado.errores.form}</p>}
        <span className="nota" aria-live="polite">{cambios ? `${cambios} ${cambios === 1 ? 'cambio' : 'cambios'} sin guardar` : 'Sin cambios'}</span>
        <button className="btn btn-pri" disabled={enviando || !cambios}>Guardar cambios</button>
      </div>
    </form>
  );
}
