// Franja que sale cuando llega un Yape. Ya quedó anotado como venta: solo se toca si era otra cosa.
// Si hay una cuenta escrita y no es seguro que sea su pago, la franja pregunta.
import { estado, noEsVenta, volverVenta, yapePagoFiado, anularMovimiento } from '../datos/estado.js';
import { yapeDeLaCuenta, yapePorPreguntar } from '../logica/yape.js';
import { deudorDelYape, saldoCliente } from '../logica/fiados.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { aviso, cifra, codigoHTML, redibujar, cerrarHoja } from '../ui/componentes.js';
import { haceCuanto } from '../ui/formato.js';
import { elegirCliente } from './elegir-cliente.js';
import { cuenta, cobrarConYape } from './vender.js';

const CINCO_MINUTOS = 5 * 60_000;
const MEDIA_HORA = 30 * 60_000;
const ocultos = new Set();
const noSonCuenta = new Set(); // el vendedor dijo que no eran de la cuenta

/** Lo que toca mostrar ahora: { tipo: 'pregunta' | 'dudoso' | 'llego', evento, mas } o null. */
function loActual() {
  const c = cuenta();
  if (yapeDeLaCuenta(estado.yapes, c)) return null; // se está cobrando solo
  const pregunta = yapePorPreguntar(
    estado.yapes.filter((e) => !noSonCuenta.has(e.id)),
    c,
  );
  if (pregunta) return { tipo: 'pregunta', evento: pregunta, mas: 0 };
  const lista = estado.yapes
    .filter((e) => {
      if (e.origen !== 'android' || ocultos.has(e.id)) return false;
      if (e.estado === 'dudoso') return !e.vinculo && c.ahora - e.at <= MEDIA_HORA;
      return Boolean(e.vinculo?.auto) && c.ahora - e.at <= CINCO_MINUTOS;
    })
    .sort((a, b) => b.at - a.at);
  if (!lista.length) return null;
  return { tipo: lista[0].estado === 'dudoso' ? 'dudoso' : 'llego', evento: lista[0], mas: lista.length - 1 };
}

/** El Yape que muestra la franja ahora. */
export const yapeEnBanda = () => loActual()?.evento ?? null;

const accion = (nombre, texto, e, clase = '') =>
  `<button type="button" class="${clase}" data-accion="${nombre}" data-id="${escapar(e.id)}">${texto}</button>`;

export function bandaYapeHTML() {
  const actual = loActual();
  if (!actual) return '';
  const { tipo, evento: e, mas } = actual;
  const nombre = `<strong>${escapar(e.nombre || 'Sin nombre')}</strong>`;
  const monto = `<div class="banda-fila"><p class="banda-monto"><span class="moneda">S/</span>${cifra(e.monto)}</p>${e.codigo ? codigoHTML(e.codigo) : ''}</div>`;
  const cerrar = `<button type="button" class="banda-cerrar" data-accion="yape-ocultar" data-id="${escapar(e.id)}" aria-label="Ocultar">${ICONOS.cerrar}</button>`;

  if (tipo === 'pregunta') {
    return `<p class="banda-titulo pregunta">¿Es el pago de esta cuenta?</p>${monto}
      <p class="banda-texto">${nombre}, ${haceCuanto(e.at)}</p>
      <div class="banda-acciones">${accion('yape-es-cuenta', 'Sí, cóbrala', e, 'principal')}${accion('yape-no-cuenta', 'No', e)}</div>`;
  }
  if (tipo === 'dudoso') {
    return `${cerrar}<p class="banda-titulo">Revisa tu Yape</p>
      <p class="banda-texto">Llegó un aviso de ${formatearSoles(e.monto)} que no se entiende bien. No lo anoté.</p>
      <div class="banda-acciones">${accion('yape-no-venta', 'Ya lo revisé', e)}</div>`;
  }
  const deudor = deudorDelYape(e, estado.clientes, estado.movimientos);
  if (deudor) {
    return `${cerrar}<p class="banda-titulo pregunta">¿${escapar(deudor.nombre)} pagó su fiado?</p>${monto}
      <p class="banda-texto debe">Te debe ${formatearSoles(saldoCliente(deudor.id, estado.movimientos))}. Por ahora está en tus ventas.</p>
      <div class="banda-acciones">${accion('yape-su-fiado', 'Sí, pagó su fiado', e, 'principal')}${accion('yape-ocultar', 'No, compró', e)}</div>`;
  }
  return `${cerrar}<p class="banda-titulo">Te yapearon${mas ? ` (y ${mas} más)` : ''}</p>${monto}
    <p class="banda-texto">${nombre}, ${haceCuanto(e.at)}. Ya está en tus ventas.</p>
    <div class="banda-acciones">${accion('yape-abono', 'Pagó un fiado', e)}${accion('yape-no-venta', 'No es venta', e)}</div>`;
}

const buscar = (el) => estado.yapes.find((e) => e.id === el.dataset.id);

async function anotarPago(evento, cliente) {
  const pago = await yapePagoFiado(evento.id, cliente.id);
  if (pago) aviso(`${cliente.nombre} pagó ${formatearSoles(evento.monto)} de su fiado`, { deshacer: () => anularMovimiento(pago.id) });
}

export const accionesYape = {
  async 'yape-es-cuenta'(el) {
    const e = buscar(el);
    if (e) await cobrarConYape(e);
  },
  'yape-no-cuenta'(el) {
    noSonCuenta.add(el.dataset.id);
    redibujar();
  },
  async 'yape-su-fiado'(el) {
    const e = buscar(el);
    const cliente = e && deudorDelYape(e, estado.clientes, estado.movimientos);
    if (cliente) await anotarPago(e, cliente);
  },
  'yape-abono'(el) {
    const e = buscar(el);
    if (!e?.vinculo?.auto) return;
    elegirCliente({
      modo: 'abonar',
      monto: e.monto,
      async alElegir(cliente) {
        await cerrarHoja();
        await anotarPago(e, cliente);
      },
    });
  },
  async 'yape-no-venta'(el) {
    const e = buscar(el);
    if (!e) return;
    await noEsVenta(e.id);
    if (e.estado === 'ok') aviso('Quitado de tus ventas', { deshacer: () => volverVenta(e.id) });
  },
  'yape-ocultar'(el) {
    ocultos.add(el.dataset.id);
    redibujar();
  },
};
