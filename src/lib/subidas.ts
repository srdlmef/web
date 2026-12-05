import { put } from '@vercel/blob';

export const MAX_BYTES = 10 * 1024 * 1024;

const IMAGENES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;

export const TIPOS_SUBIDA = {
  casas: IMAGENES,
  recursos: ['application/pdf', ...IMAGENES],
} as const;

export type Carpeta = keyof typeof TIPOS_SUBIDA;

export function carpetaDe(pathname: string): Carpeta {
  const c = pathname.split('/')[0];
  if (c !== 'casas' && c !== 'recursos') throw new Error('Carpeta no permitida.');
  return c;
}

export function esUrlBlob(url: string, carpeta: Carpeta): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com') && u.pathname.startsWith(`/${carpeta}/`);
  } catch {
    return false;
  }
}

export async function subirFichero(f: File, carpeta: Carpeta): Promise<string> {
  if (!(TIPOS_SUBIDA[carpeta] as readonly string[]).includes(f.type)) throw new Error(carpeta === 'casas' ? 'Sube una imagen JPG, PNG, WebP o AVIF.' : 'Sube un PDF o una imagen.');
  if (f.size === 0 || f.size > MAX_BYTES) throw new Error('El fichero no puede superar los 10 MB.');
  const { url } = await put(`${carpeta}/${f.name}`, f, { access: 'public', addRandomSuffix: true });
  return url;
}
