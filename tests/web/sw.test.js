import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../../web/', import.meta.url));

function archivosDe(carpeta) {
  return readdirSync(carpeta).flatMap((nombre) => {
    const ruta = join(carpeta, nombre);
    return statSync(ruta).isDirectory() ? archivosDe(ruta) : [ruta];
  });
}

function listaDelServiceWorker() {
  const codigo = readFileSync(join(WEB, 'sw.js'), 'utf8');
  const bloque = codigo.match(/const ARCHIVOS = \[([\s\S]*?)\];/);
  assert.ok(bloque, 'sw.js debe tener const ARCHIVOS = [...]');
  return [...bloque[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

test('el service worker guarda para usar sin internet todo el código y los estilos', () => {
  const lista = listaDelServiceWorker();
  const necesarios = archivosDe(WEB)
    .map((ruta) => relative(WEB, ruta).split(sep).join('/'))
    .filter((ruta) => /\.(js|css|html|webmanifest)$/.test(ruta) && ruta !== 'sw.js');
  for (const archivo of necesarios) assert.ok(lista.includes(archivo), `falta ${archivo} en ARCHIVOS de sw.js`);
});

test('todo lo que el service worker guarda existe', () => {
  for (const archivo of listaDelServiceWorker()) {
    if (archivo === './') continue;
    assert.ok(existsSync(join(WEB, archivo)), `${archivo} no existe`);
  }
});

/** Enciende sw.js con un navegador de mentira. red: qué responde internet. guardado: { nombre de la caché: { url: respuesta } }. */
function encender({ red = async () => new Response('de internet'), guardado = {} } = {}) {
  const oyentes = {};
  const caches = {
    keys: async () => Object.keys(guardado),
    delete: async (n) => delete guardado[n],
    open: async (n) => {
      const cache = (guardado[n] ??= {});
      return {
        addAll: async () => {},
        put: async (pedido, respuesta) => { cache[pedido.url] = respuesta; },
        match: async (pedido) => cache[pedido.url ?? pedido],
      };
    },
  };
  const yo = {
    location: { origin: 'https://ana.github.io' },
    addEventListener: (tipo, fn) => { oyentes[tipo] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  new Function('self', 'caches', 'fetch', readFileSync(join(WEB, 'sw.js'), 'utf8'))(yo, caches, red);
  const pedir = (archivo) => {
    let respuesta;
    oyentes.fetch({
      request: { method: 'GET', mode: 'cors', url: `https://ana.github.io/mi-tienda/app/${archivo}` },
      respondWith: (r) => { respuesta = r; },
    });
    return respuesta;
  };
  const activar = async () => {
    let trabajo;
    oyentes.activate({ waitUntil: (p) => { trabajo = p; } });
    await trabajo;
  };
  return { pedir, activar, guardado };
}

const VERSION = readFileSync(join(WEB, 'sw.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
const lento = (texto) => () => new Promise((resolve) => { setTimeout(() => resolve(new Response(texto)), 10_000); });
/** Deja que avancen las promesas pendientes entre un salto de reloj y otro. */
const respirar = () => new Promise((resolve) => { setImmediate(resolve); });

test('al actualizarse borra solo sus versiones viejas, no lo que guardaron otras páginas de la misma dirección', async () => {
  const { activar, guardado } = encender({ guardado: { 'mi-tienda-v1': {}, 'otra-app-v3': {}, fotos: {} } });
  await activar();
  assert.deepEqual(Object.keys(guardado), ['otra-app-v3', 'fotos']);
});

test('con internet muy lento usa lo guardado a los 3 segundos', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const foto = 'https://ana.github.io/mi-tienda/app/fotos/pan.webp';
  const { pedir } = encender({ red: lento('de internet'), guardado: { [VERSION]: { [foto]: new Response('guardada') } } });
  const respuesta = pedir('fotos/pan.webp');
  await respirar();
  t.mock.timers.tick(3000);
  assert.equal(await (await respuesta).text(), 'guardada');
});

test('con internet muy lento, lo que nunca se guardó se espera en vez de darlo por perdido', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { pedir, guardado } = encender({ red: lento('de internet') });
  const respuesta = pedir('fotos/pan.webp');
  await respirar();
  t.mock.timers.tick(3000);
  await respirar();
  t.mock.timers.tick(7000);
  assert.equal(await (await respuesta).text(), 'de internet');
  await respirar();
  assert.deepEqual(Object.keys(guardado[VERSION]), ['https://ana.github.io/mi-tienda/app/fotos/pan.webp']);
});

test('sin internet, lo que nunca se guardó da error y no se queda esperando', async () => {
  const { pedir } = encender({ red: async () => { throw new TypeError('sin internet'); } });
  assert.equal((await pedir('fotos/pan.webp')).type, 'error');
});

test('si el servidor contesta con un error, usa lo guardado', async () => {
  const archivo = 'https://ana.github.io/mi-tienda/app/js/app.js';
  const red = async () => new Response('no disponible', { status: 503 });
  const { pedir, guardado } = encender({ red, guardado: { [VERSION]: { [archivo]: new Response('guardado') } } });
  assert.equal(await (await pedir('js/app.js')).text(), 'guardado');
  assert.equal(guardado[VERSION][archivo].status, 200, 'el error no debe tapar lo guardado');
});

test('si el servidor contesta con un error y no hay nada guardado, entrega ese error', async () => {
  const { pedir } = encender({ red: async () => new Response('no está', { status: 404 }) });
  assert.equal((await pedir('fotos/pan.webp')).status, 404);
});
