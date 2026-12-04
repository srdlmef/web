import Link from 'next/link';
import { notFound } from 'next/navigation';
import { casaPorSlug, centrosActivos, diasBloqueados } from '@/lib/consultas';
import { hoyMadrid } from '@/lib/fechas';
import { FormularioSolicitud } from './FormularioSolicitud';

export const dynamic = 'force-dynamic';

export default async function Solicitar({ params }: PageProps<'/casas/[slug]/solicitar'>) {
  const { slug } = await params;
  const c = await casaPorSlug(slug);
  if (!c?.solicitable) notFound();
  const hoy = hoyMadrid();
  const [bloqueados, centros] = await Promise.all([diasBloqueados(c.id, hoy), centrosActivos()]);

  return (
    <>
      <Link className="volver" href={`/casas/${c.slug}`}>‹ {c.nombre}</Link>
      <div className="cab">
        <h1>Solicitar {c.nombre}</h1>
        <p className="sub">La responsable de la delegación confirmará si es posible. Mientras, esas fechas aparecerán como pendientes.</p>
      </div>
      <FormularioSolicitud slug={c.slug} casa={c.nombre} bloqueados={bloqueados} hoy={hoy} centros={centros} />
    </>
  );
}
