import { describe, expect, it } from 'vitest';
import { sumarDias } from '@/lib/fechas';
import { claveFila, clasificar, diasDisponibles, normalizarCentro, normalizarTipo, serialAIso, type FilaExcel } from '../../scripts/excel';

const fila = (p: Partial<FilaExcel> = {}): FilaExcel => ({
  inicio: '2026-09-11', fin: '2026-09-13', actividad: 'Curso de Retiro sr', tipo: 'Curso de Retiro',
  lugar: 'Los Fresnos', asociacion: 'Traina', estado: 'Confirmado', observaciones: '', ...p,
});

describe('serialAIso', () => {
  it('convierte el número de serie de Excel', () => {
    expect(serialAIso(46262)).toBe('2026-08-28');
    expect(serialAIso(25569)).toBe('1970-01-01');
  });
  it('acepta fechas', () => expect(serialAIso(new Date(Date.UTC(2027, 1, 12)))).toBe('2027-02-12'));
});

describe('normalizarCentro', () => {
  it('traduce abreviaturas y tildes', () => {
    expect(normalizarCentro('ZBN')).toEqual({ nombre: 'Zurbarán' });
    expect(normalizarCentro('TLG')).toEqual({ nombre: 'Torrelaguna' });
    expect(normalizarCentro('Peñalen')).toEqual({ nombre: 'Peñalén' });
    expect(normalizarCentro('recoletos')).toEqual({ nombre: 'Recoletos' });
  });
  it('lo que no está en la lista es otro', () => {
    expect(normalizarCentro('Jarama')).toEqual({ otro: 'Jarama' });
    expect(normalizarCentro('dlnf')).toEqual({ otro: 'dlnf' });
  });
});

describe('normalizarTipo', () => {
  it('traduce los tipos del Excel', () => {
    expect(normalizarTipo('Curso de Retiro')).toBe('Curso de retiro sr');
    expect(normalizarTipo('sg')).toBe('Curso de retiro sg');
    expect(normalizarTipo('Convivencia')).toBe('Convivencia');
    expect(normalizarTipo('Jornadas de Reflexión')).toBe('Jornadas de reflexión');
    expect(normalizarTipo('Jornadas de Reflexion')).toBe('Jornadas de reflexión');
  });
  it('lanza con un tipo desconocido', () => expect(() => normalizarTipo('Actividades')).toThrow());
});

describe('clasificar', () => {
  it('salta los huecos aunque tengan observaciones', () => {
    expect(clasificar(fila({ actividad: '', tipo: '', asociacion: '', estado: '', observaciones: 'Semana Santa' })))
      .toEqual({ accion: 'saltar', motivo: 'hueco' });
  });
  it('salta las anuladas', () => expect(clasificar(fila({ estado: 'Anulado' }))).toEqual({ accion: 'saltar', motivo: 'anulado' }));
  it('recorta el estado', () => {
    expect(clasificar(fila({ estado: ' Anulado ' }))).toEqual({ accion: 'saltar', motivo: 'anulado' });
    expect(clasificar(fila({ estado: 'Confirmado ' })).accion).toBe('reserva');
  });
  it('lanza con un estado desconocido', () => expect(() => clasificar(fila({ estado: 'Raro' }))).toThrow(/Raro/));
  it('lanza con una casa desconocida', () => expect(() => clasificar(fila({ lugar: 'Narnia' }))).toThrow(/Narnia/));
  it('la delegación es actividad y lo pendiente se revisa', () => {
    expect(clasificar(fila({ actividad: ' Jornadas Universitarias ', tipo: 'Actividades', lugar: 'Molino Pb', asociacion: 'dlmEf', estado: 'Pendiente de confirmar' })))
      .toEqual({ accion: 'actividad', titulo: 'Jornadas Universitarias', casa: 'molino-pb', aRevisar: true });
    expect(clasificar(fila({ lugar: 'Torreciudad', asociacion: 'dlmef' })))
      .toEqual({ accion: 'actividad', titulo: 'Curso de Retiro sr', casa: 'torreciudad', aRevisar: false });
  });
  it('lo confirmado de un centro es reserva con el tipo normalizado', () => {
    expect(clasificar(fila({ actividad: 'Convivencia FOFU', tipo: 'Curso de Retiro', asociacion: 'ZBN' })))
      .toEqual({ accion: 'reserva', casa: 'los-fresnos', tipoActividad: 'Curso de retiro sr', centro: { nombre: 'Zurbarán' } });
    expect(clasificar(fila({ tipo: 'sg', lugar: 'Molino Pb', asociacion: 'Jarama' })))
      .toEqual({ accion: 'reserva', casa: 'molino-pb', tipoActividad: 'Curso de retiro sg', centro: { otro: 'Jarama' } });
  });
  it('lanza con una reserva pendiente que no es de la delegación', () => {
    expect(() => clasificar(fila({ estado: 'Pendiente de confirmar' }))).toThrow();
  });
});

it('claveFila', () => {
  expect(claveFila(fila({ asociacion: 'ZBN' }))).toBe('xlsx:2026-09-11:2026-09-13:Los Fresnos:ZBN');
});

describe('diasDisponibles', () => {
  const semana = (casa: string, lunes: string, n = 7) => Array.from({ length: n }, (_, i) => ({ casa, dia: sumarDias(lunes, i) }));
  it('en Los Fresnos y Azuqueca un fin de semana del Excel abre su semana entera (lunes a domingo)', () => {
    expect(diasDisponibles([fila({ inicio: '2026-12-18', fin: '2026-12-20', actividad: '', tipo: '', asociacion: '', estado: '', lugar: 'Azuqueca' })]))
      .toEqual(semana('azuqueca', '2026-12-14'));
  });
  it('un puente de viernes a martes abre su semana y solo lunes y martes de la siguiente', () => {
    expect(diasDisponibles([fila({ inicio: '2026-12-04', fin: '2026-12-08' })])).toEqual(semana('los-fresnos', '2026-11-30', 9));
  });
  it('la semana siguiente al puente se abre entera si su fin de semana está en el Excel', () => {
    expect(diasDisponibles([fila({ inicio: '2026-12-04', fin: '2026-12-08' }), fila({ inicio: '2026-12-11', fin: '2026-12-13', estado: '' })]))
      .toEqual(semana('los-fresnos', '2026-11-30', 14));
  });
  it('en Molino Pb solo abre los días del Excel', () => {
    expect(diasDisponibles([fila({ inicio: '2027-03-19', fin: '2027-03-21', actividad: '', lugar: 'Molino Pb', estado: '', observaciones: 'Semana Santa' })]))
      .toEqual(semana('molino-pb', '2027-03-19', 3));
  });
  it('no repite días cuando dos filas caen en la misma semana', () => {
    expect(diasDisponibles([fila({ inicio: '2026-09-11', fin: '2026-09-13' }), fila({ inicio: '2026-09-12', fin: '2026-09-12', estado: '' })]))
      .toEqual(semana('los-fresnos', '2026-09-07'));
  });
  it('ignora anuladas, casas no solicitables y casas desconocidas', () => {
    expect(diasDisponibles([fila({ estado: 'Anulado' }), fila({ lugar: 'Torreciudad' }), fila({ lugar: 'Narnia' })])).toEqual([]);
  });
});
