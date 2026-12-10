import type { Metadata } from 'next';
import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { notFound } from 'next/navigation';
import { casaPorSlug, centrosActivos, estadoDias } from '@/lib/consultas';
import { diasAbiertos } from '@/lib/disponibilidad';
import { hoyMadrid } from '@/lib/fechas';
import { FormularioSolicitud } from './FormularioSolicitud';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/casas/[slug]/solicitar'>): Promise<Metadata> {
  const c = await casaPorSlug((await params).slug);
  return { title: c && `Solicitar ${c.nombre}` };
}

export default async function Solicitar({ params, searchParams }: PageProps<'/casas/[slug]/solicitar'>) {
  const [{ slug }, q] = await Promise.all([params, searchParams]);
  const c = await casaPorSlug(slug);
  if (!c?.solicitable) notFound();
  const hoy = hoyMadrid();
  const [dias, centros, abiertos] = await Promise.all([estadoDias(c.id, hoy), centrosActivos(), diasAbiertos(c.id, hoy)]);

  const d = typeof q.desde === 'string' ? q.desde : '';
  const desde = /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= hoy && !dias[d] && abiertos.includes(d) ? d : undefined;

  return (
    <>
      <Link className="volver" href={`/casas/${c.slug}`}>‹ {c.nombre}<Pendiente /></Link>
      <div className="cab">
        <h1>Solicitar {c.nombre}</h1>
        <p className="sub">La responsable de la delegación confirmará si es posible. Mientras, esas fechas aparecerán como pendientes.</p>
      </div>
      <FormularioSolicitud slug={c.slug} casa={c.nombre} dias={dias} abiertos={abiertos} hoy={hoy} centros={centros} desde={desde} />
    </>
  );
}
