import { TarjetaSolicitud } from '@/components/TarjetaSolicitud';
import { requireAdmin } from '@/lib/admin';
import { solicitudesPanel } from '@/lib/consultas';

export const dynamic = 'force-dynamic';

export default async function Solicitudes({ searchParams }: PageProps<'/panel'>) {
  await requireAdmin();
  const p = await searchParams;
  const q = (typeof p.q === 'string' ? p.q : '').trim().slice(0, 100);
  const { pendientes, historial } = await solicitudesPanel(q);
  const n = pendientes.length;

  return (
    <>
      <h2 className="grupo">{n === 1 ? '1 solicitud pendiente' : `${n} solicitudes pendientes`}</h2>
      {n
        ? <ul className="sols">{pendientes.map((s) => <TarjetaSolicitud key={s.id} s={s} />)}</ul>
        : <p className="vacio">No hay solicitudes pendientes. Cuando alguien pida una casa, te llegará un correo y aparecerá aquí.</p>}
      <h2 className="grupo">Historial</h2>
      <form action="/panel" role="search">
        <label className="buscar">
          <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4" /></svg>
          <span className="sr-only">Buscar en el historial</span>
          <input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Buscar: casa, centro, nombre o correo" />
        </label>
      </form>
      {historial.length
        ? <ul className="sols">{historial.map((s) => <TarjetaSolicitud key={s.id} s={s} />)}</ul>
        : <p className="vacio">{q ? `Nada coincide con «${q}».` : 'Todavía no hay solicitudes resueltas.'}</p>}
    </>
  );
}
