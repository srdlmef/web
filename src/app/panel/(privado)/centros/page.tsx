import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { centros } from '@/db/esquema';
import { requireAdmin } from '@/lib/admin';
import { FilaCentro } from './FilaCentro';

export const dynamic = 'force-dynamic';

export default async function PanelCentros() {
  await requireAdmin('/panel/centros');
  const lista = await db.select().from(centros).orderBy(asc(centros.nombre));
  return (
    <>
      <h2 className="grupo">Centros</h2>
      <ul className="sols">
        <FilaCentro key={`nuevo-${lista.length}`} />
        {lista.map((c) => <FilaCentro key={`${c.id}-${c.nombre}`} centro={c} />)}
      </ul>
      {!lista.length && <p className="vacio">Todavía no hay centros.</p>}
    </>
  );
}
