import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender, mejorDicho } from '../../web/js/logica/hablar.js';

const producto = (id, nombre, precio, mas = {}) => ({ id, nombre, precio, unidad: 'unidad', ...mas });
const TIENDA = [
  producto('pan', 'Pan', 30),
  producto('bimbo', 'Pan Bimbo blanco', 900),
  producto('azul', 'Leche Gloria azul', 450, { catalogo: 'gloria-azul' }),
  producto('light', 'Leche Gloria light', 480, { catalogo: 'gloria-light' }),
  producto('arroz', 'Arroz', 420, { unidad: 'kilo' }),
  producto('papa', 'Papa', 300, { unidad: 'kilo' }),
  producto('limon', 'Limón', 600, { unidad: 'kilo' }),
  producto('rosas', 'Jabón Rosas y Limón', 350),
  producto('inca', 'Inca Kola medio litro', 300, { catalogo: 'inca-kola-personal' }),
  producto('coca', 'Coca-Cola personal', 300, { catalogo: 'coca-cola-personal' }),
  producto('huevo', 'Huevo', 60),
  producto('siete', 'Siete Semillas', 200),
  producto('sillao', 'Sillao Kikko', 250),
  producto('sal', 'Sal Marina', 200),
  producto('pilsen', 'Pilsen 650', 700),
  producto('nescafe', 'Nescafé sobre', 100),
];

/** Lo entendido, corto: «2 pan», «500g arroz», «S/100 pan», «?leche: azul light», «no: tractor». */
function corto(texto, dichos) {
  return entender(texto, TIENDA, dichos).map((l) => {
    if (l.opciones) return `?${l.dicho}: ${l.opciones.map((p) => p.id).join(' ')}`;
    if (!l.producto) return `no: ${l.dicho}`;
    const cuanto = l.gramos ? `${l.gramos}g` : l.monto ? `S/${l.monto}` : l.cantidad;
    return `${cuanto} ${l.producto.id}`;
  });
}

test('cantidades con palabras, con números y plurales', () => {
  assert.deepEqual(corto('dos panes y una leche gloria azul'), ['2 pan', '1 azul']);
  assert.deepEqual(corto('3 panes, 2 huevos'), ['3 pan', '2 huevo']);
  assert.deepEqual(corto('dame veinticinco panes por favor'), ['25 pan']);
  assert.deepEqual(corto('treinta y dos panes'), ['32 pan']);
  assert.deepEqual(corto('media docena de huevos y una docena de panes'), ['6 huevo', '12 pan']);
  assert.deepEqual(corto('pan'), ['1 pan']);
});

test('por peso', () => {
  assert.deepEqual(corto('medio kilo de arroz'), ['500g arroz']);
  assert.deepEqual(corto('1/2 kilo de arroz y 1 kg de papa'), ['500g arroz', '1000g papa']);
  assert.deepEqual(corto('un kilo y medio de papas'), ['1500g papa']);
  assert.deepEqual(corto('kilo y cuarto de papa'), ['1250g papa']);
  assert.deepEqual(corto('un cuarto de arroz'), ['250g arroz']);
  assert.deepEqual(corto('tres cuartos de limón'), ['750g limon']);
  assert.deepEqual(corto('200 gramos de limones'), ['200g limon']);
  assert.deepEqual(corto('arroz medio kilo'), ['500g arroz']);
});

test('por plata', () => {
  assert.deepEqual(corto('un sol de pan'), ['S/100 pan']);
  assert.deepEqual(corto('dos soles cincuenta de arroz'), ['S/250 arroz']);
  assert.deepEqual(corto('S/ 2.50 de arroz'), ['S/250 arroz']);
  assert.deepEqual(corto('cincuenta céntimos de limón'), ['S/50 limon']);
});

test('nombres con números o con «y» no se parten', () => {
  assert.deepEqual(corto('siete semillas'), ['1 siete']);
  assert.deepEqual(corto('dos siete semillas y un pan'), ['2 siete', '1 pan']);
  assert.deepEqual(corto('un jabón rosas y limón'), ['1 rosas']);
  assert.deepEqual(corto('una inca kola de medio litro'), ['1 inca']);
  assert.deepEqual(corto('papa y limón'), ['1 papa', '1 limon']);
});

test('como suena también vale', () => {
  assert.deepEqual(corto('una inka cola'), ['1 inca']);
  assert.deepEqual(corto('un siyau'), ['1 sillao']);
  assert.deepEqual(corto('un nescafe'), ['1 nescafe']);
  assert.deepEqual(corto('dos sobres de nescafé'), ['2 nescafe']);
  assert.deepEqual(corto('tres jabones'), ['3 rosas']);
});

test('el nombre exacto gana; un parecido lejano no estorba', () => {
  assert.deepEqual(corto('un pan bimbo'), ['1 bimbo']);
  assert.deepEqual(corto('una sal'), ['1 sal']);
  assert.deepEqual(corto('una cerveza'), ['1 pilsen']);
});

test('si hay varios posibles, pregunta; lo que ya se eligió antes no se vuelve a preguntar', () => {
  assert.deepEqual(corto('dos leches'), ['?leche: azul light']);
  assert.deepEqual(corto('una gaseosa'), ['?gaseosa: coca inca']);
  assert.deepEqual(corto('dos leches', { leche: 'light' }), ['2 light']);
  assert.deepEqual(corto('dos leches', { leche: 'ya-borrado' }), ['?leche: azul light']);
});

test('la cantidad se conserva mientras se pregunta cuál', () => {
  assert.equal(entender('tres leches', TIENDA)[0].cantidad, 3);
});

test('lo que no se tiene se dice tal cual', () => {
  assert.deepEqual(corto('dos panes y un tractor'), ['2 pan', 'no: tractor']);
  assert.deepEqual(corto(''), []);
  assert.deepEqual(corto('por favor'), []);
});

test('sin pausas ni «y» también se separa', () => {
  assert.deepEqual(corto('pan huevo arroz un kilo'), ['1 pan', '1 huevo', '1000g arroz']);
});

test('mejorDicho elige la versión que se entiende mejor', () => {
  assert.equal(mejorDicho(['dos planes y una sal', 'dos panes y una sal'], TIENDA), 'dos panes y una sal');
  assert.equal(mejorDicho(['nada que ver', 'otra cosa'], TIENDA), 'nada que ver');
  assert.equal(mejorDicho([], TIENDA), '');
});
