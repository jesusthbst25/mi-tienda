// La lista de lo que se está acabando: [{ nombre, productoId?, catalogo? }].
import { normalizarTexto } from './precios.js';

const esLoMismo = (a, b) =>
  (a.productoId && a.productoId === b.productoId) || normalizarTexto(a.nombre) === normalizarTexto(b.nombre);

export const estaEnLista = (lista, item) => lista.some((x) => esLoMismo(x, item));

/** Un toque lo anota; otro toque lo saca. */
export const alternar = (lista, item) =>
  estaEnLista(lista, item) ? lista.filter((x) => !esLoMismo(x, item)) : [...lista, item];

/** El mensaje para WhatsApp. */
export const textoLista = (lista) => ['Falta comprar:', ...lista.map((x) => `• ${x.nombre}`)].join('\n');
