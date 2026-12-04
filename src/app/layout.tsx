import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Bitter, Source_Sans_3 } from 'next/font/google';
import { Navegacion } from '@/components/Navegacion';
import './globals.css';

const head = Bitter({ variable: '--font-head', subsets: ['latin'], weight: ['500', '700', '800'], fallback: ['Georgia', 'serif'] });
const body = Source_Sans_3({ variable: '--font-body', subsets: ['latin'], weight: ['400', '500', '600', '700'], fallback: ['system-ui', 'sans-serif'] });

export const metadata: Metadata = { title: 'San Rafael MEF' };
export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#f4f6fb' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${head.variable} ${body.variable}`}>
      <body>
        <Navegacion />
        <main>{children}</main>
        <footer className="pie"><Link href="/panel">Acceso responsable</Link></footer>
      </body>
    </html>
  );
}
