'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { casaPorSlug, centrosActivos, diasBloqueados } from '@/lib/consultas';
import { hoyMadrid } from '@/lib/fechas';
import { permitirSolicitud } from '@/lib/limite';
import { crearSolicitud } from '@/lib/reservas';
import { datosDeFormulario, MENSAJES, validarSolicitud } from '@/lib/validacion';

export type EstadoFormulario = { errores?: Partial<Record<string, string>>; valores?: Record<string, string> };

export async function solicitar(_prev: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (fd.get('web')) redirect('/solicitud-enviada');
  const valores = datosDeFormulario(fd);
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() ?? '';
  if (!(await permitirSolicitud(ip))) return { errores: { form: MENSAJES.limite }, valores };

  const casa = await casaPorSlug(valores.casaSlug);
  if (!casa?.solicitable) return { errores: { form: 'Esta casa no se puede solicitar.' }, valores };
  const hoy = hoyMadrid();
  const v = validarSolicitud(valores, { hoy, bloqueados: new Set(await diasBloqueados(casa.id, hoy)) });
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
