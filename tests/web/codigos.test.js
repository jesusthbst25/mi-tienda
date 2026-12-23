import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conocido, todosLosConocidos } from '../../web/js/datos/codigos.js';
import { delCatalogo } from '../../web/js/datos/catalogo.js';
import { codigoLimpio } from '../../web/js/logica/barras.js';

test('conocido dice qué es un código que la tienda todavía no ha leído', () => {
  assert.equal(conocido('7758574001680').catalogo, 'tortees'); // Tor-Tees
  assert.deepEqual(conocido('7750885021012'), { catalogo: 'gretel', nombre: 'Galleta Gretel Sabor Manjar Sixpack Costa 192' });
});

test('si no está en el catálogo, por lo menos dice cómo se llama', () => {
  assert.deepEqual(conocido('7750302002365'), { catalogo: null, nombre: 'Salame hungaro 150 g' });
});

test('uno que nadie conoce da null', () => {
  assert.equal(conocido('4006381333931'), null);
  assert.equal(conocido(''), null);
  assert.equal(conocido(null), null);
});

test('todos los códigos conocidos se pueden leer con la cámara y señalan productos que existen', () => {
  const todos = todosLosConocidos();
  assert.ok(todos.length > 2500);
  for (const { codigo, catalogo, nombre } of todos) {
    assert.equal(codigoLimpio(codigo), codigo, codigo);
    assert.ok(catalogo || nombre, codigo);
    if (catalogo) assert.ok(delCatalogo(catalogo), `${codigo}: ${catalogo} no está en el catálogo`);
  }
  assert.equal(new Set(todos.map((t) => t.codigo)).size, todos.length);
});
