import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estaEnLista, alternar, textoLista } from '../../web/js/logica/compras.js';

const arroz = { productoId: 'p1', nombre: 'Arroz' };
const velas = { nombre: 'Velas' };

test('alternar anota lo que se acaba y lo saca si se toca otra vez', () => {
  const con = alternar([], arroz);
  assert.deepEqual(con, [arroz]);
  assert.deepEqual(alternar(con, arroz), []);
});

test('alternar no cambia la lista que recibe', () => {
  const lista = [arroz];
  alternar(lista, velas);
  assert.deepEqual(lista, [arroz]);
});

test('un producto se reconoce aunque le cambien el nombre; lo escrito a mano, por su nombre', () => {
  assert.equal(estaEnLista([arroz], { productoId: 'p1', nombre: 'Arroz extra' }), true);
  assert.equal(estaEnLista([velas], { nombre: ' VELAS ' }), true);
  assert.equal(estaEnLista([arroz], velas), false);
});

test('lo escrito a mano y el producto con ese nombre son lo mismo', () => {
  assert.equal(estaEnLista([{ nombre: 'arroz' }], arroz), true);
});

test('textoLista arma el mensaje para WhatsApp', () => {
  assert.equal(textoLista([arroz, velas]), 'Falta comprar:\n• Arroz\n• Velas');
});
