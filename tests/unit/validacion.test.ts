import { describe, expect, it } from 'vitest';
import { diasEntre } from '@/lib/fechas';
import { MENSAJES, validarSolicitud, type DatosSolicitud } from '@/lib/validacion';

const ctx = { hoy: '2026-12-04', bloqueados: new Set<string>(), abiertos: new Set(diasEntre('2026-12-01', '2027-02-28')) };
const base: DatosSolicitud = {
  casaSlug: 'casa-1',
  desde: '2026-12-10',
  hasta: '2026-12-10',
  centro: '7',
  tipo: 'Convivencia',
  nombre: ' Marta Pérez ',
  email: ' marta@ejemplo.es ',
};
const err = (d: Partial<DatosSolicitud>, c = ctx) => {
  const r = validarSolicitud({ ...base, ...d }, c);
  if (r.ok) throw new Error('esperaba error');
  return r.errores;
};

describe('validarSolicitud', () => {
  it('acepta un solo día y normaliza', () => {
    const r = validarSolicitud(base, ctx);
    expect(r).toEqual({
      ok: true,
      valor: {
        casaSlug: 'casa-1',
        desde: '2026-12-10',
        hasta: '2026-12-10',
        centroId: 7,
        centroOtro: null,
        tipoActividad: 'Convivencia',
        contactoNombre: 'Marta Pérez',
        contactoEmail: 'marta@ejemplo.es',
      },
    });
  });

  it('tipo otro con texto', () => {
    const r = validarSolicitud({ ...base, tipo: 'otro', tipoOtro: '  Retiro de profesoras ' }, ctx);
    expect(r.ok && r.valor.tipoActividad).toBe('Retiro de profesoras');
  });

  it('centro otro con texto', () => {
    const r = validarSolicitud({ ...base, centro: 'otro', centroOtro: ' Colegio X ' }, ctx);
    expect(r.ok && r.valor.centroId).toBeNull();
    expect(r.ok && r.valor.centroOtro).toBe('Colegio X');
  });

  it('centro otro sin texto', () => {
    expect(err({ centro: 'otro' }).centroOtro).toBe(MENSAJES.centroOtro);
  });

  it('tipo otro vacío', () => {
    expect(err({ tipo: 'otro', tipoOtro: '   ' }).tipoOtro).toBe(MENSAJES.tipoOtro);
  });

  it('día pasado', () => {
    expect(err({ desde: '2026-12-03', hasta: '2026-12-05' }).desde).toBe(MENSAJES.pasado);
  });

  it('rango con día bloqueado', () => {
    const c = { ...ctx, bloqueados: new Set(['2026-12-11']) };
    expect(err({ desde: '2026-12-10', hasta: '2026-12-12' }, c).desde).toBe(MENSAJES.ocupado);
  });

  it('rango con un día no disponible', () => {
    const c = { ...ctx, abiertos: new Set(['2027-03-05', '2027-03-06', '2027-03-07']) };
    expect(err({ desde: '2027-03-05', hasta: '2027-03-08' }, c).desde).toBe(MENSAJES.cerrado);
    expect(validarSolicitud({ ...base, desde: '2027-03-05', hasta: '2027-03-07' }, c).ok).toBe(true);
  });

  it('hasta anterior a desde', () => {
    expect(err({ desde: '2026-12-12', hasta: '2026-12-10' }).desde).toBe(MENSAJES.fechas);
  });

  it('fechas vacías o mal formadas', () => {
    expect(err({ desde: '' }).desde).toBe(MENSAJES.fechas);
    expect(err({ hasta: '10/12/2026' }).desde).toBe(MENSAJES.fechas);
  });

  it('email inválido', () => {
    expect(err({ email: 'marta@' }).email).toBe(MENSAJES.email);
  });

  it('nombre vacío', () => {
    expect(err({ nombre: '  ' }).nombre).toBe(MENSAJES.nombre);
  });

  it('tipo fuera de la lista', () => {
    expect(err({ tipo: 'Fiesta' }).tipo).toBeDefined();
  });

  it('centro numérico', () => {
    const r = validarSolicitud({ ...base, centro: '7' }, ctx);
    expect(r.ok && r.valor.centroId).toBe(7);
    expect(r.ok && r.valor.centroOtro).toBeNull();
  });

  it('fechas imposibles', () => {
    expect(err({ desde: '2026-02-31', hasta: '2026-03-02' }).desde).toBe(MENSAJES.fechas);
    expect(err({ hasta: '2026-13-45' }).desde).toBe(MENSAJES.fechas);
  });

  it('máximo 31 días', () => {
    const ok = validarSolicitud({ ...base, desde: '2026-12-10', hasta: '2027-01-09' }, ctx);
    expect(ok.ok).toBe(true);
    expect(err({ desde: '2026-12-10', hasta: '2027-01-10' }).desde).toBe(MENSAJES.largo);
  });

  it('hasta lejano no se cuelga', () => {
    expect(err({ hasta: '9999-12-31' }).desde).toBe(MENSAJES.largo);
  });
});
