// Todo texto que venga de un aviso o que escriba alguien pasa por aquí antes de ir al HTML.
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapar(texto) {
  if (texto == null) return '';
  return String(texto).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
}
