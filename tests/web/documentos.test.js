// Los documentos del proyecto: sin enlaces rotos y con números de verdad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECCIONES } from '../../web/js/datos/catalogo.js';
import { todosLosConocidos } from '../../web/js/datos/codigos.js';

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));
const DOCUMENTOS = ['README.md', 'README.en.md', 'CHANGELOG.md', 'docs/como-funciona.md', 'docs/guia-de-uso.md', 'docs/fotos-libres.md'];
const leer = (archivo) => readFileSync(join(PROYECTO, archivo), 'utf8');

/** Las direcciones de los enlaces e imágenes, en Markdown o en HTML, que no salen a internet. */
const enlacesPropios = (texto) =>
  [...texto.matchAll(/\]\(([^)\s]+)\)|(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? m[2]).filter((e) => !/^(https?:|mailto:)/.test(e));

/** Como arma GitHub el nombre de cada título: minúsculas, sin signos y con guiones. */
const titulos = (texto) =>
  [...texto.matchAll(/^#{1,6} (.+)$/gm)].map((m) => m[1].toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'));

for (const documento of DOCUMENTOS) {
  test(`${documento}: todos sus enlaces a archivos del proyecto existen`, () => {
    const rotos = enlacesPropios(leer(documento)).filter((enlace) => {
      const [ruta, titulo] = enlace.split('#');
      const archivo = ruta ? join(dirname(documento), decodeURI(ruta)) : documento;
      if (!existsSync(join(PROYECTO, archivo))) return true;
      return Boolean(titulo) && !titulos(leer(archivo)).includes(decodeURI(titulo));
    });
    assert.deepEqual(rotos, []);
  });
}

test('los números de la portada son los de verdad', () => {
  const catalogo = SECCIONES.flatMap((s) => s.productos);
  const productos = catalogo.length;
  const conFoto = catalogo.filter((p) => p.conFoto).length;
  const codigos = todosLosConocidos().length;
  const miles = (n) => n.toLocaleString('en-US');
  assert.match(leer('README.md'), new RegExp(`${productos} productos`));
  assert.match(leer('README.md'), new RegExp(`${conFoto} con foto`));
  assert.match(leer('README.md'), new RegExp(`${miles(codigos)} códigos`));
  assert.match(leer('README.en.md'), new RegExp(`${productos} products`));
  assert.match(leer('README.en.md'), new RegExp(`${conFoto} with a photo`));
  assert.match(leer('README.en.md'), new RegExp(`${miles(codigos)} barcodes`));
});
