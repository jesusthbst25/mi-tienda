// Servidor local para ver la app o la página pública en la computadora.
//   node herramientas/servidor.js                     → la app (web/) en http://localhost:5173/
//   node herramientas/servidor.js _sitio mi-tienda    → la página ya armada, en /mi-tienda/ como en GitHub Pages
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const [carpeta = 'web', dentroDe = ''] = process.argv.slice(2);
const RAIZ = fileURLToPath(new URL(`../${carpeta}/`, import.meta.url));
const BASE = dentroDe ? `/${dentroDe}/` : '/';
const PUERTO = Number(process.env.PORT) || (dentroDe ? 5180 : 5173);
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

createServer(async (pedido, respuesta) => {
  try {
    const ruta = decodeURIComponent(new URL(pedido.url, 'http://localhost').pathname);
    if (!ruta.startsWith(BASE)) {
      respuesta.writeHead(302, { Location: BASE }).end();
      return;
    }
    let archivo = normalize(join(RAIZ, ruta.slice(BASE.length)));
    if (!archivo.startsWith(RAIZ.endsWith(sep) ? RAIZ : RAIZ + sep) && archivo + sep !== RAIZ) {
      respuesta.writeHead(403).end('No permitido');
      return;
    }
    if ((await stat(archivo).catch(() => null))?.isDirectory()) {
      if (!ruta.endsWith('/')) {
        respuesta.writeHead(301, { Location: `${encodeURI(ruta)}/` }).end();
        return;
      }
      archivo = join(archivo, 'index.html');
    }
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('No encontrado');
  }
}).listen(PUERTO, () => {
  console.log(`Mi Tienda en http://localhost:${PUERTO}${BASE}`);
});
