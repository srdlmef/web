import { Pendiente } from '@/components/Pendiente';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BuscadorRecursos } from '@/components/BuscadorRecursos';
import { VerImagen } from '@/components/VerImagen';
import { categoriasRecursos, recursosPublicos, type RecursoPublico } from '@/lib/consultas';

export const metadata: Metadata = { title: 'Recursos' };
export const dynamic = 'force-dynamic';

const ICONOS = {
  pdf: 'M6 3h8l4 4v14H6zM14 3v4h4',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3',
  imagen: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5a1.5 1.5 0 1 0 0-.01',
  web: 'M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1',
};
const TIPOS = {
  pdf: { clase: 'pdf', etiqueta: 'PDF', accion: 'Abrir PDF' },
  video: { clase: 'video', etiqueta: 'Vídeo', accion: 'Ver vídeo' },
  web: { clase: 'web', etiqueta: 'Web', accion: 'Abrir web' },
  imagen: { clase: 'imagen', etiqueta: 'Imagen', accion: '' },
} as const;

const esHttp = (u: string) => /^https?:\/\//i.test(u);

function Fila({ r }: { r: RecursoPublico }) {
  const t = TIPOS[r.tipo];
  return (
    <li className="rec">
      <span className={`rec-tipo rec-${t.clase}`}>
        <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONOS[r.tipo]} /></svg>
        <span>{t.etiqueta}</span>
      </span>
      <span className="rec-cuerpo"><span className="rec-tit">{r.titulo}</span>{r.descripcion && <span className="rec-desc saltos">{r.descripcion}</span>}</span>
      {r.tipo === 'imagen' && esHttp(r.url) && <VerImagen url={r.url} titulo={r.titulo} />}
      {r.tipo !== 'imagen' && esHttp(r.url) && <a className="rec-acc" href={r.url} target="_blank" rel="noopener noreferrer">{t.accion}<span className="sr-only"> (se abre en otra pestaña): {r.titulo}</span></a>}
    </li>
  );
}

export default async function Recursos({ searchParams }: PageProps<'/recursos'>) {
  const p = await searchParams;
  const q = (typeof p.q === 'string' ? p.q : '').trim().slice(0, 100);
  const cat = typeof p.categoria === 'string' && /^\d{1,9}$/.test(p.categoria) ? Number(p.categoria) : 0;

  const [categorias, grupos] = await Promise.all([categoriasRecursos(), recursosPublicos({ q, categoria: cat || undefined })]);
  const href = (id: number) => {
    const s = new URLSearchParams();
    if (q) s.set('q', q);
    if (id) s.set('categoria', String(id));
    return s.size ? `/recursos?${s}` : '/recursos';
  };

  return (
    <>
      <div className="cab">
        <h1>Recursos</h1>
        <p className="sub">Guiones, libros, vídeos y webs para los centros.</p>
      </div>
      <form action="/recursos" role="search">
        {cat > 0 && <input type="hidden" name="categoria" value={cat} />}
        <label className="buscar">
          <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4" /></svg>
          <span className="sr-only">Buscar recurso</span>
          <BuscadorRecursos q={q} categoria={cat} />
        </label>
      </form>
      <nav className="chips" aria-label="Categoría">
        <Link className="chip" href={href(0)} aria-current={cat ? undefined : 'page'}>Todo<Pendiente /></Link>
        {categorias.map((c) => (
          <Link key={c.id} className="chip" href={href(c.id)} aria-current={cat === c.id ? 'page' : undefined}>{c.nombre}<Pendiente /></Link>
        ))}
      </nav>
      {grupos.length
        ? grupos.map((g) => (
          <section key={g.categoria.id} className="rec-grupo">
            <h2 className="grupo">{g.categoria.nombre}</h2>
            <ul className="recs">{g.recursos.map((r) => <Fila key={r.id} r={r} />)}</ul>
          </section>
        ))
        : <p className="vacio">{q ? `Nada coincide con «${q}». Prueba con otra palabra.` : 'Todavía no hay recursos.'}</p>}
    </>
  );
}
