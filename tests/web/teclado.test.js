import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manejarTecla, totalExpresion, quitarTermino } from '../../web/js/logica/teclado.js';

test('manejarTecla escribe montos con hasta dos decimales', () => {
  assert.equal(manejarTecla('', '5'), '5');
  assert.equal(manejarTecla('5', '0'), '50');
  assert.equal(manejarTecla('', '.'), '0.');
  assert.equal(manejarTecla('3.5', '0'), '3.50');
  assert.equal(manejarTecla('3.50', '1'), '3.50');
  assert.equal(manejarTecla('3.5', '.'), '3.5');
  assert.equal(manejarTecla('0', '5'), '5');
  assert.equal(manejarTecla('999999', '9'), '999999');
});

test('manejarTecla suma varios montos con +', () => {
  assert.equal(manejarTecla('3.50', '+'), '3.50+');
  assert.equal(manejarTecla('3.50+', '+'), '3.50+');
  assert.equal(manejarTecla('3.50+', '2'), '3.50+2');
  assert.equal(manejarTecla('', '+'), '');
  assert.equal(manejarTecla('3.', '+'), '3+');
});

test('manejarTecla borra con ⌫ y limpia todo con C', () => {
  assert.equal(manejarTecla('3.50+2', '⌫'), '3.50+');
  assert.equal(manejarTecla('3.50+', '⌫'), '3.50');
  assert.equal(manejarTecla('12', 'C'), '');
});

test('totalExpresion suma los montos escritos', () => {
  assert.equal(totalExpresion('3.50+2'), 550);
  assert.equal(totalExpresion('3.'), 300);
  assert.equal(totalExpresion('3.50+'), 350);
  assert.equal(totalExpresion('0.'), 0);
  assert.equal(totalExpresion(''), 0);
});

import { textoTeclado } from '../../web/js/logica/teclado.js';

test('textoTeclado escribe un monto como se teclea', () => {
  assert.equal(textoTeclado(1250), '12.50');
  assert.equal(textoTeclado(1200), '12');
  assert.equal(textoTeclado(20), '0.20');
  assert.equal(manejarTecla(textoTeclado(1250), '⌫'), '12.5');
});

test('quitarTermino borra el último monto entero', () => {
  assert.equal(quitarTermino('3+4.50'), '3');
  assert.equal(quitarTermino('4.50'), '');
  assert.equal(quitarTermino('3+4.50+'), '3+4.50');
  assert.equal(quitarTermino(''), '');
});
