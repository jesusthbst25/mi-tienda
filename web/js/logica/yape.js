// Yapes: saber qué cuenta o qué fiado paga cada uno, y cuáles faltan confirmar.

export const VENTANA_COBRO = 10 * 60_000;
const RECIENTE = 5 * 60_000;
const QUIETO = 1500; // sin tocar el teclado este rato, la cuenta ya está escrita

/**
 * Un Yape se puede usar para un cobro o un pago si nadie lo reclamó todavía. Los que la app anotó
 * sola como venta (vinculo.auto) también: el cobro toma esa venta en vez de crear otra.
 */
export const disponible = (evento) => evento.estado === 'ok' && (!evento.vinculo || Boolean(evento.vinculo.auto));

const escribiendo = ({ total, ultimaTecla, ahora }) => !total || ahora - ultimaTecla < QUIETO;
const deAndroid = (e) => e.origen === 'android' && disponible(e);

/**
 * El Yape que paga la cuenta escrita en Vender: mismo monto y llegó después de empezarla (desde).
 * Con eso la venta se cierra sola. Si llegó antes, puede ser de otro cliente: ver yapePorPreguntar.
 */
export function yapeDeLaCuenta(eventos, cuenta) {
  if (escribiendo(cuenta)) return null;
  const pagos = eventos.filter((e) => deAndroid(e) && e.monto === cuenta.total && e.at >= cuenta.desde);
  return pagos.sort((a, b) => a.at - b.at)[0] ?? null;
}

/** Un Yape que quizá paga la cuenta: el mismo monto pero de un rato antes, u otro monto recién llegado. */
export function yapePorPreguntar(eventos, cuenta) {
  if (escribiendo(cuenta)) return null;
  const exacto = (e) => e.monto === cuenta.total;
  const dudas = eventos.filter((e) => deAndroid(e) && cuenta.ahora - e.at <= RECIENTE && (exacto(e) || e.at >= cuenta.desde));
  return dudas.sort((a, b) => exacto(b) - exacto(a) || b.at - a.at)[0] ?? null;
}

/** Los Yapes recientes que pudieron ser de quien paga su fiado: caben en lo que debe. El último primero. */
export function yapesDelFiado(eventos, { saldo, ahora }) {
  return eventos.filter((e) => deAndroid(e) && e.monto <= saldo && ahora - e.at <= VENTANA_COBRO).sort((a, b) => b.at - a.at);
}

/** El Yape que llega mientras se anota el pago (desde) y es de ese cliente seguro: por el monto o por el nombre. */
export function yapeDelFiado(eventos, { monto, saldo, nombreYape, desde }) {
  const suyo = (e) => e.monto === monto || Boolean(e.nombre && e.nombre === nombreYape);
  return eventos.find((e) => deAndroid(e) && e.at >= desde && e.monto <= saldo && suyo(e)) ?? null;
}

/** Ventas o pagos anotados por Yape a los que nunca les llegó el aviso. */
export function yapesSinConfirmar(registros) {
  return registros.filter((r) => r.metodo === 'yape' && !r.yapeId && !r.anulada && !r.anulado);
}
