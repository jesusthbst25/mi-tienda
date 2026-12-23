import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parsearMonto,
  formatearSoles,
  calcularVuelto,
  opcionesPagaCon,
} from '../../web/js/logica/dinero.js';

test('parsearMonto entiende montos escritos de varias formas', () => {
  assert.equal(parsearMonto('12'), 1200);
  assert.equal(parsearMonto('12.5'), 1250);
  assert.equal(parsearMonto('12,50'), 1250);
  assert.equal(parsearMonto('S/ 12.50'), 1250);
  assert.equal(parsearMonto('S/12'), 1200);
  assert.equal(parsearMonto('1,234.50'), 123450);
  assert.equal(parsearMonto('1,234'), 123400);
  assert.equal(parsearMonto('0.10'), 10);
});

test('parsearMonto rechaza lo que no es un monto válido', () => {
  assert.equal(parsearMonto(''), null);
  assert.equal(parsearMonto('abc'), null);
  assert.equal(parsearMonto('-5'), null);
  assert.equal(parsearMonto('12.345'), null);
});

test('formatearSoles muestra soles con dos decimales y separador de miles', () => {
  assert.equal(formatearSoles(1250), 'S/\u00a012.50');
  assert.equal(formatearSoles(0), 'S/\u00a00.00');
  assert.equal(formatearSoles(123450), 'S/\u00a01,234.50');
  assert.equal(formatearSoles(-500), '-S/\u00a05.00');
});

test('calcularVuelto devuelve el vuelto, o null si no alcanza', () => {
  assert.equal(calcularVuelto(1250, 2000), 750);
  assert.equal(calcularVuelto(1250, 1250), 0);
  assert.equal(calcularVuelto(1250, 1000), null);
});

test('opcionesPagaCon sugiere hasta cuatro billetes o monedas mayores al total', () => {
  assert.deepEqual(opcionesPagaCon(1250), [2000, 5000, 10000, 20000]);
  assert.deepEqual(opcionesPagaCon(350), [500, 1000, 2000, 5000]);
  assert.deepEqual(opcionesPagaCon(25000), []);
});

test('parsearMonto también entiende el espacio que no se corta', () => {
  assert.equal(parsearMonto('S/\u00a012.50'), 1250);
});

import { cifraSoles } from '../../web/js/logica/dinero.js';

test('cifraSoles da solo el número, sin "S/", para mostrarlo grande', () => {
  assert.equal(cifraSoles(1250), '12.50');
  assert.equal(cifraSoles(123450), '1,234.50');
  assert.equal(cifraSoles(-500), '-5.00');
});
