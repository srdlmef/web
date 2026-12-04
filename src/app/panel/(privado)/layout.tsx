import type { Metadata } from 'next';
import { signOut } from '@/auth';
import { NavegacionPanel } from '@/components/NavegacionPanel';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Panel · San Rafael MEF', robots: { index: false } };

async function salir() {
  'use server';
  await signOut({ redirectTo: '/panel/entrar' });
}

export default async function LayoutPanel({ children }: LayoutProps<'/panel'>) {
  const email = await requireAdmin();
  return (
    <>
      <div className="cab cab-panel">
        <h1>Panel</h1>
        <div className="sub">
          Sesión: {email} · <form action={salir} className="en-linea"><button type="submit" className="enlace">Salir</button></form>
        </div>
      </div>
      <NavegacionPanel />
      <div className="pcuerpo">{children}</div>
    </>
  );
}
