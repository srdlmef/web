import { put } from '@vercel/blob';

const MAX_BYTES = 10 * 1024 * 1024;

export async function subirFichero(f: File, carpeta: 'casas' | 'recursos'): Promise<string> {
  const valido = carpeta === 'casas' ? f.type.startsWith('image/') : f.type === 'application/pdf';
  if (!valido) throw new Error(carpeta === 'casas' ? 'Sube una imagen.' : 'Sube un PDF.');
  if (f.size === 0 || f.size > MAX_BYTES) throw new Error('El fichero no puede superar los 10 MB.');
  const { url } = await put(`${carpeta}/${f.name}`, f, { access: 'public', addRandomSuffix: true });
  return url;
}
