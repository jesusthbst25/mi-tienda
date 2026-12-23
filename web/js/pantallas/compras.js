// Por comprar: se toca lo que se está acabando y la lista sale por WhatsApp.
import { estado, guardarAjustes } from '../datos/estado.js';
import { SECCIONES, delCatalogo, buscarCatalogo, enCatalogo, suCatalogo } from '../datos/catalogo.js';
import { alternar, estaEnLista, textoLista } from '../logica/compras.js';
import { buscarProductos, masVendidos, normalizarTexto } from '../logica/precios.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { imagenProducto } from '../ui/estante.js';
import { aviso, refrescarPantalla, vibrar } from '../ui/componentes.js';

const MAXIMO = 60;
let busqueda = '';

export const porComprar = () => estado.ajustes.compras ?? [];
export const itemDe = (p) => ({ productoId: p.id, nombre: p.nombre, ...(suCatalogo(p) ? { catalogo: suCatalogo(p).id } : {}) });
export const anotarCompra = (item) => guardarAjustes({ compras: alternar(porComprar(), item) });

/** La foto del producto como está ahora; si ya se borró, la del catálogo o el dibujo. */
const imagenDe = (item) => imagenProducto(estado.productos.find((p) => p.id === item.productoId) ?? item);

function listaHTML() {
  const lista = porComprar();
  if (!lista.length) {
    return `<div class="vacio"><h1>¿Qué se está acabando?</h1><p>Tócalo aquí abajo y se anota. Después mandas la lista por WhatsApp.</p></div>`;
  }
  return `<ul class="lista">${lista
    .map(
      (x, i) => `<li><button type="button" class="fila" data-accion="comprado" data-indice="${i}">${imagenDe(x)}
        <span class="fila-principal"><span class="fila-titulo">${escapar(x.nombre)}</span></span><span class="ya-compre">${ICONOS.listo}Ya compré</span></button></li>`,
    )
    .join('')}</ul>
    <a class="boton-color tono-efectivo" href="https://wa.me/?text=${encodeURIComponent(textoLista(lista))}" target="_blank" rel="noopener">${ICONOS.whatsapp}<span>Mandar por WhatsApp</span></a>`;
}

function estantesHTML() {
  const q = busqueda.trim();
  const lista = porComprar();
  const propios = q ? buscarProductos(estado.productos, q, (p) => suCatalogo(p)?.tambien ?? '') : masVendidos(estado.productos, estado.productos.length);
  const otros = (q ? buscarCatalogo(q) : estado.productos.length ? [] : SECCIONES.flatMap((s) => s.productos)).filter((c) => !enCatalogo(c, estado.productos));
  const tarjeta = (item, datos) => {
    const falta = estaEnLista(lista, item);
    return `<button type="button" class="articulo${falta ? ' falta' : ''}" data-accion="anotar" ${datos} aria-pressed="${falta}">
      ${imagenDe(item)}<span class="articulo-nombre">${escapar(item.nombre)}</span></button>`;
  };
  const conEseNombre = [...propios, ...otros].some((p) => normalizarTexto(p.nombre) === normalizarTexto(q));
  return `<div class="estantes sin-precio">
    ${propios.map((p) => tarjeta(itemDe(p), `data-producto="${escapar(p.id)}"`)).join('')}
    ${otros.slice(0, MAXIMO).map((c) => tarjeta({ nombre: c.nombre, catalogo: c.id }, `data-catalogo="${c.id}"`)).join('')}
    ${q && !conEseNombre ? `<button type="button" class="articulo articulo-nuevo" data-accion="anotar-escrito"><span class="articulo-mas">${ICONOS.mas}</span><span class="articulo-nombre">Anotar ${escapar(q)}</span></button>` : ''}</div>`;
}

export default {
  id: 'compras',
  titulo: () => 'Por comprar',
  render: () => `
    <section class="compras">
      <div data-region="lista" class="compras-lista">${listaHTML()}</div>
      <input id="buscar-compra" class="entrada" type="search" data-entrada="buscar" value="${escapar(busqueda)}" placeholder="¿Qué se está acabando?" aria-label="Buscar qué se está acabando" autocomplete="off" enterkeyhint="search">
      <div class="precios" data-region="estantes">${estantesHTML()}</div>
    </section>`,
  acciones: {
    async anotar(el) {
      const { producto, catalogo } = el.dataset;
      vibrar();
      await anotarCompra(producto ? itemDe(estado.productos.find((p) => p.id === producto)) : { nombre: delCatalogo(catalogo).nombre, catalogo });
    },
    async 'anotar-escrito'() {
      const nombre = busqueda.trim();
      busqueda = '';
      await anotarCompra({ nombre: nombre[0].toUpperCase() + nombre.slice(1) });
    },
    async comprado(el) {
      const antes = porComprar();
      const item = antes[Number(el.dataset.indice)];
      if (!item) return;
      await anotarCompra(item);
      aviso(`${item.nombre}: comprado`, { deshacer: () => guardarAjustes({ compras: antes }) });
    },
  },
  entradas: {
    buscar(el) {
      busqueda = el.value;
      refrescarPantalla('estantes', estantesHTML());
    },
  },
};
