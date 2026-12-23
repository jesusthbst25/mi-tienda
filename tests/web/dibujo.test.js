import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dibujoDe } from '../../web/js/logica/dibujo.js';
import { DIBUJOS } from '../../web/js/ui/dibujos.js';

test('dibujoDe reconoce el producto por su nombre, con tildes, marcas y plurales', () => {
  const casos = {
    'Arroz extra 1 kg': 'arroz',
    'Azúcar rubia': 'azucar',
    'Leche evaporada grande': 'leche',
    'Pan francés': 'pan',
    Huevos: 'huevo',
    'Gaseosa 500 ml': 'gaseosa',
    'Agua sin gas': 'agua',
    'Papel higiénico x4': 'papel',
    'Papa amarilla': 'papa',
    'Papitas': 'snack',
    'Aceite 1 L': 'aceite',
    'Jabón de ropa': 'jabon',
  };
  for (const [nombre, dibujo] of Object.entries(casos)) assert.equal(dibujoDe(nombre), dibujo, nombre);
});

test('dibujoDe no se confunde con pedazos de palabras', () => {
  assert.equal(dibujoDe('Salsa de tomate'), 'salsa');
  assert.equal(dibujoDe('Pantalón'), null);
  assert.equal(dibujoDe('Cosa rara'), null);
  assert.equal(dibujoDe('Pilas AA'), 'pila');
});

test('cada dibujo que puede salir por nombre existe', async () => {
  const { PALABRAS } = await import('../../web/js/logica/dibujo.js');
  for (const clave of new Set(Object.values(PALABRAS))) assert.ok(DIBUJOS[clave], `falta el dibujo ${clave}`);
});
