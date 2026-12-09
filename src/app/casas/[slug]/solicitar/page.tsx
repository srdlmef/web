import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { casaPorSlug, centrosActivos, estadoDias } from '@/lib/consultas';
import { hoyMadrid } from '@/lib/fechas';
import { FormularioSolicitud } from './FormularioSolicitud';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/casas/[slug]/solicitar'>): Promise<Metadata> {
  const c = await casaPorSlug((await params).slug);
  return { title: c && `Solicitar ${c.nombre}` };
}

export default async function Solicitar({ params }: PageProps<'/casas/[slug]/solicitar'>) {
  const { slug } = await params;
  const c = await casaPorSlug(slug);
  if (!c?.solicitable) notFound();
  const hoy = hoyMadrid();
  const [dias, centros] = await Promise.all([estadoDias(c.id, hoy), centrosActivos()]);

  return (
    <>
      <Link className="volver" href={`/casas/${c.slug}`}>‹ {c.nombre}</Link>
      <div className="cab">
        <h1>Solicitar {c.nombre}</h1>
        <p className="sub">La responsable de la delegación confirmará si es posible. Mientras, esas fechas aparecerán como pendientes.</p>
      </div>
      <FormularioSolicitud slug={c.slug} casa={c.nombre} dias={dias} hoy={hoy} centros={centros} />
    </>
  );
}
