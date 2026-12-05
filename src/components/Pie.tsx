'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Pie() {
  if (usePathname().startsWith('/panel')) return null;
  return <footer className="pie"><Link href="/panel">Acceso responsable</Link></footer>;
}
