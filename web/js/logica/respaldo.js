// La copia que se guarda sola: cuándo toca, y cómo leer una sin arriesgar lo que ya hay.
export const CADA_CUANTO = 5 * 60_000;

/** Guardar cada venta sería mucho: si hubo cambios, cada 5 minutos y siempre al salir de la app. */
export function tocaRespaldar({ pendiente, ultimo, ahora, alSalir }) {
  return pendiente && (alSalir || ahora - ultimo >= CADA_CUANTO);
}

/** Error con un mensaje que se le puede mostrar tal cual al vendedor. */
export function errorUsuario(mensaje) {
  const error = new Error(mensaje);
  error.paraUsuario = true;
  return error;
}

const clavesSanas = (nombre, lista) =>
  Array.isArray(lista) && lista.every((r) => typeof r?.[nombre === 'ajustes' ? 'clave' : 'id'] === 'string');

/** Revisa la copia sin tocar nada: { datos, exportadoEn, tienda }. */
export function leerCopia(texto) {
  let copia = null;
  try {
    copia = JSON.parse(texto);
  } catch {
    // Se avisa abajo.
  }
  const datos = copia?.app === 'mi-tienda' && copia.datos ? copia.datos : null;
  const general = Array.isArray(datos?.ajustes) ? datos.ajustes.find((a) => a?.clave === 'general') : null;
  if (!general || !Object.entries(datos).every(([nombre, lista]) => clavesSanas(nombre, lista))) {
    throw errorUsuario('Ese archivo no es una copia de Mi Tienda.');
  }
  return { datos, exportadoEn: Number(copia.exportadoEn) || 0, tienda: general.tienda || 'Mi Tienda' };
}
