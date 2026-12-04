import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';

export default async function setup() {
  const pool = new Pool({ connectionString: 'postgres://sr:sr@localhost:5433/sr_test' });
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  await pool.end();
}
