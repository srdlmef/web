import { beforeEach, afterAll, expect, test } from 'vitest';
import { pool } from '@/db';
import { recursosPublicos } from '@/lib/consultas';
import { crearRecurso, limpiarBD } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

const titulos = async (f: Parameters<typeof recursosPublicos>[0]) => (await recursosPublicos(f)).flatMap((g) => g.recursos.map((r) => r.titulo));

test('q ignora mayúsculas y tildes y busca en título y descripción', async () => {
  await crearRecurso('Libros', { titulo: '110 novelas para leer' });
  await crearRecurso('Libros', { titulo: 'Órbita', descripcion: 'Guion de círculos' });
  expect(await titulos({ q: 'novelas' })).toEqual(['110 novelas para leer']);
  expect(await titulos({ q: 'NOVELAS' })).toEqual(['110 novelas para leer']);
  expect(await titulos({ q: 'orbita' })).toEqual(['Órbita']);
  expect(await titulos({ q: 'circulos' })).toEqual(['Órbita']);
  expect(await titulos({ q: 'nada' })).toEqual([]);
});

test('los ocultos no salen', async () => {
  await crearRecurso('Libros', { titulo: 'Visible' });
  await crearRecurso('Libros', { titulo: 'Oculto', visible: false });
  expect(await titulos({})).toEqual(['Visible']);
});

test('agrupa por categoría y orden, y filtra por categoría', async () => {
  const b = await crearRecurso('B', { titulo: 'b2' }, 2);
  await crearRecurso('B', { titulo: 'b1', orden: 1 }, 2);
  await crearRecurso('A', { titulo: 'a1' }, 1);
  const g = await recursosPublicos({});
  expect(g.map((x) => x.categoria.nombre)).toEqual(['A', 'B']);
  expect(await titulos({ categoria: b.categoria.id })).toEqual(['b2', 'b1']);
});
