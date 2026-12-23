import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SECCIONES, delCatalogo, fotoCatalogo, buscarCatalogo, enCatalogo } from '../../web/js/datos/catalogo.js';
import { normalizarTexto } from '../../web/js/logica/precios.js';

const todos = SECCIONES.flatMap((s) => s.productos);
const nombres = (lista) => lista.map((p) => p.nombre);

test('cada producto del catálogo tiene clave y nombre propios', () => {
  assert.equal(new Set(todos.map((p) => p.id)).size, todos.length);
  assert.equal(new Set(todos.map((p) => normalizarTexto(p.nombre))).size, todos.length);
  for (const p of todos) assert.match(p.id, /^[a-z0-9-]+$/);
});

test('las fotos del catálogo y la carpeta fotos/ son las mismas', () => {
  const carpeta = readdirSync(fileURLToPath(new URL('../../web/fotos/', import.meta.url))).sort();
  assert.deepEqual(carpeta, todos.filter((p) => p.conFoto).map((p) => `${p.id}.webp`).sort());
});

test('fotoCatalogo da la foto por su clave o por su nombre exacto, y nada más', () => {
  assert.equal(fotoCatalogo({ nombre: 'Mi leche', catalogo: 'gloria-azul' }), 'fotos/gloria-azul.webp');
  assert.equal(fotoCatalogo({ nombre: 'plátano' }), 'fotos/platano.webp');
  assert.equal(fotoCatalogo({ nombre: 'Ajinomoto', catalogo: 'ajinomoto' }), null); // está, pero sin foto
  assert.equal(fotoCatalogo({ nombre: 'Leche' }), null); // no se adivina cuál leche
  assert.equal(fotoCatalogo({ nombre: 'x', catalogo: '../../secreto' }), null);
});

test('enCatalogo une un producto de la tienda con el suyo', () => {
  const tienda = [{ id: '1', nombre: 'Azúcar', precio: 400 }, { id: '2', nombre: 'Arrocito', catalogo: 'arroz' }];
  assert.equal(enCatalogo(delCatalogo('azucar'), tienda)?.id, '1');
  assert.equal(enCatalogo(delCatalogo('arroz'), tienda)?.id, '2');
  assert.equal(enCatalogo(delCatalogo('pan'), tienda), undefined);
});

test('buscarCatalogo encuentra por palabras sueltas, en cualquier orden y por cómo le dicen', () => {
  assert.deepEqual(nombres(buscarCatalogo('leche azul')), ['Leche Gloria azul', 'Leche Gloria azul chica']);
  assert.ok(nombres(buscarCatalogo('gaseosa')).includes('Inca Kola grande'));
  assert.ok(nombres(buscarCatalogo('champu')).includes('Pantene sobre'));
  assert.deepEqual(buscarCatalogo('tractor'), []);
});

test('buscarCatalogo pone primero lo que se llama justo así, luego lo que lleva la palabra entera', () => {
  const nombres = (q) => buscarCatalogo(q).map((p) => p.nombre);
  assert.equal(nombres('pan')[0], 'Pan');
  assert.equal(nombres('Limón')[0], 'Limón');
  const pan = nombres('pan');
  assert.ok(pan.indexOf('Pan molido') < pan.indexOf('Panela'), pan.slice(0, 8).join(', '));
});
