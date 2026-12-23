// Lo que hace web/index.html cuando un archivo de la app no llega al abrir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../../web/${ruta}`, import.meta.url), 'utf8');
const PAGINA = leer('index.html');
const AHORA = 1_798_000_000_000;
const CODIGO = { tagName: 'SCRIPT' };
const ESTILOS = { tagName: 'LINK', rel: 'stylesheet' };

/** Corre el guion de la portada con un navegador de mentira. primerFallo: hace cuántos milisegundos empezó a fallar. */
function abrir({ primerFallo = null } = {}) {
  const guion = PAGINA.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert.ok(guion, 'web/index.html debe tener el guion que vuelve a intentar');
  const pantalla = { innerHTML: '' };
  const vistas = { recargas: 0, esperas: [], pantalla };
  const oyentes = {};
  const memoria = primerFallo === null ? {} : { primerFallo: String(AHORA - primerFallo) };
  new Function('addEventListener', 'sessionStorage', 'location', 'setTimeout', 'document', 'Date', guion)(
    (tipo, fn) => { oyentes[tipo] = fn; },
    { getItem: (k) => memoria[k] ?? null, setItem: (k, v) => { memoria[k] = String(v); } },
    { reload: () => { vistas.recargas += 1; } },
    (fn, ms) => { vistas.esperas.push(ms); fn(); },
    { getElementById: (id) => (id === 'pantalla' ? pantalla : null) },
    { now: () => AHORA },
  );
  vistas.falla = (target) => oyentes.error({ target });
  return vistas;
}

test('si al abrir no llega un archivo de la app, prueba de nuevo sola', () => {
  for (const pieza of [CODIGO, ESTILOS]) {
    const vista = abrir();
    vista.falla(pieza);
    assert.equal(vista.recargas, 1, pieza.tagName);
    assert.ok(vista.esperas[0] >= 500, 'espera un poco antes de insistir');
    assert.equal(vista.pantalla.innerHTML, '');
  }
});

test('si fallan varios archivos a la vez, recarga una sola vez', () => {
  const vista = abrir();
  vista.falla(ESTILOS);
  vista.falla(CODIGO);
  assert.equal(vista.recargas, 1);
});

test('si a los 10 segundos sigue sin poder, deja de insistir, lo dice y ofrece un botón', () => {
  const vista = abrir({ primerFallo: 11_000 });
  vista.falla(CODIGO);
  assert.equal(vista.recargas, 0);
  assert.match(vista.pantalla.innerHTML, /No se pudo abrir/);
  assert.match(vista.pantalla.innerHTML, /<button[^>]*>Probar de nuevo<\/button>/);
});

test('un fallo de hace rato no cuenta: vuelve a insistir', () => {
  const vista = abrir({ primerFallo: 5 * 60_000 });
  vista.falla(CODIGO);
  assert.equal(vista.recargas, 1);
});

test('una foto o un ícono que no llegan no recargan la app, y un error del código tampoco', () => {
  const vista = abrir();
  vista.falla({ tagName: 'IMG' });
  vista.falla({ tagName: 'LINK', rel: 'icon' });
  vista.falla({}); // window
  assert.equal(vista.recargas, 0);
  assert.equal(vista.pantalla.innerHTML, '');
});

test('el guion va antes que lo que puede fallar', () => {
  assert.ok(PAGINA.indexOf('<script>') < PAGINA.indexOf('rel="stylesheet"'));
  assert.ok(PAGINA.indexOf('<script>') < PAGINA.indexOf('type="module"'));
});

test('el aviso de que no abrió usa estilos que existen, en la portada y en app.js', () => {
  const estilos = leer('css/app.css');
  for (const archivo of ['index.html', 'js/app.js']) {
    const aviso = leer(archivo).match(/innerHTML = `([^`]*No se pudo abrir la app[^`]*)`/)[1];
    const clases = [...aviso.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' '));
    assert.ok(clases.length > 0, archivo);
    for (const clase of clases) assert.match(estilos, new RegExp(`\\.${clase}[ ,:{]`), `${archivo}: .${clase}`);
  }
});
