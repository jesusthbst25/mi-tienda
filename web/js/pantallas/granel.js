// Lo que se vende por kilo: "un sol de azúcar" o "un cuarto de arroz".
import { gramosPorMonto, precioPorGramos, textoGramos } from '../logica/precios.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { imagenProducto } from '../ui/estante.js';
import { abrirHoja, refrescarHoja, pedirMonto, botonGrande } from '../ui/componentes.js';

const POR_PLATA = [50, 100, 200, 500];
const POR_PESO = [
  { gramos: 250, texto: '¼ kg' },
  { gramos: 500, texto: '½ kg' },
  { gramos: 1000, texto: '1 kg' },
  { gramos: 2000, texto: '2 kg' },
];

/** alElegir(monto, nombre): suma a la venta. alEditar(): cambia el precio. seAcaba: { texto, alTocar } */
export function calculadoraGranel(producto, { alElegir, alEditar = null, seAcaba = null }) {
  const nombreCon = (gramos) => `${producto.nombre} ${textoGramos(gramos)}`;
  const sumar = (monto, gramos) => alElegir(monto, nombreCon(gramos));
  abrirHoja({
    estado: { monto: 0, gramos: 0, porPeso: false },
    render(s) {
      const ficha = (texto, activa, datos) =>
        `<button type="button" class="ficha${activa ? ' activa' : ''}" data-accion="granel" ${datos}>${texto}</button>`;
      return `
        <div class="granel-cabeza">${imagenProducto(producto)}<div><h2 class="hoja-titulo">${escapar(producto.nombre)}</h2><p class="hoja-pregunta">${formatearSoles(producto.precio)} el kilo</p></div></div>
        <p class="campo-etiqueta">Te piden por plata</p>
        <div class="fichas">${POR_PLATA.map((m) => ficha(m < 100 ? '50 cént.' : `S/ ${m / 100}`, !s.porPeso && s.monto === m, `data-monto="${m}"`)).join('')}</div>
        <p class="campo-etiqueta">Te piden por peso</p>
        <div class="fichas">${POR_PESO.map((p) => ficha(p.texto, s.porPeso && s.gramos === p.gramos, `data-gramos="${p.gramos}"`)).join('')}</div>
        ${
          s.monto
            ? `<p class="granel-resultado" role="status">${s.porPeso ? `Cobra <strong>${formatearSoles(s.monto)}</strong>` : `Pésale <strong>${textoGramos(s.gramos)}</strong>`}</p>
               ${botonGrande({ accion: 'granel-sumar', texto: `Agregar ${formatearSoles(s.monto)}`, tono: 'tinta', icono: ICONOS.mas })}`
            : ''
        }
        <button type="button" class="boton-texto" data-accion="granel-otra">Otra cantidad de plata</button>
        ${alEditar ? `<div class="fila-enlaces"><button type="button" class="boton-texto" data-accion="granel-acaba">${seAcaba.texto}</button><button type="button" class="boton-texto" data-accion="granel-editar">Cambiar precio</button></div>` : ''}`;
    },
    acciones: {
      granel(el, _ev, hoja) {
        const porPeso = Boolean(el.dataset.gramos);
        const gramos = porPeso ? Number(el.dataset.gramos) : gramosPorMonto(producto.precio, Number(el.dataset.monto));
        const monto = porPeso ? precioPorGramos(producto.precio, gramos) : Number(el.dataset.monto);
        Object.assign(hoja.estado, { porPeso, gramos, monto });
        refrescarHoja();
      },
      async 'granel-sumar'(_el, _ev, hoja) {
        await sumar(hoja.estado.monto, hoja.estado.gramos);
      },
      'granel-otra'() {
        pedirMonto({
          titulo: `¿Cuánta plata de ${producto.nombre}?`,
          extraHTML: (m) => (m ? `<p class="granel-resultado" role="status">Pésale <strong>${textoGramos(gramosPorMonto(producto.precio, m))}</strong></p>` : ''),
          botones: () => [{ id: 'si', texto: 'Agregar', tono: 'tinta', icono: ICONOS.mas }],
          alElegir: (_id, m) => sumar(m, gramosPorMonto(producto.precio, m)),
        });
      },
      'granel-editar': () => alEditar(),
      'granel-acaba': () => seAcaba.alTocar(),
    },
  });
}
