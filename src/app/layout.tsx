import type { Metadata, Viewport } from 'next';
import { Bitter, Source_Sans_3 } from 'next/font/google';
import { Navegacion } from '@/components/Navegacion';
import { Pie } from '@/components/Pie';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

const head = Bitter({ variable: '--font-head', subsets: ['latin'], weight: ['500', '700', '800'], fallback: ['Georgia', 'serif'] });
const body = Source_Sans_3({ variable: '--font-body', subsets: ['latin'], weight: ['400', '500', '600', '700'], fallback: ['system-ui', 'sans-serif'] });

export const metadata: Metadata = { title: { default: 'San Rafael MEF', template: '%s · San Rafael MEF' } };
export const viewport: Viewport = { viewportFit: 'cover', themeColor: '#f4f6fb' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${head.variable} ${body.variable}`}>
      <body>
        <Navegacion />
        <main>{children}</main>
        <Pie />
        <Analytics />
      </body>
    </html>
  );
}
