import { beforeEach, afterAll, expect, test } from 'vitest';
import { db, pool } from '@/db';
import { reservas, type Casa, type NuevaActividad } from '@/db/esquema';
import { guardarActividad } from '@/lib/reservas';
import { eventosProximos, opcionesFiltroCalendario, proximaOcupacionPorCasa } from '@/lib/consultas';
import { crearCasa, crearCentro, crearReservaPendiente, limpiarBD, reservaBase } from '../helpers/bd';

beforeEach(limpiarBD);
afterAll(() => pool.end());

const HOY = '2027-03-10';

async function actividad(casa: Casa | null, p: Partial<NuevaActividad> = {}) {
  const r = await guardarActividad({
    titulo: 'Convivencia universitarias', desde: '2027-04-10', hasta: '2027-04-12', lugar: casa?.nombre ?? 'Madrid',
    casaId: casa?.id ?? null, organiza: 'delegacion', para: 'universitarias', ...p,
  });
  if (!r.ok) throw new Error(r.error);
  return r.id;
}

test('una actividad en casa solicitable aparece una sola vez, sin su reserva enlazada', async () => {
  const c = await crearCasa();
  await actividad(c);
  const ev = await eventosProximos(HOY);
  expect(ev).toHaveLength(1);
  expect(ev[0]).toMatchObject({
    tipo: 'actividad', titulo: 'Convivencia universitarias', detalle: 'Para universitarias', delegacion: true, pendiente: false,
    casa: { slug: c.slug, nombre: c.nombre, codigo: c.codigo, color: c.color, solicitable: true },
  });
});

test('reservas: pendiente y aprobada salen, denegada y cancelada no', async () => {
  const c = await crearCasa();
  const centro = await crearCentro('Zurbarán');
  await crearReservaPendiente({ casaId: c.id, desde: '2027-03-20', hasta: '2027-03-21', centroId: centro.id });
  await db.insert(reservas).values([
    { ...reservaBase(c, '2027-03-11', '2027-03-12', 'aprobada'), centroOtro: 'Jarama' },
    reservaBase(c, '2027-03-14', '2027-03-15', 'denegada'),
    reservaBase(c, '2027-03-16', '2027-03-17', 'cancelada'),
  ]);
  const ev = await eventosProximos(HOY);
  expect(ev.map((e) => [e.desde, e.pendiente, e.detalle, e.lugar])).toEqual([
    ['2027-03-11', false, 'Jarama', c.nombre],
    ['2027-03-20', true, 'Zurbarán', c.nombre],
  ]);
});

test('no muestra lo que terminó ayer y sí lo que termina hoy', async () => {
  const c = await crearCasa();
  await db.insert(reservas).values([
    reservaBase(c, '2027-03-05', '2027-03-09', 'aprobada'),
    reservaBase(c, HOY, HOY, 'aprobada'),
  ]);
  await actividad(null, { desde: '2027-03-01', hasta: '2027-03-09' });
  expect((await eventosProximos(HOY)).map((e) => e.hasta)).toEqual([HOY]);
});

test('no muestra actividades ocultas ni eventos de casas ocultas', async () => {
  const oculta = await crearCasa({ visible: false });
  await db.insert(reservas).values(reservaBase(oculta, '2027-03-20', '2027-03-21', 'aprobada'));
  await actividad(null, { visible: false });
  expect(await eventosProximos(HOY)).toEqual([]);
});

test("filtro 'delegacion' solo devuelve actividades de la delegación", async () => {
  const c = await crearCasa();
  await db.insert(reservas).values(reservaBase(c, '2027-03-20', '2027-03-21', 'aprobada'));
  await actividad(null, { titulo: 'De la delegación' });
  await actividad(null, { titulo: 'De otro', organiza: 'otro' });
  expect((await eventosProximos(HOY, 'delegacion')).map((e) => e.titulo)).toEqual(['De la delegación']);
});

