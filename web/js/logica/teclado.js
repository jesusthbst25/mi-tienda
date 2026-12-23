// Teclado numérico: el vendedor escribe montos y puede sumarlos con "+".
import { parsearMonto } from './dinero.js';

const MAX_ENTEROS = 6;

/** Devuelve la nueva expresión después de tocar una tecla (0-9, ".", "+", "⌫", "C"). */
export function manejarTecla(expresion, tecla) {
  const terminos = expresion.split('+');
  const actual = terminos[terminos.length - 1];

  if (tecla === 'C') return '';
  if (tecla === '⌫') return expresion.slice(0, -1);
  if (tecla === '+') {
    if (actual === '') return expresion;
    terminos[terminos.length - 1] = actual.endsWith('.') ? actual.slice(0, -1) : actual;
    return `${terminos.join('+')}+`;
  }
  if (tecla === '.') {
    if (actual.includes('.')) return expresion;
    return expresion + (actual === '' ? '0.' : '.');
  }
  if (/^\d$/.test(tecla)) {
    if (actual.includes('.')) {
      return actual.split('.')[1].length >= 2 ? expresion : expresion + tecla;
    }
    if (actual === '0') return expresion.slice(0, -1) + tecla;
    if (actual.length >= MAX_ENTEROS) return expresion;
    return expresion + tecla;
  }
  return expresion;
}

/** 1250 → "12.50"; 1200 → "12": un monto listo para seguir tecleándolo. */
export function textoTeclado(centimos) {
  return (centimos / 100).toFixed(2).replace(/\.00$/, '');
}

/** Suma de todos los montos de la expresión, en céntimos. */
export function totalExpresion(expresion) {
  return expresion.split('+').reduce((total, termino) => {
    const limpio = termino.endsWith('.') ? termino.slice(0, -1) : termino;
    if (limpio === '') return total;
    return total + (parsearMonto(limpio) ?? 0);
  }, 0);
}

/** Borra el último monto entero: '3+4.50' → '3'. */
export const quitarTermino = (expresion) => (expresion.endsWith('+') ? expresion.slice(0, -1) : expresion.split('+').slice(0, -1).join('+'));
