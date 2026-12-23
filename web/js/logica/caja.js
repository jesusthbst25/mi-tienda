// Turnos y cuadre de caja.

const vigente = (registro) => !registro.anulada && !registro.anulado;
const sumar = (lista) => lista.reduce((total, registro) => total + registro.monto, 0);

/** Totales del turno; lo anulado no cuenta. "esperado" es la plata que debe haber en caja. */
export function resumenTurno(turno, { ventas = [], movimientos = [], gastos = [] }) {
  const delTurno = (registro) => registro.turnoId === turno.id && vigente(registro);
  const v = ventas.filter(delTurno);
  const abonos = movimientos.filter((m) => delTurno(m) && m.tipo === 'abono');
  const g = gastos.filter(delTurno);

  const cajaInicial = turno.cajaInicial || 0;
  const ventasEfectivo = sumar(v.filter((x) => x.metodo === 'efectivo'));
  const ventasYape = sumar(v.filter((x) => x.metodo === 'yape'));
  const ventasFiado = sumar(v.filter((x) => x.metodo === 'fiado'));
  const abonosEfectivo = sumar(abonos.filter((x) => x.metodo === 'efectivo'));
  const abonosYape = sumar(abonos.filter((x) => x.metodo === 'yape'));
  const totalGastos = sumar(g);

  return {
    cajaInicial,
    ventasEfectivo,
    ventasYape,
    ventasFiado,
    abonosEfectivo,
    abonosYape,
    gastos: totalGastos,
    esperado: cajaInicial + ventasEfectivo + abonosEfectivo - totalGastos,
    cantidadVentas: v.length,
  };
}

/** Compara lo contado con lo esperado. */
export function resultadoCuadre(esperado, contado) {
  const diferencia = contado - esperado;
  const estado = diferencia === 0 ? 'cuadra' : diferencia < 0 ? 'falta' : 'sobra';
  return { diferencia, estado };
}

/** El turno más nuevo que sigue abierto, o null. */
export function turnoAbierto(turnos) {
  const abiertos = turnos.filter((t) => !t.cerradoEn).sort((a, b) => b.abiertoEn - a.abiertoEn);
  return abiertos[0] ?? null;
}

const PARA_VUELTO = [2000, 5000, 10000];

/** Montos redondos para dejar en la caja, menores a lo que se contó. */
export const opcionesDejar = (contado) => PARA_VUELTO.filter((monto) => monto < contado);

/** Todo lo que pasó en el turno, lo último primero: { tipo: venta | gasto | abono | fiado, at, registro }. */
export function lineaDelDia(turnoId, { ventas = [], gastos = [], movimientos = [] }) {
  // Un Yape que pasó de venta a pago de fiado (o al revés) ya sale en su nueva línea: la borrada no se repite.
  const enOtraLinea = new Set([...ventas, ...movimientos].filter((r) => r.yapeId && vigente(r)).map((r) => r.yapeId));
  const seVe = (r) => r.turnoId === turnoId && (vigente(r) || !enOtraLinea.has(r.yapeId));
  const del = (tipo, lista) => lista.filter(seVe).map((registro) => ({ tipo, at: registro.at, registro }));
  return [
    ...del('venta', ventas),
    ...del('gasto', gastos),
    ...del('abono', movimientos.filter((m) => m.tipo === 'abono')),
    // Lo fiado desde Vender ya sale como venta.
    ...del('fiado', movimientos.filter((m) => m.tipo === 'fiado' && !m.ventaId)),
  ].sort((a, b) => b.at - a.at);
}

const CUATRO_HORAS = 4 * 60 * 60 * 1000;
const inicioDelDia = (at) => new Date(at - CUATRO_HORAS).setHours(0, 0, 0, 0);

/** true si "ahora" ya es otro día de trabajo. El día cambia a las 4 a. m., no a medianoche. */
export const esOtroDia = (antes, ahora) => inicioDelDia(ahora) > inicioDelDia(antes);
