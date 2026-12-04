import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { esAdmin } from '@/lib/admin';
import { carpetaDe, MAX_BYTES, TIPOS_SUBIDA } from '@/lib/subidas';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;
    const r = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!esAdmin((await auth())?.user?.email)) throw new Error('No autorizado.');
        return { allowedContentTypes: [...TIPOS_SUBIDA[carpetaDe(pathname)]], maximumSizeInBytes: MAX_BYTES, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(r);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 400 });
  }
}
