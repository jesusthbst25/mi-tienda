// Fiados: el cuaderno de la tienda. Quién debe y cuánto, el que más debe primero.
import { estado } from '../datos/estado.js';
import { saldoCliente } from '../logica/fiados.js';
import { normalizarTexto } from '../logica/precios.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { montoGrande, refrescarPantalla, ir } from '../ui/componentes.js';
import { formularioCliente } from './cliente.js';

const MUCHOS = 8;
let busqueda = '';

function filasHTML() {
  const q = normalizarTexto(busqueda);
  const filas = estado.clientes
    .filter((c) => !q || normalizarTexto(c.nombre).includes(q))
    .map((c) => ({ c, saldo: saldoCliente(c.id, estado.movimientos) }))
    .sort((a, b) => b.saldo - a.saldo || a.c.nombre.localeCompare(b.c.nombre, 'es'));
  if (!filas.length) return `<li class="renglon lista-vacia">No hay nadie llamado «${escapar(busqueda.trim())}».</li>`;
  return filas
    .map(
      ({ c, saldo }) => `<li class="renglon"><button type="button" data-accion="ver-cliente" data-id="${escapar(c.id)}">
        <span class="renglon-texto">${escapar(c.nombre)}</span>
        <span class="renglon-monto ${saldo > 0 ? 'tinta-fiado' : 'tinta-suave'}">${saldo > 0 ? formatearSoles(saldo) : 'Al día'}</span></button></li>`,
    )
    .join('');
}

function render() {
  const total = estado.clientes.reduce((suma, c) => suma + Math.max(0, saldoCliente(c.id, estado.movimientos)), 0);
  const nuevo = `<button type="button" class="boton-borde" data-accion="nuevo-cliente">${ICONOS.mas}<span>Agregar a alguien</span></button>`;
  if (!estado.clientes.length) {
    return `<section class="fiados"><div class="cuaderno"><div class="cuaderno-cabeza">
      <h1>Tu cuaderno de fiados</h1><p>Cuando fíes en Vender, aquí queda quién te debe y cuánto. Si ya tienes un cuaderno de papel, pasa tus deudas aquí.</p></div></div>${nuevo}</section>`;
  }
  return `
    <section class="fiados">
      <div class="cuaderno">
        <div class="cuaderno-cabeza"><p class="etiqueta">Te deben</p>${montoGrande(total, 'tinta-fiado')}</div>
        ${estado.clientes.length > MUCHOS ? `<div class="cuaderno-buscar"><input id="buscar-cliente" class="entrada" type="search" data-entrada="buscar" value="${escapar(busqueda)}" placeholder="Buscar nombre" aria-label="Buscar nombre" autocomplete="off" enterkeyhint="search"></div>` : ''}
        <ul class="renglones" data-region="lista">${filasHTML()}</ul>
      </div>
      ${nuevo}
    </section>`;
}

export default {
  id: 'fiados',
  render,
  acciones: {
    'ver-cliente': (el) => ir(`#/fiados/${el.dataset.id}`),
    'nuevo-cliente': () => formularioCliente(null, { alGuardar: (cliente) => ir(`#/fiados/${cliente.id}`) }),
  },
  entradas: {
    buscar(el) {
      busqueda = el.value;
      refrescarPantalla('lista', filasHTML());
    },
  },
};
