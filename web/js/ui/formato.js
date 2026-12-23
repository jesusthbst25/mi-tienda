// Fechas y horas como se dicen en Perú.
const formatoHora = new Intl.DateTimeFormat('es-PE', { hour: 'numeric', minute: '2-digit' });
const formatoFecha = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });

const formatoDia = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short' });

export const hora = (at) => formatoHora.format(at);

/** "9 dic." para el cuaderno de fiados. */
export const fechaCorta = (at) => formatoDia.format(at);

function mismoDia(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "hoy 7:05 p. m.", "ayer 9:10 a. m." o "lun, 9 dic. 7:05 p. m." */
export function cuando(at, ahora = Date.now()) {
  const fecha = new Date(at);
  const hoy = new Date(ahora);
  const ayer = new Date(ahora - 24 * 60 * 60 * 1000);
  if (mismoDia(fecha, hoy)) return `hoy ${hora(at)}`;
  if (mismoDia(fecha, ayer)) return `ayer ${hora(at)}`;
  return `${formatoFecha.format(at)} ${hora(at)}`;
}

/** "hace 3 min", "hace 2 h", "hace 4 días". */
export function haceCuanto(at, ahora = Date.now()) {
  const minutos = Math.max(0, Math.round((ahora - at) / 60000));
  if (minutos < 1) return 'recién';
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.round(horas / 24);
  return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
}
