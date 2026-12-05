import { redirect } from 'next/navigation';
import { auth } from '@/auth';

export function esAdmin(email: string | null | undefined, lista = process.env.ADMIN_EMAILS): boolean {
  if (!email || !lista) return false;
  const e = email.trim().toLowerCase();
  return lista.split(',').some((x) => x.trim().toLowerCase() === e);
}

export const destinoPanel = (v: unknown) =>
  typeof v === 'string' && /^\/panel(\/[a-z0-9-]+)*$/.test(v) && !/^\/panel\/entrar(\/|$)/.test(v) ? v : '/panel';

export async function emailAdmin(): Promise<string | null> {
  if (process.env.NODE_ENV === 'development' && process.env.DEV_SKIP_LOGIN === 'true') return process.env.ADMIN_EMAILS?.split(',')[0].trim() || 'dev@localhost';
  const email = (await auth())?.user?.email;
  return esAdmin(email) ? email! : null;
}

export async function requireAdmin(desde = '/panel'): Promise<string> {
  const email = await emailAdmin();
  if (!email) redirect(`/panel/entrar?desde=${encodeURIComponent(desde)}`);
  return email;
}

export const leerId = (v: unknown) => (typeof v === 'string' && /^[1-9]\d{0,8}$/.test(v) ? Number(v) : null);

export const desdeSolicitud = (id: number | null) => (id ? `/panel/solicitudes/${id}` : '/panel');
