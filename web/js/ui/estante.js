// Un producto parado en el estante, con su cartelito de precio.
import { fotoSana } from '../logica/foto.js';
import { fotoCatalogo } from '../datos/catalogo.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from './escapar.js';
import { dibujoProducto } from './dibujos.js';

/** La foto que le tomaron; si no, la del catálogo; si no, el dibujo que le toca por su nombre. */
export function imagenProducto(p) {
  const foto = fotoSana(p.foto) ? p.foto : fotoCatalogo(p);
  return foto ? `<img class="dibujo foto" src="${foto}" data-nombre="${escapar(p.nombre)}" alt="" decoding="sync">` : dibujoProducto(p.nombre);
}

/** La foto no cargó (en un navegador sin internet, si nunca se había visto): queda el dibujo. */
export function fotoCaida(imagen) {
  if (imagen.dataset?.nombre) imagen.outerHTML = dibujoProducto(imagen.dataset.nombre);
}

export const precioTexto = (p) => `${formatearSoles(p.precio)}${p.unidad === 'kilo' ? ' kg' : ''}`;

export const articuloHTML = (p, accion, clase = '') => `<button type="button" class="articulo${clase}" data-accion="${accion}" data-id="${escapar(p.id)}">
  ${imagenProducto(p)}<span class="articulo-precio">${precioTexto(p)}</span><span class="articulo-nombre">${escapar(p.nombre)}</span></button>`;
