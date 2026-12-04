import { timingSafeEqual } from 'node:crypto';
import { enviarRecordatorio } from '@/lib/correo';
import { hoyMadrid } from '@/lib/fechas';

function autorizado(req: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return false;
  const esperado = Buffer.from(`Bearer ${secreto}`);
  const recibido = Buffer.from(req.headers.get('authorization') ?? '');
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

export async function GET(req: Request) {
  if (!autorizado(req)) return Response.json({ error: 'No autorizado' }, { status: 401 });
  try {
    return Response.json({ enviadas: await enviarRecordatorio(hoyMadrid()) });
  } catch (e) {
    console.error('Recordatorio diario fallido', e);
    return Response.json({ error: 'No se pudo enviar el recordatorio' }, { status: 500 });
  }
}
