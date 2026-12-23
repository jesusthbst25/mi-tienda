import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fotoSana, recorteCuadrado, sinFoto } from '../../web/js/logica/foto.js';
import { imagenProducto, fotoCaida } from '../../web/js/ui/estante.js';
import { dibujoProducto } from '../../web/js/ui/dibujos.js';

const FOTO = 'data:image/webp;base64,UklGRg==';

test('fotoSana solo acepta fotos guardadas por la app, no direcciones ni código', () => {
  assert.equal(fotoSana(FOTO), true);
  assert.equal(fotoSana('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(fotoSana('https://otro.sitio/foto.jpg'), false);
  assert.equal(fotoSana('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(fotoSana('data:image/webp;base64,AA" onerror="x'), false);
  assert.equal(fotoSana(undefined), false);
});

test('recorteCuadrado toma el centro de la imagen', () => {
  assert.deepEqual(recorteCuadrado(1920, 1080), { x: 420, y: 0, lado: 1080 });
  assert.deepEqual(recorteCuadrado(720, 1280), { x: 0, y: 280, lado: 720 });
});

test('sinFoto lista los productos que faltan, primero los que más se venden', () => {
  const productos = [
    { id: 'a', nombre: 'Atún', usos: 2 },
    { id: 'b', nombre: 'Leche', usos: 9, foto: FOTO },
    { id: 'c', nombre: 'Pan casero', usos: 30 },
    { id: 'd', nombre: 'Pabilo' },
  ];
  assert.deepEqual(sinFoto(productos).map((p) => p.id), ['c', 'a', 'd']);
});

test('sinFoto no pide foto de lo que ya tiene la del catálogo', () => {
  const productos = [
    { id: 'a', nombre: 'Leche', catalogo: 'gloria-azul' },
    { id: 'b', nombre: 'Huevo' },
    { id: 'c', nombre: 'Ajinomoto', catalogo: 'ajinomoto' },
  ];
  assert.deepEqual(sinFoto(productos).map((p) => p.id), ['c']);
});

test('si la foto de un producto no carga, queda su dibujo', () => {
  const html = imagenProducto({ nombre: 'Pan "de yema"', catalogo: 'pan' });
  assert.match(html, /^<img [^>]*data-nombre="Pan &quot;de yema&quot;"/);
  const imagen = { dataset: { nombre: 'Plátano' }, outerHTML: '<img>' };
  fotoCaida(imagen);
  assert.equal(imagen.outerHTML, dibujoProducto('Plátano'));
});

test('lo que no es la foto de un producto se deja como está', () => {
  const otra = { dataset: {}, outerHTML: '<img>' };
  fotoCaida(otra);
  assert.equal(otra.outerHTML, '<img>');
  assert.doesNotThrow(() => fotoCaida({})); // otras cosas también avisan cuando no cargan
});
