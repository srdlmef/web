import nodemailer from 'nodemailer';
import { and, eq, gte, lt, asc } from 'drizzle-orm';
import { db } from '@/db';
import { casas, centros, reservas, type EstadoReserva } from '@/db/esquema';
import { fmtLargo, fmtRango } from '@/lib/fechas';

export type EventoCorreo = 'recibida' | 'aprobada' | 'denegada' | 'cancelada' | 'modificada';
export type DatosCorreo = {
  id: number; casa: string; desde: string; hasta: string; tipoActividad: string; centro: string;
  contactoNombre: string; contactoEmail: string; motivo: string | null;
};
type Mensaje = { to: string; subject: string; text: string };

export const buzonFalso: Mensaje[] = [];

const detalle = (d: DatosCorreo) =>
  [
    `Casa: ${d.casa}`,
    d.desde === d.hasta ? `Fecha: ${fmtLargo(d.desde)}` : `Fechas: del ${fmtLargo(d.desde)} al ${fmtLargo(d.hasta)}`,
    `Tipo de actividad: ${d.tipoActividad}`,
    `Centro: ${d.centro}`,
    ...(d.motivo ? [`Motivo: ${d.motivo}`] : []),
  ].join('\n');

export function plantillas(evento: EventoCorreo, d: DatosCorreo, appUrl: string, buzon: string): Mensaje[] {
  const rango = `${d.casa}, ${fmtRango(d.desde, d.hasta)}`;
  const hola = `Hola ${d.contactoNombre},\n\n`;
  const firma = '\n\nSan Rafael MEF';
  const a = d.contactoEmail;
  switch (evento) {
    case 'recibida':
      return [
        {
          to: a,
          subject: `Hemos recibido tu solicitud de ${d.casa}`,
          text: `${hola}Hemos recibido tu solicitud. La responsable la revisará y te confirmará la reserva por correo.\n\n${detalle(d)}${firma}`,
        },
        {
          to: buzon,
          subject: `Nueva solicitud: ${rango}`,
          text: `${d.contactoNombre} (${d.contactoEmail}) ha enviado una solicitud.\n\n${detalle(d)}\n\nResponder: ${appUrl}/panel/solicitudes/${d.id}`,
        },
      ];
    case 'aprobada':
      return [{ to: a, subject: `Solicitud aprobada: ${rango}`, text: `${hola}Tu solicitud ha sido aprobada.\n\n${detalle(d)}${firma}` }];
    case 'denegada':
      return [{ to: a, subject: `Solicitud denegada: ${rango}`, text: `${hola}Lamentamos comunicarte que tu solicitud ha sido denegada.\n\n${detalle(d)}${firma}` }];
    case 'modificada':
      return [{ to: a, subject: `Tu solicitud ha sido modificada: ${rango}`, text: `${hola}Hemos modificado los datos de tu solicitud. Estos son los datos actuales:\n\n${detalle(d)}${firma}` }];
    case 'cancelada':
      return [{ to: a, subject: `Reserva cancelada: ${rango}`, text: `${hola}Tu reserva ha sido cancelada.\n\n${detalle(d)}${firma}` }];
  }
}

export const eventoDeEstado = (estado: EstadoReserva): EventoCorreo => (estado === 'pendiente' ? 'recibida' : estado);

async function transportar(mensajes: Mensaje[]) {
  const modo = process.env.MAIL_TRANSPORT;
  if (modo === 'roto') throw new Error('Transporte de correo roto');
  if (modo === 'fake') {
    buzonFalso.push(...mensajes);
    return;
  }
  const user = process.env.GMAIL_USER;
  const t = nodemailer.createTransport({
    service: 'gmail', auth: { user, pass: process.env.GMAIL_APP_PASSWORD },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 10_000,
  });
  const from = `San Rafael MEF <${user}>`;
  for (const m of mensajes) await t.sendMail({ from, replyTo: from, ...m });
}

const faltan = () => ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'APP_URL'].filter((k) => !process.env[k]);

export async function enviarCorreos(reservaId: number, evento: EventoCorreo): Promise<boolean> {
  let ok = false;
  try {
    if (process.env.MAIL_TRANSPORT === 'smtp' && faltan().length) console.error('Correo mal configurado, faltan', faltan().join(', '));
    await db.update(reservas).set({ correoPendiente: true }).where(eq(reservas.id, reservaId));
    const [r] = await db
      .select({ r: reservas, casa: casas.nombre, centro: centros.nombre })
      .from(reservas)
      .innerJoin(casas, eq(casas.id, reservas.casaId))
      .leftJoin(centros, eq(centros.id, reservas.centroId))
      .where(eq(reservas.id, reservaId));
    if (!r) return false;
    await transportar(plantillas(evento, {
      id: r.r.id, casa: r.casa, desde: r.r.desde, hasta: r.r.hasta, tipoActividad: r.r.tipoActividad,
      centro: r.centro ?? r.r.centroOtro ?? '', contactoNombre: r.r.contactoNombre ?? '',
      contactoEmail: r.r.contactoEmail ?? '', motivo: r.r.motivo,
    }, process.env.APP_URL ?? '', process.env.GMAIL_USER ?? ''));
    ok = true;
  } catch (e) {
    console.error('Correo fallido', reservaId, evento, e);
    ok = false;
  }
  try {
    await db.update(reservas).set({ correoPendiente: !ok }).where(eq(reservas.id, reservaId));
  } catch {
    return false;
  }
  return ok;
}

export async function enviarRecordatorio(hoy: string): Promise<number> {
  const filas = await db
    .select({ id: reservas.id, casa: casas.nombre, desde: reservas.desde, hasta: reservas.hasta, creada: reservas.creada })
    .from(reservas)
    .innerJoin(casas, eq(casas.id, reservas.casaId))
    .where(and(
      eq(reservas.estado, 'pendiente'),
      lt(reservas.creada, new Date(Date.now() - 3 * 86400000)),
      gte(reservas.hasta, hoy),
    ))
    .orderBy(asc(reservas.creada));
  if (!filas.length) return 0;
  const appUrl = process.env.APP_URL ?? '';
  const lista = filas.map((f) => `- ${f.casa}, ${fmtRango(f.desde, f.hasta)}: ${appUrl}/panel/solicitudes/${f.id}`).join('\n');
  await transportar([{
    to: process.env.GMAIL_USER ?? '',
    subject: `Solicitudes pendientes de respuesta (${filas.length})`,
    text: `Estas solicitudes llevan más de 3 días sin respuesta:\n\n${lista}`,
  }]);
  return filas.length;
}
