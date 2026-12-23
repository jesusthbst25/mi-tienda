// Estado de la app y sus acciones. Cada acción guarda primero y luego avisa a las pantallas.
import * as db from './db.js';
import { turnoAbierto, resumenTurno, resultadoCuadre, esOtroDia } from '../logica/caja.js';
import { disponible, VENTANA_COBRO } from '../logica/yape.js';
import { leerCopia } from '../logica/respaldo.js';

const DOS_DIAS = 2 * 24 * 60 * 60 * 1000;

export const estado = {
  listo: false,
  ajustes: {
    clave: 'general',
    configurado: false,
    tienda: '',
    vendedores: [],
    vendedor: '',
    yape: '',
    voz: true,
  },
  productos: [],
  clientes: [],
  movimientos: [],
  turnos: [],
  turno: null,
  ventas: [],
  gastos: [],
  yapes: [],
};

const oyentes = new Set();
export function alCambiar(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
function avisar() {
  for (const fn of oyentes) fn();
}

export function nuevoId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function vendedorActual() {
  return estado.ajustes.vendedor || estado.ajustes.vendedores[0] || '';
}

export async function cargar() {
  await db.abrir();
  const general = await db.obtener('ajustes', 'general');
  if (general) estado.ajustes = { ...estado.ajustes, ...general };
  [estado.productos, estado.clientes, estado.movimientos, estado.turnos] = await Promise.all([
    db.todos('productos'),
    db.todos('clientes'),
    db.todos('movimientos'),
    db.todos('turnos'),
  ]);
  estado.turno = turnoAbierto(estado.turnos);
  await cargarTurno();
  estado.listo = true;
  avisar();
}

async function cargarTurno() {
  if (estado.turno) {
    estado.ventas = await db.porIndice('ventas', 'turnoId', estado.turno.id);
    estado.gastos = await db.porIndice('gastos', 'turnoId', estado.turno.id);
  } else {
    estado.ventas = [];
    estado.gastos = [];
  }
  const desde = Math.min(estado.turno?.abiertoEn ?? Infinity, Date.now() - DOS_DIAS);
  estado.yapes = await db.desde('yapes', 'at', desde);
}

// ---------- Ajustes ----------

export async function guardarAjustes(parcial) {
  Object.assign(estado.ajustes, parcial);
  await db.guardar('ajustes', { ...estado.ajustes, clave: 'general' });
  avisar();
}

export const cambiarVendedor = (nombre) => guardarAjustes({ vendedor: nombre });

// ---------- Turnos y caja ----------

/** Lo que quedó en caja al cerrar el último turno. */
export function sugerenciaCajaInicial() {
  const cerrados = estado.turnos.filter((t) => t.cerradoEn).sort((a, b) => b.cerradoEn - a.cerradoEn);
  return cerrados[0]?.deja ?? 0;
}

export async function abrirTurno(cajaInicial) {
  if (estado.turno) return estado.turno;
  const turno = { id: nuevoId(), abiertoEn: Date.now(), abiertoPor: vendedorActual(), cajaInicial };
  await db.guardar('turnos', turno);
  estado.turnos.push(turno);
  estado.turno = turno;
  estado.ventas = [];
  estado.gastos = [];
  avisar();
  return turno;
}

/** El día de hoy. Si quedó abierto uno anterior, primero se cierra. */
async function asegurarTurno() {
  await empezarDiaNuevo();
  if (!estado.turno) await abrirTurno(sugerenciaCajaInicial());
  return estado.turno;
}

/** El día al que va algo que pasó en "at": un Yape que llegó hace días con la app cerrada no es de hoy. */
async function turnoDe(at = Date.now()) {
  if (!esOtroDia(at, Date.now())) return asegurarTurno();
  const esSuDia = (t) => !esOtroDia(t.abiertoEn, at) && !esOtroDia(at, t.abiertoEn);
  if (estado.turno && esSuDia(estado.turno)) return estado.turno;
  const existente = estado.turnos.find((t) => t.cerradoEn && esSuDia(t));
  if (existente) return existente;
  // Ese día nadie abrió la app: queda cerrado y sin contar, y la plata de la caja no cambia.
  const caja = sugerenciaCajaInicial();
  const turno = {
    id: nuevoId(), abiertoEn: at, abiertoPor: '', cajaInicial: caja,
    automatico: true, cerradoEn: at, cerradoPor: '', contado: null, resultado: null, esperado: caja, deja: caja,
  };
  await db.guardar('turnos', turno);
  estado.turnos.push(turno);
  return turno;
}

/** Después de cambiar algo de un día ya cerrado, su total se vuelve a sumar. */
async function rehacerResumen(turnoId) {
  const turno = estado.turnos.find((t) => t.id === turnoId);
  if (!turno?.cerradoEn) return;
  const [ventas, gastos] = await Promise.all([db.porIndice('ventas', 'turnoId', turnoId), db.porIndice('gastos', 'turnoId', turnoId)]);
  turno.resumen = resumenTurno(turno, { ventas, gastos, movimientos: estado.movimientos });
  await db.guardar('turnos', turno);
}

/** Las ventas de días anteriores que quedaron dentro de hoy pasan a su día. */
export async function acomodarDias() {
  const hoy = estado.turno;
  const ajenas = hoy ? estado.ventas.filter((v) => esOtroDia(v.at, hoy.abiertoEn)) : [];
  if (!ajenas.length) return;
  for (const venta of ajenas) {
    venta.turnoId = (await turnoDe(venta.at)).id;
    await db.guardar('ventas', venta);
    await rehacerResumen(venta.turnoId);
  }
  estado.ventas = estado.ventas.filter((v) => v.turnoId === hoy.id);
  avisar();
}

export async function cambiarCajaInicial(monto) {
  if (!estado.turno) {
    await abrirTurno(monto);
    return;
  }
  estado.turno.cajaInicial = monto;
  await db.guardar('turnos', estado.turno);
  avisar();
}

export function movimientosDelTurno(turno = estado.turno) {
  return turno ? estado.movimientos.filter((m) => m.turnoId === turno.id) : [];
}

/** Los números de hoy. Sin ventas todavía, solo lo que quedó en la caja. */
export function resumenActual() {
  const turno = estado.turno ?? { id: null, cajaInicial: sugerenciaCajaInicial() };
  return resumenTurno(turno, { ventas: estado.ventas, movimientos: estado.movimientos, gastos: estado.gastos });
}

/** Si nadie cerró el día anterior, se cierra solo: no se contó, así que se supone que la plata sigue ahí. */
export async function empezarDiaNuevo() {
  const turno = estado.turno;
  if (!turno || !esOtroDia(turno.abiertoEn, Date.now())) return;
  const resumen = resumenActual();
  await terminar(turno, { automatico: true, contado: null, resultado: null, esperado: resumen.esperado, deja: Math.max(0, resumen.esperado), resumen });
}

async function terminar(turno, datos) {
  Object.assign(turno, datos, { cerradoEn: Date.now(), cerradoPor: vendedorActual() });
  await db.guardar('turnos', turno);
  estado.turno = null;
  estado.ventas = [];
  estado.gastos = [];
  avisar();
}

/** Cierra el día: contado = la plata que hay en la caja; deja = la que se queda para dar vuelto mañana. */
export async function cerrarTurno({ contado, deja }) {
  const turno = await asegurarTurno();
  const resumen = resumenActual();
  const { diferencia, estado: resultado } = resultadoCuadre(resumen.esperado, contado);
  await terminar(turno, { contado, esperado: resumen.esperado, diferencia, resultado, retiro: contado - deja, deja, resumen });
  return turno;
}

// ---------- Ventas ----------

function resumenItems(items) {
  return items.map((i) => (i.cantidad > 1 ? `${i.nombre} ×${i.cantidad}` : i.nombre)).join(', ');
}

const buscarYape = (id) => estado.yapes.find((e) => e.id === id) ?? null;

async function vincular(evento, vinculo) {
  evento.vinculo = vinculo;
  await db.guardar('yapes', evento);
}

async function anotarVendidos(items) {
  for (const { productoId, cantidad } of items) {
    const producto = estado.productos.find((p) => p.id === productoId);
    if (!producto) continue;
    producto.usos = (producto.usos ?? 0) + cantidad;
    await db.guardar('productos', producto);
  }
}

async function crearVenta(datos) {
  const turno = await turnoDe(datos.at);
  const venta = { id: nuevoId(), at: Date.now(), turnoId: turno.id, vendedor: vendedorActual(), items: [], ...datos };
  await db.guardar('ventas', venta);
  if (turno === estado.turno) estado.ventas.push(venta);
  else await rehacerResumen(turno.id);
  return venta;
}

export async function registrarVenta({ monto, metodo, pagaCon = null, clienteId = null, items = [] }) {
  const datos = { monto, metodo, items };
  if (pagaCon != null) datos.pagaCon = pagaCon;
  if (clienteId) datos.clienteId = clienteId;
  const venta = await crearVenta(datos);
  await anotarVendidos(items);
  if (metodo === 'fiado') {
    const movimiento = {
      id: nuevoId(),
      clienteId,
      tipo: 'fiado',
      monto,
      nota: resumenItems(items),
      at: venta.at,
      turnoId: venta.turnoId,
      vendedor: venta.vendedor,
      ventaId: venta.id,
    };
    await db.guardar('movimientos', movimiento);
    estado.movimientos.push(movimiento);
  }
  avisar();
  return venta;
}

async function anular(venta) {
  venta.anulada = true;
  venta.anuladaEn = Date.now();
  await db.guardar('ventas', venta);
  await rehacerResumen(venta.turnoId);
}

/** Una venta de hoy o de un día ya cerrado. */
const buscarVenta = async (id) => estado.ventas.find((v) => v.id === id) ?? (await db.obtener('ventas', id)) ?? null;

export async function anularVenta(id) {
  // Puede ser de un turno ya cerrado (por ejemplo, un fiado viejo que se anula desde el cuaderno).
  const venta = await buscarVenta(id);
  if (!venta || venta.anulada) return;
  await anular(venta);
  // Anular una venta por Yape es decir que esa plata no era de la tienda.
  const evento = venta.yapeId ? buscarYape(venta.yapeId) : null;
  if (evento) await vincular(evento, { tipo: 'ignorado', id: null });
  for (const m of estado.movimientos.filter((x) => x.ventaId === venta.id && !x.anulado)) {
    m.anulado = true;
    await db.guardar('movimientos', m);
  }
  avisar();
}

// ---------- Ventas por Yape ----------
// Cada Yape que llega se anota solo como venta. Un cobro o un pago de fiado toma ese Yape:
// así la misma plata nunca se cuenta dos veces.

const ventaDe = async (evento) => (evento?.vinculo?.tipo === 'venta' ? buscarVenta(evento.vinculo.id) : null);

async function ventaAutomatica(evento) {
  const venta = await crearVenta({ at: evento.at, monto: evento.monto, metodo: 'yape', yapeId: evento.id, auto: true });
  await vincular(evento, { tipo: 'venta', id: venta.id, auto: true });
  return venta;
}

/** Saca el Yape de la venta que la app anotó sola, para darle otro uso. */
async function soltarDeVenta(evento) {
  const venta = await ventaDe(evento);
  if (venta && !venta.anulada) await anular(venta);
}

/** Guarda un cobro por Yape. Con aviso, la venta queda con el monto que llegó; sin aviso (null), con el escrito. */
export async function cobrarYape({ eventoId = null, monto, items = [] }) {
  const evento = eventoId ? buscarYape(eventoId) : null;
  if (!evento || !disponible(evento)) return registrarVenta({ monto, metodo: 'yape', items });
  const venta = (await ventaDe(evento)) ?? (await ventaAutomatica(evento));
  Object.assign(venta, { auto: false, items, vendedor: vendedorActual() });
  await db.guardar('ventas', venta);
  await vincular(evento, { tipo: 'venta', id: venta.id });
  await anotarVendidos(items);
  avisar();
  return venta;
}

/** Deshace un cobro. Si el Yape llegó de verdad, la plata sigue: queda como venta anotada sola. */
export async function deshacerCobro(ventaId) {
  const venta = await buscarVenta(ventaId);
  const evento = venta?.yapeId ? buscarYape(venta.yapeId) : null;
  if (!evento) {
    await anularVenta(ventaId);
    return;
  }
  Object.assign(venta, { auto: true, items: [] });
  await db.guardar('ventas', venta);
  await vincular(evento, { tipo: 'venta', id: venta.id, auto: true });
  avisar();
}

/** El Yape no era una venta: era un pago de lo que debía este cliente. */
export async function yapePagoFiado(eventoId, clienteId) {
  const evento = buscarYape(eventoId);
  if (!evento || !disponible(evento)) return null;
  await soltarDeVenta(evento);
  // La próxima vez que yapee, la app ya sabe quién es.
  const cliente = estado.clientes.find((c) => c.id === clienteId);
  if (cliente && evento.nombre) await guardarCliente({ id: cliente.id, nombreYape: evento.nombre });
  return abonar(clienteId, evento.monto, 'yape', evento);
}

/** El Yape no es de la tienda (o el aviso no era un pago): deja de contar. */
export async function noEsVenta(eventoId) {
  const evento = buscarYape(eventoId);
  if (!evento || (evento.estado === 'ok' && !disponible(evento))) return;
  await soltarDeVenta(evento);
  await vincular(evento, { tipo: 'ignorado', id: null });
  avisar();
}

/** Deshace «No es venta» o un pago de fiado: el Yape vuelve a contar como venta. */
export async function volverVenta(eventoId) {
  const evento = buscarYape(eventoId);
  if (!evento || evento.estado !== 'ok') return;
  await ventaAutomatica(evento);
  avisar();
}

// ---------- Gastos ----------

export async function agregarGasto(monto, motivo) {
  const turno = await asegurarTurno();
  const gasto = { id: nuevoId(), at: Date.now(), monto, motivo, turnoId: turno.id, vendedor: vendedorActual() };
  await db.guardar('gastos', gasto);
  estado.gastos.push(gasto);
  avisar();
  return gasto;
}

export async function anularGasto(id) {
  const gasto = estado.gastos.find((g) => g.id === id);
  if (!gasto || gasto.anulado) return;
  gasto.anulado = true;
  await db.guardar('gastos', gasto);
  avisar();
}

// ---------- Clientes y fiados ----------

export async function guardarCliente(datos) {
  const existente = datos.id ? estado.clientes.find((c) => c.id === datos.id) : null;
  const cliente = existente
    ? Object.assign(existente, datos)
    : { id: nuevoId(), creadoEn: Date.now(), celular: '', limite: null, ...datos };
  await db.guardar('clientes', cliente);
  if (!existente) estado.clientes.push(cliente);
  avisar();
  return cliente;
}

export async function fiar(clienteId, monto, nota = '') {
  const movimiento = {
    id: nuevoId(),
    clienteId,
    tipo: 'fiado',
    monto,
    nota,
    at: Date.now(),
    turnoId: estado.turno?.id ?? null,
    vendedor: vendedorActual(),
  };
  await db.guardar('movimientos', movimiento);
  estado.movimientos.push(movimiento);
  avisar();
  return movimiento;
}

export async function abonar(clienteId, monto, metodo, evento = null) {
  const turno = await asegurarTurno();
  const movimiento = { id: nuevoId(), clienteId, tipo: 'abono', monto, metodo, at: Date.now(), turnoId: turno.id, vendedor: vendedorActual() };
  if (evento) movimiento.yapeId = evento.id;
  await db.guardar('movimientos', movimiento);
  estado.movimientos.push(movimiento);
  if (evento) await vincular(evento, { tipo: 'abono', id: movimiento.id });
  avisar();
  return movimiento;
}

export async function anularMovimiento(id) {
  const movimiento = estado.movimientos.find((m) => m.id === id);
  if (!movimiento || movimiento.anulado) return;
  movimiento.anulado = true;
  await db.guardar('movimientos', movimiento);
  if (movimiento.yapeId) {
    const cliente = estado.clientes.find((c) => c.id === movimiento.clienteId);
    const nombre = buscarYape(movimiento.yapeId)?.nombre;
    if (nombre && cliente?.nombreYape === nombre) await guardarCliente({ id: cliente.id, nombreYape: null });
    // La plata del Yape llegó igual: vuelve a contar como venta.
    await volverVenta(movimiento.yapeId);
  }
  avisar();
}

// ---------- Productos ----------

export async function guardarProducto(datos) {
  const existente = datos.id ? estado.productos.find((p) => p.id === datos.id) : null;
  const producto = existente ? Object.assign(existente, datos) : { id: nuevoId(), favorito: false, ...datos };
  await db.guardar('productos', producto);
  if (!existente) estado.productos.push(producto);
  avisar();
  return producto;
}

export async function borrarProducto(id) {
  await db.borrar('productos', id);
  estado.productos = estado.productos.filter((p) => p.id !== id);
  avisar();
}

// ---------- Yapes ----------

/** Guarda un aviso de Yape (de Android o de práctica). Devuelve null si ya existía. */
export async function recibirYape(datos) {
  if (!datos?.id) return null;
  if (estado.yapes.some((e) => e.id === datos.id) || (await db.obtener('yapes', datos.id))) return null;
  const evento = {
    id: String(datos.id),
    at: Number(datos.at) || Date.now(),
    monto: Number(datos.monto) || 0,
    nombre: datos.nombre || null,
    codigo: datos.codigo || null,
    estado: datos.estado === 'ok' ? 'ok' : 'dudoso',
    origen: datos.origen === 'practica' ? 'practica' : 'android',
    crudo: datos.crudo || '',
    vinculo: null,
  };
  const yaAnotada = estado.ventas.find((v) => v.yapeId === evento.id && !v.anulada);
  if (yaAnotada) {
    // El celular se apagó justo después de guardar la venta: solo faltaba unirla.
    evento.vinculo = { tipo: 'venta', id: yaAnotada.id, ...(yaAnotada.auto ? { auto: true } : {}) };
  } else if (evento.estado === 'ok' && evento.origen === 'android') {
    // Una venta o un pago de fiado anotado "sin aviso" se une al Yape que llega después.
    const cerca = (r) => r.monto === evento.monto && !r.yapeId && Math.abs(evento.at - r.at) <= VENTANA_COBRO;
    const candidatos = [
      ...estado.ventas
        .filter((v) => v.metodo === 'yape' && !v.anulada && cerca(v))
        .map((registro) => ({ registro, tipo: 'venta', almacen: 'ventas' })),
      ...estado.movimientos
        .filter((m) => m.tipo === 'abono' && m.metodo === 'yape' && !m.anulado && cerca(m))
        .map((registro) => ({ registro, tipo: 'abono', almacen: 'movimientos' })),
    ].sort((a, b) => a.registro.at - b.registro.at);
    const elegido = candidatos[0];
    if (elegido) {
      elegido.registro.yapeId = evento.id;
      evento.vinculo = { tipo: elegido.tipo, id: elegido.registro.id };
      await db.guardar(elegido.almacen, elegido.registro);
    }
  }
  estado.yapes.push(evento);
  // Nadie lo estaba esperando: se anota solo como venta.
  if (evento.estado === 'ok' && evento.origen === 'android' && !evento.vinculo) await ventaAutomatica(evento);
  else await db.guardar('yapes', evento);
  avisar();
  return evento;
}

// ---------- Copia de seguridad ----------

export async function exportarCopia() {
  const datos = await db.exportar();
  return JSON.stringify({ app: 'mi-tienda', version: 1, exportadoEn: Date.now(), datos });
}

/** Reemplaza todo lo que hay por lo de la copia. Si está dañada, no toca nada. */
export async function importarCopia(texto) {
  const copia = leerCopia(texto);
  await db.importar(copia.datos);
  await cargar();
}
