'use server';

import { revalidatePath } from 'next/cache';
import { leerId, requireAdmin } from '@/lib/admin';
import { aceptar, cancelar, denegar, reenviar, type Resultado } from '@/lib/reservas';

export type EstadoAccion = { error?: string };

const motivoDe = (fd: FormData) => String(fd.get('motivo') ?? '').trim().slice(0, 1000);

function revalidar() {
  revalidatePath('/panel');
  revalidatePath('/');
}

async function ejecutar(fd: FormData, op: (id: number) => Promise<Resultado>, noVale: string): Promise<EstadoAccion> {
  const id = leerId(fd.get('id'));
  if (id === null) return { error: 'Esta solicitud no existe.' };
  const r = await op(id);
  revalidar();
  if (r.ok) return {};
  return { error: r.error === 'no-existe' ? 'Esta solicitud no existe.' : noVale };
}

export async function aceptarAccion(fd: FormData): Promise<EstadoAccion> {
  await requireAdmin();
  return ejecutar(fd, aceptar, 'Esta solicitud ya no está pendiente.');
}

export async function denegarAccion(fd: FormData): Promise<EstadoAccion> {
  await requireAdmin();
  const motivo = motivoDe(fd);
  if (!motivo) return { error: 'Escribe el motivo.' };
  return ejecutar(fd, (id) => denegar(id, motivo), 'Esta solicitud ya no está pendiente.');
}

export async function cancelarAccion(fd: FormData): Promise<EstadoAccion> {
  await requireAdmin();
  const motivo = motivoDe(fd);
  if (!motivo) return { error: 'Escribe el motivo.' };
  return ejecutar(fd, (id) => cancelar(id, motivo), 'Esta reserva no se puede cancelar.');
}

export async function reenviarAccion(fd: FormData): Promise<EstadoAccion> {
  await requireAdmin();
  const id = leerId(fd.get('id'));
  if (id === null) return { error: 'Esta solicitud no existe.' };
  const ok = await reenviar(id);
  revalidar();
  return ok ? {} : { error: 'No se ha podido reenviar el correo.' };
}
