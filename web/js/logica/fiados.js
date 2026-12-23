// Fiados: saldos, pagos y recordatorios por WhatsApp.
import { formatearSoles } from './dinero.js';
import { normalizarTexto } from './precios.js';

/** Mensaje de error para los datos de un cliente, o null si están bien. */
export function validarCliente({ nombre, celular }, clientes, idActual = null) {
  const limpio = String(nombre ?? '').trim();
  if (!limpio) return 'Escribe el nombre.';
  const buscado = normalizarTexto(limpio);
  const repetido = clientes.find((c) => c.id !== idActual && normalizarTexto(c.nombre) === buscado);
  if (repetido) return `Ya hay un cliente llamado ${repetido.nombre}.`;
  if (String(celular ?? '').trim() && !normalizarCelular(celular)) return 'El celular debe tener 9 dígitos y empezar con 9.';
  return null;
}

/** Lo fiado menos lo pagado; lo anulado no cuenta. */
export function saldoCliente(clienteId, movimientos) {
  return movimientos.reduce((total, m) => {
    if (m.clienteId !== clienteId || m.anulado) return total;
    if (m.tipo === 'fiado') return total + m.monto;
    if (m.tipo === 'abono') return total - m.monto;
    return total;
  }, 0);
}

/** Mensaje de error para un pago, o null si está bien. */
export function validarAbono(saldo, monto) {
  if (!monto || monto <= 0) return 'Escribe cuánto pagó';
  if (monto > saldo) return `Solo debe ${formatearSoles(saldo)}`;
  return null;
}

/** "987 654 321" → "51987654321"; null si no es un celular peruano. */
export function normalizarCelular(texto) {
  let digitos = String(texto ?? '').replace(/\D/g, '');
  if (digitos.length === 13 && digitos.startsWith('0051')) digitos = digitos.slice(4);
  else if (digitos.length === 11 && digitos.startsWith('51')) digitos = digitos.slice(2);
  if (!/^9\d{8}$/.test(digitos)) return null;
  return `51${digitos}`;
}

/** "900000000" → "900 000 000", fácil de leer y de dictar. Si no es un celular, lo deja como está. */
export function celularLegible(numero) {
  const texto = String(numero ?? '').trim();
  const celular = normalizarCelular(texto);
  if (!celular) return texto;
  const d = celular.slice(2);
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

/** Mensaje amable para cobrar un fiado. */
export function textoRecordatorio({ tienda, nombre, saldo, yape }) {
  const comoPagar = yape
    ? `Puede pagar en la tienda o por Yape al ${celularLegible(yape)}.`
    : 'Puede pagar en la tienda.';
  return `Hola ${nombre}, le saluda ${tienda}. Su cuenta pendiente es ${formatearSoles(saldo)}. ${comoPagar} ¡Gracias!`;
}

/** Enlace que abre WhatsApp con el mensaje escrito. */
export function linkWhatsApp(celular, texto) {
  return `https://wa.me/${celular}?text=${encodeURIComponent(texto)}`;
}

/** Clientes que deben algo, el que más debe primero. */
export function clientesConDeuda(clientes, movimientos) {
  return clientes
    .map((cliente) => ({ cliente, saldo: saldoCliente(cliente.id, movimientos) }))
    .filter((x) => x.saldo > 0)
    .sort((a, b) => b.saldo - a.saldo);
}

/** El cliente que ya pagó su fiado con ese nombre de Yape y todavía debe al menos ese monto, o null. */
export function deudorDelYape({ nombre, monto }, clientes, movimientos) {
  if (!nombre) return null;
  return clientes.find((c) => c.nombreYape === nombre && saldoCliente(c.id, movimientos) >= monto) ?? null;
}
