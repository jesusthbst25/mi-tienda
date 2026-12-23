// Service worker: guarda la app para que abra sin internet (iPhone y navegador; Android ya la lleva dentro).
// Si cambias algún archivo, sube el número de VERSION para que los celulares bajen lo nuevo.
const VERSION = 'mi-tienda-v10';

// Las fotos de los productos (fotos/) no van aquí: cada una se guarda la primera vez que se ve.
const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'fuentes/EricaOne-Regular.ttf',
  'fuentes/NationalPark-Bold.ttf',
  'fuentes/NationalPark-Regular.ttf',
  'iconos/icono-180.png',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'iconos/icono-maskable-512.png',
  'js/app.js',
  'js/nativo.js',
  'js/datos/catalogo.js',
  'js/datos/codigos.js',
  'js/datos/db.js',
  'js/datos/estado.js',
  'js/logica/barras.js',
  'js/logica/caja.js',
  'js/logica/compras.js',
  'js/logica/dibujo.js',
  'js/logica/dinero.js',
  'js/logica/fiados.js',
  'js/logica/hablar.js',
  'js/logica/precios.js',
  'js/logica/foto.js',
  'js/logica/respaldo.js',
  'js/logica/teclado.js',
  'js/logica/yape.js',
  'js/pantallas/ajustes.js',
  'js/pantallas/caja.js',
  'js/pantallas/cliente.js',
  'js/pantallas/compras.js',
  'js/pantallas/copia.js',
  'js/pantallas/elegir-cliente.js',
  'js/pantallas/elegir-producto.js',
  'js/pantallas/elegir.js',
  'js/pantallas/fiados.js',
  'js/pantallas/fotos.js',
  'js/pantallas/granel.js',
  'js/pantallas/hablar.js',
  'js/pantallas/inicio.js',
  'js/pantallas/leer-codigo.js',
  'js/pantallas/llegada-yape.js',
  'js/pantallas/poner-precio.js',
  'js/pantallas/precios.js',
  'js/pantallas/producto.js',
  'js/pantallas/vender.js',
  'js/ui/camara.js',
  'js/ui/componentes.js',
  'js/ui/dibujos.js',
  'js/ui/escapar.js',
  'js/ui/estante.js',
  'js/ui/formato.js',
  'js/ui/iconos.js',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n.startsWith('mi-tienda-') && n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const TRES_SEGUNDOS = 3000;

// Primero internet (para tener lo último); si no hay, tarda más de 3 segundos o contesta con un error, lo guardado.
// Lo que nunca se guardó, como una foto que se ve por primera vez, se espera lo que haga falta.
async function redPrimero(pedido) {
  const cache = await caches.open(VERSION);
  const deInternet = fetch(pedido).then(
    (respuesta) => {
      if (respuesta.ok) cache.put(pedido, respuesta.clone());
      return respuesta;
    },
    () => null,
  );
  const aTiempo = await Promise.race([deInternet, new Promise((resolve) => { setTimeout(resolve, TRES_SEGUNDOS, null); })]);
  if (aTiempo?.ok) return aTiempo;
  const guardada = await cache.match(pedido, { ignoreSearch: true });
  if (guardada) return guardada;
  const portada = pedido.mode === 'navigate' && (await cache.match('index.html'));
  return portada || (await deInternet) || Response.error();
}

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;
  evento.respondWith(redPrimero(pedido));
});
