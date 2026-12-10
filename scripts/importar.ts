import { readFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import ExcelJS from 'exceljs';
import { and, eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { actividades, casas, categoriasRecurso, centros, disponibilidad, recursos, reservas } from '@/db/esquema';
import { esChoque, guardarActividad } from '@/lib/reservas';
import { subirFichero } from '@/lib/subidas';
import { CASAS } from './datos/casas';
import { CATEGORIAS, RECURSOS } from './datos/recursos';
import { CENTROS_OFICIALES, claveFila, clasificar, diasDisponibles, serialAIso, type FilaExcel } from './excel';

export type Resumen = {
  filas: number;
  nuevas: { reservas: number; actividades: number };
  existentes: number;
  saltadas: Record<string, number>;
  choques: string[];
  aRevisar: string[];
  recursos: { subidos: string[]; sinSubir: string[] };
  disponibilidad: number;
};

export const CARPETA_RECURSOS = '.import/recursos';

const COLUMNAS = ['FECHA_INICIO', 'FECHA_FIN', 'ACTIVIDAD', 'TIPO', 'LUGAR', 'ASOCIACION', 'ESTADO', 'OBSERVACIONES'] as const;

function fecha(v: ExcelJS.CellValue): string | null {
  const x = v && typeof v === 'object' && 'result' in v ? v.result : v;
  return typeof x === 'number' || x instanceof Date ? serialAIso(x) : null;
}

export async function leerFilas(ruta: string): Promise<FilaExcel[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(ruta);
  const ws = wb.getWorksheet('EVENTOS_WEB');
  if (!ws) throw new Error('El Excel no tiene la hoja EVENTOS_WEB.');
  const cabecera = ws.getRow(1).values as ExcelJS.CellValue[];
  const col = Object.fromEntries(COLUMNAS.map((c) => {
    const i = cabecera.indexOf(c);
    if (i < 1) throw new Error(`Falta la columna ${c}.`);
    return [c, i];
  })) as Record<(typeof COLUMNAS)[number], number>;

  const filas: FilaExcel[] = [];
  for (let n = 2; n <= ws.rowCount; n++) {
    const row = ws.getRow(n);
    const texto = (c: (typeof COLUMNAS)[number]) => row.getCell(col[c]).text.trim();
    const inicio = fecha(row.getCell(col.FECHA_INICIO).value);
    if (!inicio) {
      if (COLUMNAS.some((c) => texto(c))) throw new Error(`La fila ${n} no tiene una FECHA_INICIO válida.`);
      continue;
    }
    const fin = fecha(row.getCell(col.FECHA_FIN).value);
    if (!fin) throw new Error(`La fila ${n} no tiene FECHA_FIN.`);
    filas.push({
      inicio, fin, actividad: texto('ACTIVIDAD'), tipo: texto('TIPO'), lugar: texto('LUGAR'),
      asociacion: texto('ASOCIACION'), estado: texto('ESTADO'), observaciones: texto('OBSERVACIONES'),
    });
  }
  return filas;
}

const MIME: Record<string, string> = { '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

async function subirLocal(ruta: string): Promise<string> {
  const datos = await readFile(ruta).catch(() => { throw new Error(`no está ${ruta}`); });
  const type = MIME[extname(ruta).toLowerCase()] ?? '';
  if (type === 'application/pdf' && datos.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error(`${ruta} no es un PDF`);
  return subirFichero(new File([datos], basename(ruta), { type }), 'recursos');
}

async function importarRecursos(r: Resumen['recursos'], carpeta: string) {
  for (const [orden, nombre] of CATEGORIAS.entries()) {
    const [hay] = await db.select({ id: categoriasRecurso.id }).from(categoriasRecurso).where(eq(categoriasRecurso.nombre, nombre));
    if (!hay) await db.insert(categoriasRecurso).values({ nombre, orden });
  }
  const idCategoria = new Map((await db.select().from(categoriasRecurso)).map((c) => [c.nombre, c.id]));

  for (const rec of RECURSOS) {
    const categoriaId = idCategoria.get(rec.categoria)!;
    const [hay] = await db.select({ id: recursos.id }).from(recursos)
      .where(and(eq(recursos.categoriaId, categoriaId), eq(recursos.titulo, rec.titulo)));
    if (hay) continue;

    let url: string;
    if ('fichero' in rec) {
      if (!process.env.BLOB_READ_WRITE_TOKEN) { r.sinSubir.push(`${rec.titulo} (sin BLOB_READ_WRITE_TOKEN)`); continue; }
      try {
        url = await subirLocal(join(carpeta, rec.fichero));
        r.subidos.push(rec.titulo);
      } catch (e) {
        r.sinSubir.push(`${rec.titulo} (${(e as Error).message})`);
        continue;
      }
    } else url = rec.url;
    const orden = RECURSOS.filter((x) => x.categoria === rec.categoria).indexOf(rec);
    await db.insert(recursos).values({ categoriaId, titulo: rec.titulo, descripcion: rec.descripcion, tipo: rec.tipo, url, orden });
  }
}

export async function importar(ruta: string, carpeta = CARPETA_RECURSOS): Promise<Resumen> {
  const filas = (await leerFilas(ruta)).map((f) => ({ f, c: clasificar(f) }));
  const resumen: Resumen = {
    filas: filas.length, nuevas: { reservas: 0, actividades: 0 }, existentes: 0, saltadas: {}, choques: [], aRevisar: [],
    recursos: { subidos: [], sinSubir: [] }, disponibilidad: 0,
  };

  await db.insert(casas).values(CASAS).onConflictDoNothing({ target: casas.slug });
  await db.insert(centros).values(CENTROS_OFICIALES.map((nombre) => ({ nombre }))).onConflictDoNothing({ target: centros.nombre });
  const casaDe = new Map((await db.select({ id: casas.id, slug: casas.slug, nombre: casas.nombre, solicitable: casas.solicitable }).from(casas)).map((c) => [c.slug, c]));
  const idCentro = new Map((await db.select({ id: centros.id, nombre: centros.nombre }).from(centros)).map((c) => [c.nombre, c.id]));

  for (const { f, c } of filas) {
    if (c.accion === 'saltar') {
      resumen.saltadas[c.motivo] = (resumen.saltadas[c.motivo] ?? 0) + 1;
      continue;
    }
    const claveImport = claveFila(f);
    const casa = casaDe.get(c.casa)!;
    if (c.accion === 'actividad') {
      if (c.aRevisar) resumen.aRevisar.push(`${c.titulo} (${casa.nombre}, ${f.inicio} – ${f.fin})`);
      const [hay] = await db.select({ id: actividades.id }).from(actividades).where(eq(actividades.claveImport, claveImport));
      if (hay) { resumen.existentes++; continue; }
      const r = await guardarActividad({
        titulo: c.titulo, desde: f.inicio, hasta: f.fin, lugar: casa.nombre, casaId: casa.id, organiza: 'delegacion', para: '', claveImport,
      });
      if (r.ok) resumen.nuevas.actividades++; else resumen.choques.push(claveImport);
      continue;
    }
    try {
      const centro = 'nombre' in c.centro ? { centroId: idCentro.get(c.centro.nombre)! } : { centroOtro: c.centro.otro };
      const nueva = await db.insert(reservas).values({
        casaId: casa.id, desde: f.inicio, hasta: f.fin, tipoActividad: c.tipoActividad, ...centro,
        estado: 'aprobada', origen: 'panel', claveImport,
      }).onConflictDoNothing({ target: reservas.claveImport }).returning({ id: reservas.id });
      if (nueva.length) resumen.nuevas.reservas++; else resumen.existentes++;
    } catch (e) {
      if (!esChoque(e)) throw e;
      resumen.choques.push(claveImport);
    }
  }

  const conDias = new Set((await db.selectDistinct({ casaId: disponibilidad.casaId }).from(disponibilidad)).map((r) => r.casaId));
  // only seed houses with no availability yet, so a re-import never reopens days closed in the panel
  const dias = diasDisponibles(filas.map(({ f }) => f)).flatMap(({ casa, dia }) => {
    const c = casaDe.get(casa);
    return c?.solicitable && !conDias.has(c.id) ? [{ casaId: c.id, dia }] : [];
  });
  if (dias.length) resumen.disponibilidad = (await db.insert(disponibilidad).values(dias).onConflictDoNothing().returning({ dia: disponibilidad.dia })).length;

  await importarRecursos(resumen.recursos, carpeta);
  return resumen;
}

function imprimir(r: Resumen) {
  const lista = (titulo: string, xs: string[]) => console.log(`${titulo}: ${xs.length}${xs.map((x) => `\n  - ${x}`).join('')}`);
  console.log(`Base de datos: ${new URL(process.env.DATABASE_URL!).pathname.slice(1)}`);
  console.log(`Filas con fecha: ${r.filas}`);
  console.log(`Nuevas: ${r.nuevas.reservas} reservas, ${r.nuevas.actividades} actividades. Ya estaban: ${r.existentes}.`);
  console.log(`Saltadas: ${Object.entries(r.saltadas).map(([k, n]) => `${k} ${n}`).join(', ') || 'ninguna'}`);
  console.log(`Días disponibles nuevos: ${r.disponibilidad}`);
  lista('Choques', r.choques);
  lista('A revisar', r.aRevisar);
  lista('Recursos subidos a Blob', r.recursos.subidos);
  lista('Recursos sin subir (no se crean hasta subirlos)', r.recursos.sinSubir);
}

if (process.argv[1]?.endsWith('importar.ts')) {
  const ruta = process.argv[2];
  if (!ruta || !process.env.DATABASE_URL) {
    console.error(`Uso: pnpm importar <ruta.xlsx> [carpeta de ficheros, por defecto ${CARPETA_RECURSOS}]`);
    process.exit(1);
  }
  importar(ruta, process.argv[3]).then(imprimir)
    .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
    .finally(() => pool.end());
}
