import type { Metadata } from 'next';
import { MarcoPanel } from '@/components/MarcoPanel';
import { requireAdmin } from '@/lib/admin';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Panel · San Rafael MEF', robots: { index: false } };

export default async function LayoutPanel({ children }: LayoutProps<'/panel'>) {
  return <MarcoPanel email={await requireAdmin()}>{children}</MarcoPanel>;
}
