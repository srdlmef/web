import { describe, expect, it } from 'vitest';
import {
  diasDelRango,
  diasEntre,
  esFechaValida,
  fmtLargo,
  fmtMes,
  fmtRango,
  hoyMadrid,
  mesSiguiente,
  rangoAbierto,
  rangoLibre,
  semanasDelMes,
  solapan,
  sumarDias,
  TIPOS,
} from '@/lib/fechas';

describe('fechas', () => {
  it('hoyMadrid usa la zona Europe/Madrid', () => {
    expect(hoyMadrid(new Date('2026-12-04T23:30:00Z'))).toBe('2026-12-05');
    expect(hoyMadrid(new Date('2026-07-01T21:59:00Z'))).toBe('2026-07-01');
    expect(hoyMadrid(new Date('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
  });

  it('diasEntre es inclusivo', () => {
    expect(diasEntre('2027-01-15', '2027-01-17')).toEqual(['2027-01-15', '2027-01-16', '2027-01-17']);
    expect(diasEntre('2027-01-15', '2027-01-15')).toHaveLength(1);
  });

  it('solapan incluye los días extremos', () => {
    expect(solapan({ desde: '2027-01-15', hasta: '2027-01-17' }, { desde: '2027-01-17', hasta: '2027-01-19' })).toBe(true);
    expect(solapan({ desde: '2027-01-15', hasta: '2027-01-17' }, { desde: '2027-01-18', hasta: '2027-01-19' })).toBe(false);
  });

  it('rangoLibre', () => {
    expect(rangoLibre('2027-01-14', '2027-01-18', new Set(['2027-01-16']))).toBe(false);
    expect(rangoLibre('2027-01-14', '2027-01-15', new Set(['2027-01-16']))).toBe(true);
  });

  it('formatos en español', () => {
    expect(fmtRango('2027-01-15', '2027-01-17')).toBe('15–17 ene');
    expect(fmtRango('2026-12-30', '2027-01-02')).toBe('30 dic – 2 ene');
    expect(fmtRango('2027-01-15', '2027-01-15')).toBe('15 ene');
    expect(fmtLargo('2027-01-15')).toBe('viernes 15 de enero');
    expect(fmtMes('2027-01')).toBe('enero 2027');
  });

  it('sumarDias y mesSiguiente cruzan mes y año', () => {
    expect(sumarDias('2027-02-28', 1)).toBe('2027-03-01');
    expect(mesSiguiente('2026-12', 1)).toBe('2027-01');
    expect(mesSiguiente('2027-01', -1)).toBe('2026-12');
  });

  it('semanasDelMes empieza en lunes y rellena con null', () => {
    const s = semanasDelMes('2027-02');
    expect(s[0]).toEqual(['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-06', '2027-02-07']);
    expect(s.flat().filter(Boolean)).toHaveLength(28);
    expect(semanasDelMes('2026-12')[0].slice(0, 2)).toEqual([null, '2026-12-01']);
  });

  it('TIPOS', () => {
    expect(TIPOS).toEqual(['Curso de retiro sr', 'Curso de retiro sg', 'Convivencia', 'Jornadas de reflexión']);
  });
});

describe('esFechaValida', () => {
  it('acepta fechas reales y rechaza imposibles o mal formadas', () => {
    expect(esFechaValida('2027-02-28')).toBe(true);
    expect(esFechaValida('2028-02-29')).toBe(true);
    for (const f of ['2027-02-31', '2027-13-01', '2027-2-3', 'abc', '']) expect(esFechaValida(f)).toBe(false);
  });
});

describe('diasDelRango', () => {
  it('fines de semana son viernes, sábado y domingo', () => {
    expect(diasDelRango('2027-03-01', '2027-03-14', 'finde')).toEqual(['2027-03-05', '2027-03-06', '2027-03-07', '2027-03-12', '2027-03-13', '2027-03-14']);
  });
  it('entre semana es de lunes a jueves', () => {
    expect(diasDelRango('2027-03-01', '2027-03-07', 'entre')).toEqual(['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04']);
  });
  it('rango al revés da vacío', () => {
    expect(diasDelRango('2027-03-02', '2027-03-01', 'todos')).toEqual([]);
  });
});

describe('rangoAbierto', () => {
  it('exige que todos los días estén abiertos', () => {
    const a = new Set(['2027-03-05', '2027-03-06']);
    expect(rangoAbierto('2027-03-05', '2027-03-06', a)).toBe(true);
    expect(rangoAbierto('2027-03-05', '2027-03-07', a)).toBe(false);
  });
});
