export const direccionDe = (fd: FormData) => {
  const d = fd.get('direccion');
  return d === 'arriba' || d === 'abajo' ? d : null;
};

export async function intercambiar(ids: number[], id: number, direccion: 'arriba' | 'abajo', actualizar: (id: number, orden: number) => Promise<unknown>) {
  const i = ids.indexOf(id);
  const j = direccion === 'arriba' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [orden, x] of ids.entries()) await actualizar(x, orden);
}
