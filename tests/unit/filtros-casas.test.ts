import { expect, it } from 'vitest';
import { leerFiltrosCasas } from '@/lib/filtros-casas';

it('ignora fechas imposibles', () => {
  expect(leerFiltrosCasas({ desde: '2027-02-31', hasta: '2027-03-01' })).toMatchObject({ desde: '', hasta: '2027-03-01', rango: false });
});
it('plazas solo acepta las opciones del select', () => {
  for (const p of ['99999999999', '-5', 'abc', '30', '']) expect(leerFiltrosCasas({ plazas: p }).plazas).toBe(0);
  expect(leerFiltrosCasas({ plazas: '40' }).plazas).toBe(40);
});
it('desde > hasta no es rango', () => {
  expect(leerFiltrosCasas({ desde: '2027-03-05', hasta: '2027-03-01' }).rango).toBe(false);
  expect(leerFiltrosCasas({ desde: '2027-03-01', hasta: '2027-03-01' }).rango).toBe(true);
});
