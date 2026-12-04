import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';
import { Pez } from '@/components/Pez';
import { destinoPanel, esAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Entrar · San Rafael MEF', robots: { index: false } };

async function entrar(fd: FormData) {
  'use server';
  await signIn('google', { redirectTo: destinoPanel(fd.get('desde')) });
}

export default async function Entrar({ searchParams }: PageProps<'/panel/entrar'>) {
  const { error, desde } = await searchParams;
  const destino = destinoPanel(desde);
  if (esAdmin((await auth())?.user?.email)) redirect(destino);
  return (
    <div className="login">
      <span className="login-pez"><Pez /></span>
      <h1>Panel de la delegación</h1>
      <p>Solo puede entrar la cuenta de la delegación.</p>
      {error && (
        <p className="error" role="alert">
          {error === 'AccessDenied' ? 'Esta cuenta no tiene acceso.' : 'No se ha podido entrar. Vuelve a intentarlo.'}
        </p>
      )}
      <form action={entrar}>
        <input type="hidden" name="desde" value={destino} />
        <button type="submit" className="btn btn-google">
          <svg viewBox="0 0 24 24" className="ico g" aria-hidden="true"><path d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4" stroke="none" /><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" stroke="none" /><path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#FBBC05" stroke="none" /><path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z" fill="#EA4335" stroke="none" /></svg>
          Entrar con Google
        </button>
      </form>
    </div>
  );
}
