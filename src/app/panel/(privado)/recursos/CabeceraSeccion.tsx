'use client';

import { useState } from 'react';
import type { CategoriaRecurso } from '@/db/esquema';
import { FormularioCategoria } from './FormularioCategoria';

export function CabeceraSeccion({ categoria, children }: { categoria: CategoriaRecurso; children: React.ReactNode }) {
  const [editando, setEditando] = useState(false);
  if (editando) return <FormularioCategoria categoria={categoria} alTerminar={() => setEditando(false)} />;
  return (
    <div className="sec-cab">
      <h3>{categoria.nombre}</h3>
      <button type="button" className="btn-icono" aria-label={`Renombrar la sección ${categoria.nombre}`} title="Renombrar" onClick={() => setEditando(true)}>
        <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>
      </button>
      {children}
    </div>
  );
}