test('filtro por slug devuelve reservas y actividades de esa casa', async () => {
  const a = await crearCasa({ slug: 'fresnos' });
  const b = await crearCasa({ slug: 'airaga' });
  const ext = await crearCasa({ slug: 'torreciudad', solicitable: false });
  await db.insert(reservas).values([reservaBase(a, '2027-03-20', '2027-03-21', 'aprobada'), reservaBase(b, '2027-03-22', '2027-03-23', 'aprobada')]);
  await actividad(a, { desde: '2027-04-01', hasta: '2027-04-02' });
  await actividad(ext);
  await actividad(null);
  expect((await eventosProximos(HOY, 'fresnos')).map((e) => [e.tipo, e.casa?.slug])).toEqual([
    ['reserva', 'fresnos'], ['actividad', 'fresnos'],
  ]);
  expect((await eventosProximos(HOY, 'torreciudad')).map((e) => e.tipo)).toEqual(['actividad']);
});

test('opciones de filtro: Todo, Delegación y casas solicitables o con eventos', async () => {
  await crearCasa({ slug: 'fresnos', nombre: 'Los Fresnos', orden: 1 });
  const ext = await crearCasa({ slug: 'torreciudad', nombre: 'Torreciudad', solicitable: false, orden: 2 });
  await crearCasa({ slug: 'solavieya', nombre: 'Solavieya', solicitable: false, orden: 3 });
  await crearCasa({ slug: 'oculta', nombre: 'Oculta', visible: false });
  await actividad(ext);
  expect(await opcionesFiltroCalendario(HOY)).toEqual([
    { valor: '', texto: 'Todo' },
    { valor: 'delegacion', texto: 'Delegación' },
    { valor: 'fresnos', texto: 'Los Fresnos' },
    { valor: 'torreciudad', texto: 'Torreciudad' },
  ]);
});

test('próxima ocupación por casa solicitable', async () => {
  const a = await crearCasa({ slug: 'fresnos', orden: 1 });
  await crearCasa({ slug: 'airaga', orden: 2 });
  await crearCasa({ slug: 'torreciudad', solicitable: false });
  await db.insert(reservas).values([
    reservaBase(a, '2027-03-01', '2027-03-02', 'aprobada'),
    reservaBase(a, '2027-04-01', '2027-04-02', 'aprobada'),
    reservaBase(a, '2027-03-15', '2027-03-16', 'denegada'),
  ]);
  await crearReservaPendiente({ casaId: a.id, desde: '2027-03-20', hasta: '2027-03-22' });
  const r = await proximaOcupacionPorCasa(HOY);
  expect(r.map((c) => [c.slug, c.proxima])).toEqual([
    ['fresnos', { desde: '2027-03-20', hasta: '2027-03-22' }],
    ['airaga', null],
  ]);
});

test('ninguna consulta pública devuelve datos de contacto', async () => {
  const c = await crearCasa();
  await crearReservaPendiente({ casaId: c.id, desde: '2027-03-20', hasta: '2027-03-21' });
  await actividad(c);
  for (const r of [await eventosProximos(HOY), await opcionesFiltroCalendario(HOY), await proximaOcupacionPorCasa(HOY)]) {
    expect(r.length).toBeGreaterThan(0);
    expect(JSON.stringify(r)).not.toMatch(/contactoNombre|contactoEmail|ana@example/);
  }
});

test('actividad: descripcion y enlace http(s) salen, otros esquemas no; sin «para» no hay detalle', async () => {
  const c = await crearCasa();
  await actividad(c, { descripcion: 'Trae saco', enlace: 'https://example.com/x', para: '' });
  await actividad(c, { titulo: 'Otra', desde: '2027-05-01', hasta: '2027-05-02', enlace: 'javascript:alert(1)' });
  const [a, b] = await eventosProximos(HOY);
  expect(a).toMatchObject({ descripcion: 'Trae saco', enlace: 'https://example.com/x', detalle: '' });
  expect(b.enlace).toBeNull();
});
