import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tocaRespaldar, leerCopia, CADA_CUANTO } from '../../web/js/logica/respaldo.js';

test('tocaRespaldar guarda cada cierto tiempo si hubo cambios, y siempre al salir', () => {
  const base = { pendiente: true, ultimo: 1000, ahora: 1000 + CADA_CUANTO, alSalir: false };
  assert.equal(tocaRespaldar(base), true);
  assert.equal(tocaRespaldar({ ...base, ahora: 2000 }), false);
  assert.equal(tocaRespaldar({ ...base, ahora: 2000, alSalir: true }), true);
  assert.equal(tocaRespaldar({ ...base, pendiente: false, alSalir: true }), false);
});

const buena = {
  app: 'mi-tienda',
  version: 1,
  exportadoEn: 5,
  datos: { ajustes: [{ clave: 'general', tienda: 'Bodega Juanita' }], ventas: [{ id: 'v1' }] },
};

test('leerCopia devuelve la copia y el nombre de la tienda', () => {
  const copia = leerCopia(JSON.stringify(buena));
  assert.equal(copia.tienda, 'Bodega Juanita');
  assert.equal(copia.exportadoEn, 5);
});

test('leerCopia rechaza con un mensaje claro lo que no es una copia sana', () => {
  const malas = [
    '',
    'hola',
    '{}',
    JSON.stringify({ app: 'mi-tienda' }),
    JSON.stringify({ ...buena, datos: { ...buena.datos, ventas: 'x' } }),
    JSON.stringify({ ...buena, datos: { ...buena.datos, ventas: [{ monto: 5 }] } }),
    JSON.stringify({ ...buena, datos: { ventas: [] } }),
  ];
  for (const texto of malas) {
    assert.throws(() => leerCopia(texto), (e) => e.paraUsuario === true, texto);
  }
});
