import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { notFound } from 'next/navigation';
import { TarjetaSolicitud } from '@/components/TarjetaSolicitud';
import { desdeSolicitud, leerId, requireAdmin } from '@/lib/admin';
import { solicitudPanel } from '@/lib/consultas';

export const dynamic = 'force-dynamic';

export default async function Solicitud({ params }: PageProps<'/panel/solicitudes/[id]'>) {
  const id = leerId((await params).id);
  await requireAdmin(desdeSolicitud(id));
  const s = id === null ? null : await solicitudPanel(id);
  if (!s) notFound();
  return (
    <>
      <p><Link href="/panel">Todas las solicitudes<Pendiente /></Link></p>
      <ul className="sols"><TarjetaSolicitud s={s} /></ul>
    </>
  );
}
