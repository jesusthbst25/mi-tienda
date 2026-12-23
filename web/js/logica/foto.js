// Fotos de los productos: qué se acepta, cómo se recorta y a cuáles les falta.
import { masVendidos } from './precios.js';
import { fotoCatalogo } from '../datos/catalogo.js';

/** Solo fotos que guardó la app: nunca una dirección de internet ni algo que no sea una imagen. */
export const fotoSana = (foto) => typeof foto === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(foto);

/** El cuadrado del centro. */
export function recorteCuadrado(ancho, alto) {
  const lado = Math.min(ancho, alto);
  return { x: Math.round((ancho - lado) / 2), y: Math.round((alto - lado) / 2), lado };
}

/** Los productos que solo tienen dibujo, primero los que más se venden. */
export const sinFoto = (productos) =>
  masVendidos(productos.filter((p) => !fotoSana(p.foto) && !fotoCatalogo(p)), productos.length);
