'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';

export function BuscadorRecursos({ q, categoria }: { q: string; categoria: number }) {
  const router = useRouter();
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);

  function cambiar(valor: string) {
    clearTimeout(t.current);
    t.current = setTimeout(() => {
      const s = new URLSearchParams();
      if (valor.trim()) s.set('q', valor.trim());
      if (categoria) s.set('categoria', String(categoria));
      router.replace(s.size ? `/recursos?${s}` : '/recursos', { scroll: false });
    }, 250);
  }

  return (
    <input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Buscar: círculos, novelas, vídeo…" onChange={(e) => cambiar(e.target.value)} />
  );
}
