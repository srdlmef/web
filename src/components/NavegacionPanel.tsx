'use client';

import Link from 'next/link';
import { Pendiente } from '@/components/Pendiente';
import { usePathname } from 'next/navigation';

const SECCIONES = [
  { href: '/panel', texto: 'Solicitudes' },
  { href: '/panel/ocupacion', texto: 'Ocupación' },
  { href: '/panel/casas', texto: 'Casas' },
  { href: '/panel/centros', texto: 'Centros' },
  { href: '/panel/actividades', texto: 'Actividades' },
  { href: '/panel/recursos', texto: 'Recursos' },
];

export function NavegacionPanel() {
  const ruta = usePathname();
  const actual = (href: string) =>
    (href === '/panel' ? ruta === href || ruta.startsWith('/panel/solicitudes/') : ruta === href || ruta.startsWith(`${href}/`)) ? 'page' : undefined;
  return (
    <nav className="ptabs" aria-label="Panel">
      {SECCIONES.map((s) => <Link key={s.href} className="ptab" href={s.href} aria-current={actual(s.href)}>{s.texto}<Pendiente /></Link>)}
    </nav>
  );
}
