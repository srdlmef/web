'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { casaPorSlug, centrosActivos, diasBloqueados } from '@/lib/consultas';
import { diasAbiertos } from '@/lib/disponibilidad';
import { hoyMadrid } from '@/lib/fechas';
import { permitirSolicitud } from '@/lib/limite';
import { crearSolicitud } from '@/lib/reservas';
import { datosDeFormulario, MENSAJES, validarSolicitud } from '@/lib/validacion';

export type EstadoFormulario = { errores?: Partial<Record<string, string>>; valores?: Record<string, string> };

export async function solicitar(_prev: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (fd.get('campo_extra')) redirect('/solicitud-enviada');
  const valores = datosDeFormulario(fd);
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0].trim() || h.get('x-real-ip')?.trim();
  if (ip && !(await permitirSolicitud(ip))) return { errores: { form: MENSAJES.limite }, valores };

  const casa = await casaPorSlug(valores.casaSlug);
  if (!casa?.solicitable) return { errores: { form: 'Esta casa no se puede solicitar.' }, valores };
  const hoy = hoyMadrid();
  const [bloqueados, abiertos] = await Promise.all([diasBloqueados(casa.id, hoy), diasAbiertos(casa.id, hoy)]);
  const v = validarSolicitud(valores, { hoy, bloqueados: new Set(bloqueados), abiertos: new Set(abiertos) });
  if (!v.ok) {
    // the client already checked these days, so a server-side clash means someone took them meanwhile
    if (v.errores.desde === MENSAJES.ocupado) v.errores.desde = MENSAJES.choque;
    return { errores: v.errores, valores };
  }
  if (v.valor.centroId !== null && !(await centrosActivos()).some((c) => c.id === v.valor.centroId)) {
    return { errores: { centro: MENSAJES.centro }, valores };
  }

  const r = await crearSolicitud(v.valor);
  if (!r.ok) return { errores: r.error === 'choque' ? { desde: MENSAJES.choque } : { form: 'Esta casa no se puede solicitar.' }, valores };
  redirect(`/solicitud-enviada?id=${r.id}`);
}
