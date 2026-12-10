'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Pendiente } from './Pendiente';
import { Pez } from './Pez';

const ICONOS = {
  cal: 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  casa: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  libro: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
};

const SECCIONES = [
  { href: '/', texto: 'Calendario', icono: ICONOS.cal },
  { href: '/casas', texto: 'Casas', icono: ICONOS.casa },
  { href: '/recursos', texto: 'Recursos', icono: ICONOS.libro },
];

export function Navegacion() {
  const ruta = usePathname();
  const actual = (href: string) =>
    (href === '/' ? ruta === '/' : ruta === href || ruta.startsWith(`${href}/`)) ? 'page' : undefined;
  return (
    <>
      <header className="top">
        <div className="top-in">
          <Link className="marca" href="/"><Pez /><span>San Rafael MEF</span><Pendiente /></Link>
          <nav className="nav-top" aria-label="Secciones">
            {SECCIONES.map((s) => <Link key={s.href} href={s.href} aria-current={actual(s.href)}>{s.texto}<Pendiente /></Link>)}
          </nav>
        </div>
      </header>
      <nav className="tabbar" aria-label="Secciones">
        {SECCIONES.map((s) => (
          <Link key={s.href} href={s.href} aria-current={actual(s.href)}>
            <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={s.icono} /></svg>
            <span>{s.texto}</span><Pendiente />
          </Link>
        ))}
      </nav>
    </>
  );
}
