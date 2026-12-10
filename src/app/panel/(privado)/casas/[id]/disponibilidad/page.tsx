import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { casas } from '@/db/esquema';
import { leerId, requireAdmin } from '@/lib/admin';
import { diasAbiertos } from '@/lib/disponibilidad';
import { hoyMadrid } from '@/lib/fechas';
import { EditorDisponibilidad } from './EditorDisponibilidad';

export const dynamic = 'force-dynamic';

export default async function Disponibilidad({ params }: PageProps<'/panel/casas/[id]/disponibilidad'>) {
  const id = leerId((await params).id);
  await requireAdmin('/panel/casas');
  const [casa] = id === null ? [] : await db.select({ id: casas.id, nombre: casas.nombre, solicitable: casas.solicitable }).from(casas).where(eq(casas.id, id));
  if (!casa?.solicitable) notFound();
  const hoy = hoyMadrid();

  return (
    <>
      <Link className="volver" href="/panel/casas">‹ Casas<Pendiente /></Link>
      <h2 className="grupo">Disponibilidad · {casa.nombre}</h2>
      <p className="nota">Solo se pueden pedir desde la web los días disponibles. Toca un día para cambiarlo.</p>
      <EditorDisponibilidad id={casa.id} hoy={hoy} abiertos={await diasAbiertos(casa.id, hoy)} />
    </>
  );
}
