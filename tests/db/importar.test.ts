import { afterAll, afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import { count, eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, casas, categoriasRecurso, centros, disponibilidad, recursos, reservas } from '@/db/esquema';
import { importar } from '../../scripts/importar';
import { RECURSOS } from '../../scripts/datos/recursos';
import { limpiarBD } from '../helpers/bd';

vi.mock('@vercel/blob', () => ({
  put: vi.fn(async (ruta: string) => ({ url: `https://x.public.blob.vercel-storage.com/${ruta}` })),
}));

const CABECERA = ['FECHA_INICIO', 'FECHA_FIN', 'ACTIVIDAD', 'TIPO', 'LUGAR', 'ASOCIACION', 'DESCRIPCION', 'ESTADO', 'OBSERVACIONES'];
const ENLACES = RECURSOS.filter((r) => !('fichero' in r)).length;
const FICHEROS = RECURSOS.length - ENLACES;
let dir: string;

beforeEach(async () => {
  await limpiarBD();
  dir = await mkdtemp(join(tmpdir(), 'importar-'));
});
afterEach(async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN;
  await rm(dir, { recursive: true });
});
afterAll(() => pool.end());

async function excel(filas: unknown[][]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('EVENTOS_WEB');
  ws.addRow(CABECERA);
  for (const f of filas) ws.addRow(f);
  const ruta = join(dir, 'calendario.xlsx');
  await wb.xlsx.writeFile(ruta);
  return ruta;
}

const cuentas = async () => Object.fromEntries(await Promise.all(
  Object.entries({ reservas, actividades, casas, centros, categoriasRecurso, recursos, disponibilidad })
    .map(async ([k, t]) => [k, (await db.select({ n: count() }).from(t))[0].n]),
));

test('importar dos veces deja las mismas cuentas', async () => {
  const ruta = await excel([
    [46262, 46264, 'Curso de Retiro sr', 'Curso de Retiro', 'Molino Pb', 'dlnf', null, 'Confirmado'],
    [new Date(Date.UTC(2026, 8, 3)), new Date(Date.UTC(2026, 8, 6)), 'Curso de Retiro sr', 'Curso de Retiro', 'Torreciudad', 'dlmef', null, 'Confirmado'],
    [46279, 46281, 'Convivencia FOFU', 'Convivencia', 'Los Fresnos', 'ZBN', null, 'Confirmado'],
    [46279, 46281, 'Curso de Retiro sr', 'Curso de Retiro', 'Azuqueca', 'TLG', null, 'Anulado'],
    [46430, 46432, 'Jornadas Universitarias', 'Actividades', 'Molino Pb', 'dl', null, 'Pendiente de confirmar'],
    [46467, 46469, null, null, 'Molino Pb', null, null, null, 'Semana Santa'],
  ]);
  const r1 = await importar(ruta, dir);
  const despues1 = await cuentas();
  expect(r1).toMatchObject({
    filas: 6, nuevas: { reservas: 2, actividades: 2 }, existentes: 0, disponibilidad: 12,
    saltadas: { hueco: 1, anulado: 1 }, choques: [],
    aRevisar: ['Jornadas Universitarias (Molino Pb, 2027-02-12 – 2027-02-14)'],
  });
  expect(r1.recursos.sinSubir).toHaveLength(FICHEROS);
  expect(despues1).toMatchObject({ reservas: 3, actividades: 2, casas: 8, centros: 12, categoriasRecurso: 5, recursos: ENLACES, disponibilidad: 12 });

  const r2 = await importar(ruta, dir);
  expect(r2).toMatchObject({ nuevas: { reservas: 0, actividades: 0 }, existentes: 4, choques: [], disponibilidad: 0 });
  expect(await cuentas()).toEqual(despues1);

  const [dlnf] = await db.select().from(reservas).where(eq(reservas.centroOtro, 'dlnf'));
  expect(dlnf).toMatchObject({ desde: '2026-08-28', hasta: '2026-08-30', estado: 'aprobada', origen: 'panel', tipoActividad: 'Curso de retiro sr' });
  const [zbn] = await db.select({ centro: centros.nombre }).from(reservas).innerJoin(centros, eq(centros.id, reservas.centroId));
  expect(zbn.centro).toBe('Zurbarán');
  expect(await db.select().from(reservas).where(eq(reservas.origen, 'actividad'))).toHaveLength(1);
});

test('reimportar no reabre días que la responsable cerró', async () => {
  const ruta = await excel([[46279, 46281, null, null, 'Los Fresnos', null, null, null]]);
  await importar(ruta, dir);
  await db.delete(disponibilidad).where(eq(disponibilidad.dia, '2026-09-15'));
  const r = await importar(ruta, dir);
  expect(r.disponibilidad).toBe(0);
  expect(await db.select().from(disponibilidad)).toHaveLength(2);
});

test('con token sube el PDF local y crea el recurso con la URL de Blob', async () => {
  const pdf = RECURSOS.find((r) => r.tipo === 'pdf')!;
  if (pdf.tipo !== 'pdf') throw new Error();
  await writeFile(join(dir, pdf.fichero), '%PDF-1.4 prueba');
  process.env.BLOB_READ_WRITE_TOKEN = 'falso';
  const ruta = await excel([]);

  const r1 = await importar(ruta, dir);
  expect(r1.recursos.subidos).toEqual([pdf.titulo]);
  expect(r1.recursos.sinSubir).toHaveLength(FICHEROS - 1);
  const [rec] = await db.select().from(recursos).where(eq(recursos.titulo, pdf.titulo));
  expect(rec).toMatchObject({ tipo: 'pdf', url: `https://x.public.blob.vercel-storage.com/recursos/${pdf.fichero}` });

  const r2 = await importar(ruta, dir);
  expect(r2.recursos.subidos).toEqual([]);
  expect((await cuentas()).recursos).toBe(ENLACES + 1);
});

test('una fila con FECHA_INICIO no válida lanza', async () => {
  const ruta = await excel([['mañana', 46264, 'Curso de Retiro sr', 'Curso de Retiro', 'Molino Pb', 'Roca', null, 'Confirmado']]);
  await expect(importar(ruta, dir)).rejects.toThrow(/FECHA_INICIO/);
  expect((await cuentas()).reservas).toBe(0);
});
