'use client';

import { useLinkStatus } from 'next/link';

export function Pendiente() {
  const { pending } = useLinkStatus();
  return pending ? <span className="pend" role="status" aria-label="Cargando" /> : null;
}
