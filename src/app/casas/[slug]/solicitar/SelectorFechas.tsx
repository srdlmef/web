'use client';

import { useMemo, useState } from 'react';
import { MesGrid, type EstadoDia } from '@/components/MesGrid';
import { diasEntre, fmtLargo, fmtMes, mesSiguiente, rangoLibre, sumarDias } from '@/lib/fechas';
import { MENSAJES } from '@/lib/validacion';

type Props = { bloqueados: string[]; hoy: string; error?: string };

export function SelectorFechas({ bloqueados, hoy, error }: Props) {
  const actual = hoy.slice(0, 7);
  const [mes, setMes] = useState(actual);
  const [sel, setSel] = useState<{ a: string; b?: string } | null>(null);
  const [aviso, setAviso] = useState('');
  const bloq = useMemo(() => new Set(bloqueados), [bloqueados]);
  const dias = useMemo(() => Object.fromEntries(bloqueados.map((d): [string, EstadoDia] => [d, 'ocupado'])), [bloqueados]);
  const vigente = sel && rangoLibre(sel.a, sel.b ?? sel.a, bloq) ? sel : null;

  function elegir(d: string) {
    setAviso('');
    if (!vigente || vigente.b || d < vigente.a) setSel({ a: d });
    else if (d > sumarDias(vigente.a, 30)) setAviso(MENSAJES.largo);
    else if (!rangoLibre(vigente.a, d, bloq)) setAviso(MENSAJES.ocupado);
    else setSel({ a: vigente.a, b: d });
  }

  const n = vigente?.b ? diasEntre(vigente.a, vigente.b).length : 0;
  const resumen = vigente?.b
    ? `Del ${fmtLargo(vigente.a)} al ${fmtLargo(vigente.b)} · ${n} ${n === 1 ? 'día' : 'días'}`
    : vigente ? `Empieza el ${fmtLargo(vigente.a)}. Ahora toca el último día (o el mismo, si es un solo día).` : 'Toca el primer día y luego el último.';

  const nav = (
    <div className="mes-nav">
      <button type="button" className="btn-ico" aria-label="Mes anterior" disabled={mes <= actual} onClick={() => setMes(mesSiguiente(mes, -1))}>‹</button>
      <strong>{fmtMes(mes)}</strong>
      <button type="button" className="btn-ico" aria-label="Mes siguiente" onClick={() => setMes(mesSiguiente(mes, 1))}>›</button>
    </div>
  );

  return (
    <>
      <MesGrid mes={mes} dias={dias} hoy={hoy} seleccion={vigente ?? undefined} onDia={elegir} nav={nav} />
      <input type="hidden" name="desde" value={vigente?.a ?? ''} />
      <input type="hidden" name="hasta" value={vigente?.b ?? ''} />
      <p className={`rango${vigente?.b ? ' rango-ok' : ''}`} aria-live="polite">{resumen}</p>
      {aviso && <p className="error" role="alert">{aviso}</p>}
      {error && <p className="error" id="e-desde" role="alert">{error}</p>}
    </>
  );
}
