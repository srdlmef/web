import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { casas, centros, disponibilidad, reservas } from '../src/db/esquema';
import { diasEntre, hoyMadrid, mesSiguiente, sumarDias } from '../src/lib/fechas';
import { ENV } from './entorno';

export const mes = mesSiguiente(hoyMadrid().slice(0, 7), 1);
export const dia = (n: number) => `${mes}-${String(n).padStart(2, '0')}`;
export const CASA = 'Casa E2E';
export const CENTRO = 'Centro E2E';

export async function sembrar() {
  const pool = new Pool({ connectionString: ENV.DATABASE_URL });
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: './drizzle' });
  await pool.query('TRUNCATE casas, disponibilidad, centros, actividades, reservas, categorias_recurso, recursos, intentos_solicitud RESTART IDENTITY CASCADE');
  const [casa] = await db.insert(casas).values({
    slug: 'casa-e2e', nombre: CASA, codigo: 'CE', color: '#2446b3', zona: 'Zona', lugar: 'Lugar', solicitable: true, visible: true,
  }).returning();
  await db.insert(disponibilidad).values(diasEntre(dia(1), sumarDias(`${mesSiguiente(mes, 1)}-01`, -1)).map((d) => ({ casaId: casa.id, dia: d })));
  await db.insert(centros).values({ nombre: CENTRO });
  await db.insert(reservas).values({
    casaId: casa.id, desde: dia(10), hasta: dia(11), tipoActividad: 'Convivencia', estado: 'aprobada', origen: 'panel',
  });
  await pool.end();
}
