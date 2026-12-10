const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

export type TonoCorreo = 'marca' | 'ok' | 'aviso';
const COLOR: Record<TonoCorreo, string> = { marca: '#2446b3', ok: '#1f7a4d', aviso: '#b3261e' };

export type CorreoHtml = {
  etiqueta: string;
  titulo: string;
  intro?: string;
  filas?: [string, string][];
  boton?: { texto: string; url: string };
  tono?: TonoCorreo;
};

export function correoHtml({ etiqueta, titulo, intro, filas = [], boton, tono = 'marca' }: CorreoHtml): string {
  const color = COLOR[tono];
  const fuente = "font-family:'Source Sans 3',Helvetica,Arial,sans-serif";
  const tabla = filas.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0;background:#f4f6fb;border-left:4px solid ${color};border-radius:0 8px 8px 0">${filas
        .map(
          ([k, v]) =>
            `<tr><td style="padding:10px 0 10px 18px;width:34%;vertical-align:top;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#4f5878">${esc(k)}</td><td style="padding:10px 18px 10px 8px;font-size:15px;font-weight:600;color:#18214a">${esc(v)}</td></tr>`,
        )
        .join('')}</table>`
    : '';
  const cta = boton
    ? `<p style="margin:24px 0 0"><a href="${esc(boton.url)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:10px">${esc(boton.texto)}</a></p>`
    : '';
  return `<!doctype html><html lang="es"><body style="margin:0;padding:24px 12px;background:#e9edf6;${fuente}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${color};padding:14px 28px;color:#ffffff;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase">${esc(etiqueta)}</td></tr>
<tr><td style="padding:28px;color:#18214a;font-size:16px;line-height:1.5">
<h1 style="margin:0;font-size:22px;line-height:1.3;color:#18214a">${esc(titulo)}</h1>
${intro ? `<p style="margin:12px 0 0;color:#4f5878">${esc(intro)}</p>` : ''}${tabla}${cta}
</td></tr>
<tr><td style="padding:16px 28px;background:#f4f6fb;color:#4f5878;font-size:13px">San Rafael MEF</td></tr>
</table></td></tr></table></body></html>`;
}
