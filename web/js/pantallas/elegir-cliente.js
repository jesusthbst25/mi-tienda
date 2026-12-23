// ¿A quién? Tocar el nombre lo anota al toque (se puede deshacer).
import { estado, guardarCliente } from '../datos/estado.js';
import { saldoCliente, validarCliente } from '../logica/fiados.js';
import { normalizarTexto } from '../logica/precios.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { abrirHoja, refrescarHoja, refrescarRegion, enfocar } from '../ui/componentes.js';

const MUCHOS = 7; // con pocos clientes, el buscador estorba

/** Los de hace poco primero: suelen ser los que vuelven. */
function filasHTML(busqueda, modo, monto) {
  const q = normalizarTexto(busqueda);
  const ultimo = new Map();
  for (const m of estado.movimientos) if (!m.anulado && (ultimo.get(m.clienteId) ?? 0) < m.at) ultimo.set(m.clienteId, m.at);
  const filas = estado.clientes
    .map((c) => ({ c, saldo: saldoCliente(c.id, estado.movimientos) }))
    .filter(({ c, saldo }) => (!q || normalizarTexto(c.nombre).includes(q)) && (modo === 'fiar' || saldo > 0))
    .sort((a, b) => (ultimo.get(b.c.id) ?? b.c.creadoEn ?? 0) - (ultimo.get(a.c.id) ?? a.c.creadoEn ?? 0));
  if (!filas.length) return `<li class="lista-vacia">${q ? `No hay nadie llamado «${escapar(busqueda.trim())}».` : 'Nadie te debe.'}</li>`;
  return filas
    .map(({ c, saldo }) => {
      const noAlcanza = modo === 'abonar' && monto > saldo;
      return `<li><button type="button" class="fila" data-accion="elegir-cliente" data-id="${escapar(c.id)}" ${noAlcanza ? 'disabled' : ''}>
        <span class="fila-principal"><span class="fila-titulo">${escapar(c.nombre)}</span>${noAlcanza ? '<span class="fila-detalle">Debe menos que este Yape</span>' : ''}</span>
        <span class="fila-monto ${saldo > 0 ? 'tinta-fiado' : 'tinta-suave'}">${saldo > 0 ? formatearSoles(saldo) : 'Al día'}</span></button></li>`;
    })
    .join('');
}

const nuevoHTML = (s, monto) => `
  <h2 class="hoja-titulo">¿Cómo se llama?</h2>
  <form class="formulario" data-enviar="guardar-nuevo" novalidate>
    <input id="nuevo-nombre" class="entrada entrada-grande" data-entrada="nombre" value="${escapar(s.nombre)}" placeholder="Señora Rosa" aria-label="Nombre" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="done">
    <p class="campo-error" role="alert">${escapar(s.error)}</p>
    <button type="submit" class="boton-color tono-fiado">${ICONOS.fiado}<span>Fiarle ${formatearSoles(monto)}</span></button>
  </form>`;

/** modo "fiar" o "abonar"; alElegir(cliente) guarda. */
export function elegirCliente({ modo, monto, alElegir }) {
  const empezarNuevo = modo === 'fiar' && !estado.clientes.length;
  abrirHoja({
    deCuenta: modo === 'fiar',
    estado: { busqueda: '', nuevo: empezarNuevo, nombre: '', error: '' },
    render(s) {
      if (s.nuevo) return nuevoHTML(s, monto);
      return `
        <h2 class="hoja-titulo">${modo === 'fiar' ? '¿A quién le fías?' : '¿Quién pagó?'}</h2>
        <p class="hoja-pregunta">${formatearSoles(monto)}</p>
        ${modo === 'fiar' ? `<button type="button" class="boton-borde" data-accion="nuevo-cliente">${ICONOS.mas}<span>Alguien nuevo</span></button>` : ''}
        ${estado.clientes.length > MUCHOS ? `<input id="buscar-en-hoja" class="entrada" type="search" data-entrada="busqueda" value="${escapar(s.busqueda)}" placeholder="Buscar nombre" aria-label="Buscar nombre" autocomplete="off">` : ''}
        <ul class="lista" data-region="clientes">${filasHTML(s.busqueda, modo, monto)}</ul>`;
    },
    entradas: {
      busqueda(el, _ev, hoja) {
        hoja.estado.busqueda = el.value;
        refrescarRegion('clientes', filasHTML(el.value, modo, monto));
      },
      nombre(el, _ev, hoja) {
        hoja.estado.nombre = el.value;
      },
    },
    acciones: {
      async 'elegir-cliente'(el) {
        const cliente = estado.clientes.find((c) => c.id === el.dataset.id);
        if (cliente) await alElegir(cliente);
      },
      'nuevo-cliente'(_el, _ev, hoja) {
        Object.assign(hoja.estado, { nuevo: true, nombre: hoja.estado.busqueda.trim(), error: '' });
        refrescarHoja();
        enfocar('#nuevo-nombre');
      },
      async 'guardar-nuevo'(_el, _ev, hoja) {
        const nombre = hoja.estado.nombre.trim();
        const error = validarCliente({ nombre }, estado.clientes);
        if (error) {
          hoja.estado.error = error;
          refrescarHoja();
          return;
        }
        await alElegir(await guardarCliente({ nombre }));
      },
    },
  });
  if (empezarNuevo) enfocar('#nuevo-nombre');
}
