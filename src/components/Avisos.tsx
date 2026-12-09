'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { EstadoForm } from '@/lib/formularios';

export type TipoAviso = 'ok' | 'aviso' | 'error';
type Aviso = { id: number; texto: string; tipo: TipoAviso };
type Avisar = (texto: string, tipo?: TipoAviso) => void;

const Contexto = createContext<Avisar>(() => {});

export const useAvisar = () => useContext(Contexto);

export function conAviso(avisar: Avisar, accion: (p: EstadoForm, fd: FormData) => Promise<EstadoForm>, textoOk: string) {
  return async (previo: EstadoForm, fd: FormData) => {
    const r = await accion(previo, fd);
    if (r.aviso) avisar(r.aviso, 'aviso');
    else if (r.ok) avisar(textoOk);
    return r;
  };
}

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Aviso[]>([]);
  const siguiente = useRef(0);
  const quitar = useCallback((id: number) => setLista((l) => l.filter((a) => a.id !== id)), []);
  const avisar = useCallback<Avisar>((texto, tipo = 'ok') => {
    const id = ++siguiente.current;
    setLista((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => quitar(id), tipo === 'ok' ? 4000 : 8000);
  }, [quitar]);

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div className="avisos" role="region" aria-label="Avisos" aria-live="polite">
        {lista.map((a) => (
          <button key={a.id} type="button" className={`aviso aviso-${a.tipo}`} role={a.tipo === 'ok' ? 'status' : 'alert'} onClick={() => quitar(a.id)}>
            {a.texto}
          </button>
        ))}
      </div>
    </Contexto.Provider>
  );
}
