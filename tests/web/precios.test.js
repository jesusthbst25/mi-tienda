import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTexto, buscarProductos, gramosPorMonto, precioPorGramos, masVendidos, cobroDe } from '../../web/js/logica/precios.js';
import { escapar } from '../../web/js/ui/escapar.js';

const productos = [
  { id: '1', nombre: 'Mantequilla Gloria' },
  { id: '2', nombre: 'Pan francés' },
  { id: '3', nombre: 'Azúcar rubia' },
  { id: '4', nombre: 'Champú' },
];

test('normalizarTexto quita tildes, mayúsculas y espacios de más', () => {
  assert.equal(normalizarTexto('  Azúcar RUBIA '), 'azucar rubia');
});

test('buscarProductos encuentra sin importar tildes ni mayúsculas', () => {
  assert.deepEqual(buscarProductos(productos, 'azucar').map((p) => p.nombre), ['Azúcar rubia']);
});

test('buscarProductos pone primero los que empiezan con lo buscado', () => {
  const lista = [
    { id: 'a', nombre: 'Mantequilla' },
    { id: 'b', nombre: 'Empanada' },
    { id: 'c', nombre: 'Pan francés' },
  ];
  assert.deepEqual(buscarProductos(lista, 'pan').map((p) => p.nombre), ['Pan francés', 'Empanada']);
});

test('buscarProductos acepta las palabras en cualquier orden y otras formas de llamarlo', () => {
  const lista = [{ id: 'a', nombre: 'Leche Gloria azul' }, { id: 'b', nombre: 'Inca Kola' }];
  const otros = (p) => (p.id === 'b' ? 'gaseosa' : '');
  assert.deepEqual(buscarProductos(lista, 'azul leche', otros).map((p) => p.id), ['a']);
  assert.deepEqual(buscarProductos(lista, 'gaseosa', otros).map((p) => p.id), ['b']);
});

test('buscarProductos sin texto devuelve todos ordenados por nombre', () => {
  assert.deepEqual(
    buscarProductos(productos, '').map((p) => p.nombre),
    ['Azúcar rubia', 'Champú', 'Mantequilla Gloria', 'Pan francés'],
  );
});

test('gramosPorMonto dice cuánto dar por cierta plata', () => {
  assert.equal(gramosPorMonto(420, 100), 238);
});

test('precioPorGramos cobra redondeando a los 10 céntimos más cercanos', () => {
  assert.equal(precioPorGramos(420, 250), 110);
  assert.equal(precioPorGramos(420, 500), 210);
  assert.equal(precioPorGramos(380, 250), 100);
});

test('escapar vuelve seguro cualquier texto antes de ponerlo en la pantalla', () => {
  assert.equal(escapar('<b>"Rosa" & Co</b>'), '&lt;b&gt;&quot;Rosa&quot; &amp; Co&lt;/b&gt;');
  assert.equal(escapar("O'Neil"), 'O&#39;Neil');
  assert.equal(escapar(null), '');
});

import { textoGramos } from '../../web/js/logica/precios.js';

test('textoGramos muestra gramos y kilos como se dicen en la tienda', () => {
  assert.equal(textoGramos(238), '238 g');
  assert.equal(textoGramos(1000), '1 kg');
  assert.equal(textoGramos(1250), '1 kg 250 g');
});

test('masVendidos pone primero lo que más se vende y respeta lo que tenía estrella', () => {
  const lista = [
    { id: 'a', nombre: 'Atún', usos: 2 },
    { id: 'b', nombre: 'Pan', usos: 9 },
    { id: 'c', nombre: 'Leche', favorito: true },
    { id: 'd', nombre: 'Sal' },
  ];
  assert.deepEqual(masVendidos(lista, 3).map((p) => p.id), ['b', 'c', 'a']);
  assert.deepEqual(lista.map((p) => p.id), ['a', 'b', 'c', 'd'], 'no cambia la lista original');
});

test('cobroDe: por unidad cobra tantas veces el precio; por plata, esa plata', () => {
  const pan = { nombre: 'Pan', precio: 30, unidad: 'unidad' };
  assert.deepEqual(cobroDe(pan), { nombre: 'Pan', monto: 30, veces: 1 });
  assert.deepEqual(cobroDe(pan, { cantidad: 4 }), { nombre: 'Pan', monto: 30, veces: 4 });
  assert.deepEqual(cobroDe(pan, { monto: 100 }), { nombre: 'Pan', monto: 100, veces: 1 });
});

test('cobroDe: por kilo cobra según el peso o la plata, y dice cuánto pesar', () => {
  const arroz = { nombre: 'Arroz', precio: 420, unidad: 'kilo' };
  assert.deepEqual(cobroDe(arroz, { gramos: 500 }), { nombre: 'Arroz 500 g', monto: 210, veces: 1 });
  assert.deepEqual(cobroDe(arroz, { monto: 100 }), { nombre: 'Arroz 238 g', monto: 100, veces: 1 });
});

test('cobroDe da null cuando falta preguntar: kilo sin peso, o peso de algo que se vende por unidad', () => {
  assert.equal(cobroDe({ nombre: 'Papa', precio: 300, unidad: 'kilo' }, { cantidad: 2 }), null);
  assert.equal(cobroDe({ nombre: 'Huevo', precio: 60, unidad: 'unidad' }, { gramos: 500 }), null);
});
