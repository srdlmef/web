import Link from 'next/link';
import { Chip } from '@/components/Chip';
import { Pendiente } from '@/components/Pendiente';
import { SelloFecha } from '@/components/SelloFecha';
import type { EventoPublico } from '@/lib/consultas';
import { fmtLargo } from '@/lib/fechas';

export function FilaEvento({ e }: { e: EventoPublico }) {
  return (
    <li className={e.casa ? 'ev' : 'ev ev-sin-casa'}>
      <SelloFecha desde={e.desde} hasta={e.hasta} pendiente={e.pendiente} delegacion={e.delegacion} tipo={e.tipo === 'reserva' ? e.titulo : undefined} />
      <span className="ev-cuerpo">
        <span className="ev-tit">{e.titulo}</span>
        {(e.casa || e.lugar || e.detalle) && (
          <span className="ev-meta">
            {e.casa && <Chip casa={e.casa} />} {e.casa ? <Link href={`/casas/${e.casa.slug}`}>{e.lugar}<Pendiente /></Link> : e.lugar}
            {e.detalle && ` · ${e.detalle}`}
          </span>
        )}
        {e.descripcion && <span className="ev-meta saltos">{e.descripcion}</span>}
        {e.enlace && <span className="ev-meta"><a href={e.enlace} target="_blank" rel="noopener">Más información</a></span>}
      </span>
      {e.pendiente ? <span className="tag tag-pend">Pendiente</span> : e.delegacion && <span className="tag tag-dlg">Delegación</span>}
      <span className="sr-only">{fmtLargo(e.desde)}{e.desde !== e.hasta && ` a ${fmtLargo(e.hasta)}`}</span>
    </li>
  );
}
