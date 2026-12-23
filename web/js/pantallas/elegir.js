// Elige lo que vendes: las fotos de la tienda por secciones. Se toca una y solo se escribe el precio.
import { estado } from '../datos/estado.js';
import { SECCIONES, delCatalogo, enCatalogo, buscarCatalogo } from '../datos/catalogo.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { imagenProducto, precioTexto } from '../ui/estante.js';
import { refrescarPantalla, redibujar } from '../ui/componentes.js';
import { ponerPrecio } from './poner-precio.js';
import { formularioProducto } from './producto.js';

const MAXIMO = 60; // buscando «a» saldría todo
let seccion = SECCIONES[0].id;
let busqueda = '';

/** Desde el buscador de Precios: se entra con lo que ya se escribió. */
export const elegirBuscando = (texto) => { busqueda = texto.trim(); };

/** Con precio, si ya está en la tienda; si no, con el cartelito por llenar. */
export function delCatalogoHTML(item, accion) {
  const suyo = enCatalogo(item, estado.productos);
  return `<button type="button" class="articulo${suyo ? '' : ' por-llenar'}" data-accion="${accion}" data-id="${escapar(item.id)}">
    ${imagenProducto(suyo ?? { nombre: item.nombre, catalogo: item.id })}
    <span class="articulo-precio">${suyo ? precioTexto(suyo) : '¿Precio?'}</span><span class="articulo-nombre">${escapar(suyo?.nombre ?? item.nombre)}</span></button>`;
}

function estantesHTML() {
  const q = busqueda.trim();
  const lista = q ? buscarCatalogo(q).slice(0, MAXIMO) : SECCIONES.find((s) => s.id === seccion).productos;
  const i = SECCIONES.findIndex((s) => s.id === seccion);
  const sigue = SECCIONES[i + 1];
  return `<div class="estantes">${lista.map((p) => delCatalogoHTML(p, 'elegir')).join('')}
      <button type="button" class="articulo articulo-nuevo" data-accion="otro">
        <span class="articulo-mas">${ICONOS.mas}</span><span class="articulo-nombre">${q ? `Agregar ${escapar(q)}` : 'Otro que no está'}</span></button></div>
    ${q || !sigue ? '' : `<button type="button" class="boton-borde" data-accion="seccion" data-id="${sigue.id}"><span>Sigue: ${escapar(sigue.nombre)}</span></button>`}`;
}

const seccionesHTML = () =>
  busqueda.trim()
    ? ''
    : `<div class="secciones" role="group" aria-label="Secciones">${SECCIONES.map((s) => {
        const cuantos = s.productos.filter((p) => enCatalogo(p, estado.productos)).length;
        return `<button type="button" class="seccion" data-accion="seccion" data-id="${s.id}" aria-pressed="${s.id === seccion}">${escapar(s.nombre)}${cuantos ? ` <b>${cuantos}</b>` : ''}</button>`;
      }).join('')}</div>`;

export default {
  id: 'elegir',
  titulo: () => 'Elige lo que vendes',
  render: () => `
    <section class="elegir">
      <input id="buscar-catalogo" class="entrada" type="search" data-entrada="buscar" value="${escapar(busqueda)}" placeholder="¿Qué buscas?" aria-label="Buscar en el catálogo" autocomplete="off" enterkeyhint="search">
      <div data-region="secciones">${seccionesHTML()}</div>
      <div class="precios" data-region="estantes">${estantesHTML()}</div>
    </section>`,
  alPintar() {
    document.querySelector('.seccion[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  },
  acciones: {
    elegir: (el) => ponerPrecio(delCatalogo(el.dataset.id)),
    otro: () => formularioProducto(null, busqueda.trim()),
    seccion(el) {
      seccion = el.dataset.id;
      redibujar();
      document.getElementById('pantalla').scrollTop = 0;
    },
  },
  entradas: {
    buscar(el) {
      busqueda = el.value;
      refrescarPantalla('secciones', seccionesHTML());
      refrescarPantalla('estantes', estantesHTML());
    },
  },
};
