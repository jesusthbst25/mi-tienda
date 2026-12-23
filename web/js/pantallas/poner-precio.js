// Un producto del catálogo: solo falta su precio. Si ya se vende, sirve para cambiarlo.
import { estado, guardarProducto, borrarProducto } from '../datos/estado.js';
import { enCatalogo } from '../datos/catalogo.js';
import { totalExpresion } from '../logica/teclado.js';
import { formatearSoles } from '../logica/dinero.js';
import { imagenProducto } from '../ui/estante.js';
import { pedirMonto, cerrarHoja, aviso } from '../ui/componentes.js';

/** item: línea del catálogo. codigos: los de barras que ya se leyeron. alGuardar(producto): qué sigue. alNegar(): no era ese. */
export function ponerPrecio(item, { codigos = [], alGuardar = null, alNegar = null, unidad = null, inicial = 0 } = {}) {
  const actual = enCatalogo(item, estado.productos);
  const por = unidad ?? actual?.unidad ?? item.unidad;
  const otra = por === 'kilo' ? 'unidad' : 'kilo';
  pedirMonto({
    imagen: imagenProducto(actual ?? { nombre: item.nombre, catalogo: item.id }),
    titulo: actual?.nombre ?? item.nombre,
    pregunta: por === 'kilo' ? '¿A cuánto el kilo?' : '¿A cuánto lo vendes?',
    inicial: inicial || (actual?.precio ?? 0),
    botones: () => [{ id: 'si', texto: 'Guardar', tono: 'tinta' }],
    pieHTML: `<div class="fila-enlaces"><button type="button" class="boton-texto" data-accion="otra-unidad">Se vende por ${otra}</button>
      ${alNegar ? '<button type="button" class="boton-texto" data-accion="no-era">No es ese producto</button>' : ''}
      ${actual ? '<button type="button" class="boton-texto peligro" data-accion="ya-no">Ya no lo vendo</button>' : ''}</div>`,
    acciones: {
      'otra-unidad'(_el, _ev, hoja) {
        ponerPrecio(item, { codigos, alGuardar, alNegar, unidad: otra, inicial: totalExpresion(hoja.estado.expresion) });
      },
      'no-era': () => alNegar(),
      async 'ya-no'() {
        await cerrarHoja();
        await borrarProducto(actual.id);
        aviso(`${actual.nombre} ya no está`, { deshacer: () => guardarProducto(actual) });
      },
    },
    async alElegir(_id, precio) {
      const producto = await guardarProducto({
        ...(actual ? { id: actual.id } : { nombre: item.nombre }),
        catalogo: item.id,
        precio,
        unidad: por,
        ...(codigos.length ? { codigos: [...(actual?.codigos ?? []), ...codigos] } : {}),
      });
      await cerrarHoja();
      if (alGuardar) await alGuardar(producto);
      else aviso(`${producto.nombre}: ${formatearSoles(precio)}`);
    },
  });
}
