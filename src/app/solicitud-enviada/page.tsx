import type { Metadata } from 'next';
import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { Pez } from '@/components/Pez';
import { solicitudEnviada } from '@/lib/consultas';
import { fmtLargo, fmtRango } from '@/lib/fechas';

export const metadata: Metadata = { title: 'Solicitud enviada' };
export const dynamic = 'force-dynamic';

export default async function SolicitudEnviada({ searchParams }: PageProps<'/solicitud-enviada'>) {
  const { id } = await searchParams;
  const s = typeof id === 'string' && /^[1-9]\d{0,8}$/.test(id) ? await solicitudEnviada(Number(id)) : null;

  return (
    <div className="hecho">
      <div className="sello-grande" aria-hidden="true">
        <Pez /><span>Solicitada</span>{s && <small>{fmtRango(s.desde, s.hasta)}</small>}
      </div>
      <h1>Solicitud enviada</h1>
      {s && <p>Has pedido <strong>{s.casa}</strong> {s.desde === s.hasta ? `el ${fmtLargo(s.desde)}` : `del ${fmtLargo(s.desde)} al ${fmtLargo(s.hasta)}`}. Las fechas ya aparecen como pendientes.</p>}
      <p>Te llegará un correo de confirmación. Cuando la responsable la acepte o la deniegue, recibirás otro.</p>
      <div className="accion">
        {s ? <Link className="btn" href={`/casas/${s.slug}`}>Ver {s.casa}<Pendiente /></Link> : <Link className="btn" href="/casas">Ver casas<Pendiente /></Link>}
      </div>
    </div>
  );
}
