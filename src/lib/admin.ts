import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export function esAdmin(email: string | null | undefined, lista = process.env.ADMIN_EMAILS): boolean {
  if (!email || !lista) return false;
  const e = email.trim().toLowerCase();
  return lista.split(',').some((x) => x.trim().toLowerCase() === e);
}

export async function requireAdmin(): Promise<string> {
  const email = (await auth())?.user?.email;
  if (!esAdmin(email)) redirect('/panel/entrar');
  return email!;
}

export const leerId = (v: unknown) => (typeof v === 'string' && /^[1-9]\d{0,8}$/.test(v) ? Number(v) : null);
