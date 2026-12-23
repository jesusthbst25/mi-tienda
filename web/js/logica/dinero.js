// Dinero: todo se guarda y se calcula en céntimos enteros (S/ 12.50 = 1250).

const SOLO_PUNTO = /^\d+(\.\d{1,2})?$/;
const MILES_Y_PUNTO = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;
const SOLO_MILES = /^\d{1,3}(,\d{3})+$/;
const COMA_DECIMAL = /^\d+,\d{1,2}$/;

/** Convierte lo que escribe el vendedor ("12,50", "S/ 12.5", "1,234.50") en céntimos. */
export function parsearMonto(texto) {
  if (texto == null) return null;
  let s = String(texto).trim().replace(/^S\/\s*/i, '').replace(/\s+/g, '');
  if (s === '') return null;
  if (s.includes(',') && s.includes('.')) {
    if (!MILES_Y_PUNTO.test(s)) return null;
    s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    if (COMA_DECIMAL.test(s)) s = s.replace(',', '.');
    else if (SOLO_MILES.test(s)) s = s.replace(/,/g, '');
    else return null;
  }
  if (!SOLO_PUNTO.test(s)) return null;
  const [entero, decimales = ''] = s.split('.');
  return Number(entero) * 100 + Number((decimales + '00').slice(0, 2));
}

/** 1250 → "S/ 12.50"; 123450 → "S/ 1,234.50". */
export function formatearSoles(centimos) {
  const negativo = centimos < 0;
  const abs = Math.abs(Math.round(centimos));
  const soles = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const cent = String(abs % 100).padStart(2, '0');
  // Espacio que no se corta: "S/" nunca queda en una línea y el número en otra.
  return `${negativo ? '-' : ''}S/ ${soles}.${cent}`;
}

/** 1250 → "12.50": el número sin "S/", para mostrarlo grande al lado de un "S/" chico. */
export function cifraSoles(centimos) {
  return formatearSoles(centimos).replace('S/ ', '');
}

/** Vuelto a entregar, o null si lo que paga no alcanza. */
export function calcularVuelto(total, pagaCon) {
  if (pagaCon < total) return null;
  return pagaCon - total;
}

const PAGA_CON = [500, 1000, 2000, 5000, 10000, 20000];

/** Hasta cuatro montos con los que suele pagar el cliente, mayores al total. */
export function opcionesPagaCon(total) {
  return PAGA_CON.filter((valor) => valor > total).slice(0, 4);
}
