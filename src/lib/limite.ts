import { createHash } from 'node:crypto';
import { and, count, eq, gt, lt } from 'drizzle-orm';
import { db } from '@/db';
import { intentosSolicitud } from '@/db/esquema';

const MAX = 5;
const HORA = 60 * 60_000;

export async function permitirSolicitud(ip: string, ahora: Date = new Date()): Promise<boolean> {
  const ipHash = createHash('sha256').update(ip + process.env.AUTH_SECRET).digest('hex');
  const limite = new Date(ahora.getTime() - HORA);
  await db.delete(intentosSolicitud).where(lt(intentosSolicitud.creado, limite));
  const [{ n }] = await db.select({ n: count() }).from(intentosSolicitud)
    .where(and(eq(intentosSolicitud.ipHash, ipHash), gt(intentosSolicitud.creado, limite)));
  if (n >= MAX) return false;
  await db.insert(intentosSolicitud).values({ ipHash, creado: ahora });
  return true;
}
