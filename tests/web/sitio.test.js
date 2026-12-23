// La página pública: enlaces, plantilla y la demostración que se arma a partir de la app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { direcciones, repoDe, rellenar, paginaDemo } from '../../herramientas/armar-sitio.js';

const leer = (ruta) => readFileSync(new URL(`../../${ruta}`, import.meta.url), 'utf8');

test('el nombre del proyecto en GitHub sale de su dirección, con https o con ssh', () => {
  assert.equal(repoDe('https://github.com/ana/mi-tienda.git'), 'ana/mi-tienda');
  assert.equal(repoDe('https://github.com/ana/mi-tienda'), 'ana/mi-tienda');
  assert.equal(repoDe('git@github.com:ana/mi-tienda.git\n'), 'ana/mi-tienda');
  assert.equal(repoDe(''), null);
  assert.equal(repoDe('https://gitlab.com/ana/mi-tienda'), null);
});

test('la descarga siempre apunta a la última versión publicada', () => {
  const d = direcciones('Ana/mi-tienda');
  assert.equal(d.codigo, 'https://github.com/Ana/mi-tienda');
  assert.equal(d.apk, 'https://github.com/Ana/mi-tienda/releases/latest/download/MiTienda.apk');
  assert.equal(d.pagina, 'https://ana.github.io/mi-tienda/');
  assert.equal(d.autor, 'Ana');
});

test('la plantilla se llena completa: si falta un dato, no se publica a medias', () => {
  assert.equal(rellenar('<a href="{{apk}}">{{version}}</a>', { apk: 'x', version: '2.4' }), '<a href="x">2.4</a>');
  assert.throws(() => rellenar('{{apk}} {{otro}}', { apk: 'x' }), /otro/);
});

test('la página usa solo datos que el armado conoce', () => {
  const datos = { ...direcciones('ana/mi-tienda'), version: '9.9.9' };
  const html = rellenar(leer('sitio/index.html'), datos);
  assert.doesNotMatch(html, /\{\{/);
  assert.match(html, /releases\/latest\/download\/MiTienda\.apk/);
  assert.match(html, /9\.9\.9/);
});

test('la demostración es la misma app: solo cambia quién la enciende', () => {
  const app = leer('web/index.html');
  const demo = paginaDemo(app);
  assert.match(demo, /<script type="module" src="ejemplo\/encender\.js"><\/script>/);
  assert.doesNotMatch(demo, /src="js\/app\.js"/);
  assert.doesNotMatch(demo, /rel="manifest"/, 'la demostración no se instala');
  assert.match(demo, /<meta name="robots" content="noindex">/);
  assert.equal(demo.split('<body>')[1], app.split('<body>')[1], 'el cuerpo queda igual');
});

test('si la app cambia su arranque, el armado avisa en vez de publicar una demostración rota', () => {
  assert.throws(() => paginaDemo('<html><head></head><body></body></html>'), /app\.js/);
});

test('la versión es la misma en la página, en la app y en Android', () => {
  const { version } = JSON.parse(leer('package.json'));
  assert.ok(leer('android/app/src/main/AndroidManifest.xml').includes(`android:versionName="${version}"`), 'AndroidManifest.xml');
  assert.ok(leer('web/js/pantallas/ajustes.js').includes(`Mi Tienda ${version}<br>`), 'ajustes.js');
});
