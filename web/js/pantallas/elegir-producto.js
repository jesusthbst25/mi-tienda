// Señalar un producto: el de un código nuevo o el que no se entendió al hablar.
import { estado } from '../datos/estado.js';
import { delCatalogo, enCatalogo, buscarCatalogo, suCatalogo } from '../datos/catalogo.js';
import { buscarProductos, masVendidos } from '../logica/precios.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { articuloHTML, imagenProducto, precioTexto } from '../ui/estante.js';
import { abrirHoja, refrescarRegion, botonGrande } from '../ui/componentes.js';
import { delCatalogoHTML } from './elegir.js';
import { ponerPrecio } from './poner-precio.js';
import { formularioProducto } from './producto.js';

const MAXIMO = 30;

/**
 * opciones: los más probables (salen primero). codigos: los que se le guardan al producto nuevo.
 * nombreNuevo: cómo se llama el que se leyó, si se sabe; sale primero, listo para agregarlo.
 * alElegir(producto): se llama con la hoja abierta si ya existía, o cerrada si recién se le puso precio.
 */
export function elegirProducto({ titulo, pregunta = '', busqueda = '', opciones = null, codigos = [], nombreNuevo = '', alElegir }) {
  const resultados = (q) => {
    const propios = q
      ? buscarProductos(estado.productos, q, (p) => suCatalogo(p)?.tambien ?? '')
      : (opciones ?? masVendidos(estado.productos, MAXIMO));
    const nuevos = q ? buscarCatalogo(q).filter((item) => !enCatalogo(item, estado.productos)) : [];
    const nombre = q || nombreNuevo;
    const agregar = `<button type="button" class="articulo articulo-nuevo" data-accion="nuevo"><span class="articulo-mas">${ICONOS.mas}</span>
        <span class="articulo-nombre">${nombre ? `Agregar ${escapar(nombre)}` : 'Es otro'}</span></button>`;
    return `${nombreNuevo && !q ? agregar : ''}
      ${propios.slice(0, MAXIMO).map((p) => articuloHTML(p, 'este')).join('')}
      ${nuevos.slice(0, MAXIMO).map((item) => delCatalogoHTML(item, 'del-catalogo')).join('')}
      ${nombreNuevo && !q ? '' : agregar}`;
  };
  abrirHoja({
    estado: { busqueda },
    render: (s) => `
      <h2 class="hoja-titulo">${escapar(titulo)}</h2>
      ${pregunta ? `<p class="hoja-pregunta">${escapar(pregunta)}</p>` : ''}
      <input id="buscar-este" class="entrada" type="search" data-entrada="buscar" value="${escapar(s.busqueda)}" placeholder="Escribe cómo se llama" aria-label="Buscar producto" autocomplete="off" enterkeyhint="search">
      <div class="estantes" data-region="este">${resultados(s.busqueda.trim())}</div>`,
    entradas: {
      buscar(el, _ev, hoja) {
        hoja.estado.busqueda = el.value;
        refrescarRegion('este', resultados(el.value.trim()));
      },
    },
    acciones: {
      este: (el) => alElegir(estado.productos.find((p) => p.id === el.dataset.id)),
      'del-catalogo': (el) => ponerPrecio(delCatalogo(el.dataset.id), { codigos, alGuardar: alElegir }),
      nuevo(_el, _ev, hoja) {
        formularioProducto(null, hoja.estado.busqueda.trim() || nombreNuevo, { codigos, alGuardar: alElegir });
      },
    },
  });
}

/** El código es conocido y ese producto ya tiene precio: se enseña y basta un sí. dice: el nombre exacto de lo leído. */
export function esEsteProducto(producto, { dice = '', alElegir, alNegar }) {
  abrirHoja({
    render: () => `
      <div class="granel-cabeza">${imagenProducto(producto)}<div>
        <h2 class="hoja-titulo">¿Es ${escapar(producto.nombre)}?</h2>
        <p class="hoja-pregunta">${precioTexto(producto)}</p></div></div>
      ${dice ? `<p class="hoja-pregunta">El código dice: ${escapar(dice)}</p>` : ''}
      ${botonGrande({ accion: 'si-es', texto: 'Sí, es ese', tono: 'tinta', icono: ICONOS.listo })}
      <button type="button" class="boton-texto" data-accion="es-otro">No, es otro</button>`,
    acciones: {
      'si-es': () => alElegir(producto),
      'es-otro': () => alNegar(),
    },
  });
}
