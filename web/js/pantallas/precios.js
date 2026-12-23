// Precios: los estantes de la tienda. Buscar, ver el precio, vender o cambiarlo.
import { estado } from '../datos/estado.js';
import { suCatalogo } from '../datos/catalogo.js';
import { estaEnLista } from '../logica/compras.js';
import { buscarProductos } from '../logica/precios.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { sinFoto } from '../logica/foto.js';
import { articuloHTML, imagenProducto } from '../ui/estante.js';
import { hayCamara } from '../ui/camara.js';
import { abrirHoja, cerrarHoja, montoGrande, botonGrande, refrescarPantalla, ir, aviso } from '../ui/componentes.js';
import { calculadoraGranel } from './granel.js';
import { formularioProducto } from './producto.js';
import { fotosSeguidas } from './fotos.js';
import { elegirBuscando } from './elegir.js';
import { porComprar, itemDe, anotarCompra } from './compras.js';
import { agregarAlTotal } from './vender.js';

let busqueda = '';

function estantesHTML() {
  const lista = buscarProductos(estado.productos, busqueda, (p) => suCatalogo(p)?.tambien ?? '');
  const nombre = busqueda.trim();
  const nuevo = `<button type="button" class="articulo articulo-nuevo" data-accion="elegir" data-nombre="${escapar(lista.length ? '' : nombre)}">
    <span class="articulo-mas">${ICONOS.mas}</span><span class="articulo-nombre">${lista.length || !nombre ? 'Agregar' : `Agregar ${escapar(nombre)}`}</span></button>`;
  const compras = porComprar();
  return lista.map((p) => articuloHTML(p, 'ver-producto', estaEnLista(compras, itemDe(p)) ? ' falta' : '')).join('') + nuevo;
}

function render() {
  const compras = porComprar().length;
  const faltan = hayCamara() ? sinFoto(estado.productos).length : 0;
  return `
    <section class="precios">
      ${
        estado.productos.length
          ? `<input id="buscar-producto" class="entrada" type="search" data-entrada="buscar" value="${escapar(busqueda)}" placeholder="¿Qué buscas?" aria-label="Buscar producto" autocomplete="off" enterkeyhint="search">`
          : `<div class="vacio"><h1>Llena tus estantes</h1><p>Toca lo que vendes y ponle su precio. Las fotos ya están puestas.</p></div>
            ${botonGrande({ accion: 'elegir', texto: 'Elegir lo que vendo', tono: 'tinta', icono: ICONOS.precios })}`
      }
      ${
        estado.productos.length
          ? `<div class="ayudas">
              <button type="button" class="ayuda" data-accion="elegir">${ICONOS.mas}<span>Agregar</span></button>
              <button type="button" class="ayuda" data-accion="ir" data-ruta="#/precios/compras">${ICONOS.compras}<span>Por comprar</span>${compras ? `<b class="numerito">${compras}</b>` : ''}</button></div>`
          : `<button type="button" class="boton-borde" data-accion="ir" data-ruta="#/precios/compras">${ICONOS.compras}<span>Anotar lo que falta comprar</span></button>`
      }
      ${estado.productos.length ? `<div class="estantes" data-region="estantes">${estantesHTML()}</div>` : ''}
      ${faltan ? `<button type="button" class="boton-borde poner-fotos" data-accion="poner-fotos">${ICONOS.camara}<span>${faltan === 1 ? 'Tómale foto al que falta' : `Tómales foto a los ${faltan} que faltan`}</span></button>` : ''}
    </section>`;
}

async function vender(producto, monto, nombre) {
  agregarAlTotal(monto, nombre, producto.id);
  await cerrarHoja();
  ir('#/vender');
}

/** Lo apunta en «Por comprar», o lo saca si ya estaba. */
async function anotar(producto) {
  const item = itemDe(producto);
  const estaba = estaEnLista(porComprar(), item);
  await cerrarHoja();
  await anotarCompra(item);
  aviso(estaba ? `${producto.nombre} ya no falta` : `${producto.nombre}: por comprar`, { deshacer: () => anotarCompra(item) });
}

function verProducto(producto) {
  if (producto.unidad === 'kilo') {
    calculadoraGranel(producto, {
      alElegir: (monto, nombre) => vender(producto, monto, nombre),
      alEditar: () => formularioProducto(producto),
      seAcaba: { texto: estaEnLista(porComprar(), itemDe(producto)) ? 'Ya no falta' : 'Se está acabando', alTocar: () => anotar(producto) },
    });
    return;
  }
  abrirHoja({
    render: () => `
      <div class="producto-dibujo">${imagenProducto(producto)}</div>
      <h2 class="hoja-titulo centro">${escapar(producto.nombre)}</h2>
      ${montoGrande(producto.precio, 'centro')}
      ${botonGrande({ accion: 'vender-producto', texto: 'Vender', tono: 'tinta', icono: ICONOS.vender })}
      <button type="button" class="boton-borde" data-accion="se-acaba">${ICONOS.compras}<span>${estaEnLista(porComprar(), itemDe(producto)) ? 'Ya no falta' : 'Se está acabando'}</span></button>
      <button type="button" class="boton-texto" data-accion="editar-producto">Cambiar precio o foto</button>`,
    acciones: {
      'vender-producto': () => vender(producto, producto.precio, producto.nombre),
      'editar-producto': () => formularioProducto(producto),
      'se-acaba': () => anotar(producto),
    },
  });
}

export default {
  id: 'precios',
  render,
  acciones: {
    'poner-fotos': fotosSeguidas,
    elegir(el) {
      elegirBuscando(el.dataset.nombre ?? '');
      ir('#/precios/elegir');
    },
    'ver-producto'(el) {
      const producto = estado.productos.find((p) => p.id === el.dataset.id);
      if (producto) verProducto(producto);
    },
  },
  entradas: {
    buscar(el) {
      busqueda = el.value;
      refrescarPantalla('estantes', estantesHTML());
    },
  },
};
