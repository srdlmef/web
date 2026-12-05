import type { Metadata } from 'next';
import { MarcoPanel } from '@/components/MarcoPanel';
import { desdeSolicitud, leerId, requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Solicitud · San Rafael MEF', robots: { index: false } };

// outside (privado) because only a layout at this level gets the id needed to return here after login
export default async function LayoutSolicitud({ children, params }: LayoutProps<'/panel/solicitudes/[id]'>) {
  const email = await requireAdmin(desdeSolicitud(leerId((await params).id)));
  return <MarcoPanel email={email}>{children}</MarcoPanel>;
}
