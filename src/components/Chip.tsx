import type { CSSProperties } from 'react';
import type { CasaResumen } from '@/lib/consultas';

export function Chip({ casa }: { casa: Pick<CasaResumen, 'codigo' | 'color'> | null }) {
  if (!casa) return <span className="linea linea-sr" aria-hidden="true">SR</span>;
  return <span className="linea" style={{ '--c': casa.color } as CSSProperties} aria-hidden="true">{casa.codigo}</span>;
}
