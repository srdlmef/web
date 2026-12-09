import type { ReactNode } from 'react';
import { signOut } from '@/auth';
import { AvisosProvider } from '@/components/Avisos';
import { NavegacionPanel } from '@/components/NavegacionPanel';

async function salir() {
  'use server';
  await signOut({ redirectTo: '/panel/entrar' });
}

export function MarcoPanel({ email, children }: { email: string; children: ReactNode }) {
  return (
    <AvisosProvider>
      <div className="cab cab-panel">
        <h1>Panel</h1>
        <div className="sub">
          Sesión: {email} · <form action={salir} className="en-linea"><button type="submit" className="enlace">Salir</button></form>
        </div>
      </div>
      <NavegacionPanel />
      <div className="pcuerpo">{children}</div>
    </AvisosProvider>
  );
}
