import { z } from 'zod';
import { esFechaValida, rangoAbierto, rangoLibre, sumarDias, TIPOS } from './fechas';

export type DatosSolicitud = {
  casaSlug: string;
  desde: string;
  hasta: string;
  centro: string;
  centroOtro?: string;
  tipo: string;
  tipoOtro?: string;
  nombre: string;
  email: string;
};

export type SolicitudValida = {
  casaSlug: string;
  desde: string;
  hasta: string;
  centroId: number | null;
  centroOtro: string | null;
  tipoActividad: string;
  contactoNombre: string;
  contactoEmail: string;
};

export const MENSAJES = {
  fechas: 'Elige las fechas.',
  centro: 'Elige tu centro, o «Otro».',
  tipo: 'Elige el tipo de actividad.',
  pasado: 'No se pueden pedir días pasados.',
  ocupado: 'Esas fechas cruzan días ocupados o pendientes.',
  cerrado: 'Esas fechas incluyen días en que la casa no está disponible.',
  choque: 'Alguien acaba de pedir esas fechas; elige otras.',
  centroOtro: 'Escribe el nombre del centro.',
  tipoOtro: 'Escribe qué tipo de actividad es.',
  nombre: 'Escribe tu nombre y apellidos.',
  email: 'Escribe un correo válido.',
  largo: 'Elige como mucho 31 días.',
  limite: 'Has enviado demasiadas solicitudes. Prueba dentro de una hora.',
} as const;

const fecha = z
  .string()
  .trim()
  .refine(esFechaValida, MENSAJES.fechas);
const texto = z.string().trim();

const esquema = z
  .object({
    casaSlug: texto.min(1),
    desde: fecha,
    hasta: fecha,
    centro: texto.regex(/^(\d+|otro)$/, MENSAJES.centro),
    centroOtro: texto.optional(),
    tipo: texto.refine((t) => t === 'otro' || (TIPOS as readonly string[]).includes(t), MENSAJES.tipo),
    tipoOtro: texto.optional(),
    nombre: texto.min(1, MENSAJES.nombre),
    email: texto.pipe(z.email(MENSAJES.email)),
  })
  .superRefine((d, ctx) => {
    if (d.centro === 'otro' && !d.centroOtro) ctx.addIssue({ code: 'custom', path: ['centroOtro'], message: MENSAJES.centroOtro });
    if (d.tipo === 'otro' && !d.tipoOtro) ctx.addIssue({ code: 'custom', path: ['tipoOtro'], message: MENSAJES.tipoOtro });
  });

type Errores = Partial<Record<keyof DatosSolicitud, string>>;

export function validarSolicitud(
  d: DatosSolicitud,
  ctx: { hoy: string; bloqueados: Set<string>; abiertos: Set<string> },
): { ok: true; valor: SolicitudValida } | { ok: false; errores: Errores } {
  const r = esquema.safeParse(d);
  const errores: Errores = {};
  if (!r.success) {
    for (const i of r.error.issues) {
      const k = (i.path[0] === 'hasta' ? 'desde' : i.path[0]) as keyof DatosSolicitud;
      errores[k] ??= i.message;
    }
  }
  if (!errores.desde && r.success) {
    const { desde, hasta } = r.data;
    if (hasta < desde) errores.desde = MENSAJES.fechas;
    else if (desde < ctx.hoy) errores.desde = MENSAJES.pasado;
    else if (hasta > sumarDias(desde, 30)) errores.desde = MENSAJES.largo;
    else if (!rangoLibre(desde, hasta, ctx.bloqueados)) errores.desde = MENSAJES.ocupado;
    else if (!rangoAbierto(desde, hasta, ctx.abiertos)) errores.desde = MENSAJES.cerrado;
  }
  if (!r.success || Object.keys(errores).length) return { ok: false, errores };
  const v = r.data;
  return {
    ok: true,
    valor: {
      casaSlug: v.casaSlug,
      desde: v.desde,
      hasta: v.hasta,
      centroId: v.centro === 'otro' ? null : Number(v.centro),
      centroOtro: v.centro === 'otro' ? v.centroOtro! : null,
      tipoActividad: v.tipo === 'otro' ? v.tipoOtro! : v.tipo,
      contactoNombre: v.nombre,
      contactoEmail: v.email,
    },
  };
}

const CAMPOS = ['casaSlug', 'desde', 'hasta', 'centro', 'centroOtro', 'tipo', 'tipoOtro', 'nombre', 'email'] as const;

export function datosDeFormulario(fd: FormData): DatosSolicitud {
  return Object.fromEntries(CAMPOS.map((k) => {
    const v = fd.get(k);
    return [k, typeof v === 'string' ? v : ''];
  })) as DatosSolicitud;
}
