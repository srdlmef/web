import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';

export const ICONO = {
  editar: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  disponibilidad: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',
  mostrar: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  ocultar: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 4l16 16',
  borrar: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  subir: 'M12 19V5M6 11l6-6 6 6',
  bajar: 'M12 5v14M6 13l6 6 6-6',
  activar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12.5l3 3 5-6',
  desactivar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8',
};

export const Ico = ({ d }: { d: string }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export function EnlaceIcono({ href, etiqueta, d }: { href: string; etiqueta: string; d: string }) {
  return <Link className="btn-icono" href={href} scroll={false} aria-label={etiqueta} title={etiqueta}><Ico d={d} /><Pendiente /></Link>;
}
