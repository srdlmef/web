import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { asc } from 'drizzle-orm';
import { ModalEdicion } from '@/components/ModalEdicion';
import { db } from '@/db';
import { centros } from '@/db/esquema';
import { requireAdmin } from '@/lib/admin';
import { FilaCentro, FormularioCentro } from './FilaCentro';

export const dynamic = 'force-dynamic';

export default async function PanelCentros({ searchParams }: PageProps<'/panel/centros'>) {
  await requireAdmin('/panel/centros');
  const p = await searchParams;
  const lista = await db.select().from(centros).orderBy(asc(centros.nombre));
  return (
    <>
      <div className="panel-cab">
        <h2 className="grupo">Centros</h2>
        <Link className="btn btn-corto btn-pri" href="/panel/centros?nuevo=1" scroll={false}>Nuevo centro<Pendiente /></Link>
      </div>
      {lista.length
        ? <ul className="admin-lista">{lista.map((c) => <FilaCentro key={`${c.id}-${c.nombre}`} centro={c} />)}</ul>
        : <p className="vacio">Todavía no hay centros.</p>}
      {p.nuevo === '1' && (
        <ModalEdicion volver="/panel/centros" titulo="Nuevo centro">
          <FormularioCentro />
        </ModalEdicion>
      )}
    </>
  );
}
