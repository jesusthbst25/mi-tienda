// Arma la página pública en _sitio/: la descarga (sitio/), la app web (app/) y la demostración (demo/).
//   node herramientas/armar-sitio.js
// Los enlaces salen del proyecto de GitHub: GITHUB_REPOSITORY en GitHub Actions, o el «origin» de git en la PC.
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROYECTO = fileURLToPath(new URL('../', import.meta.url));
const SALIDA = join(PROYECTO, '_sitio');

/** "https://github.com/ana/mi-tienda.git" o "git@github.com:ana/mi-tienda.git" → "ana/mi-tienda"; null si no es de GitHub. */
export const repoDe = (direccion) => direccion.trim().match(/github\.com[/:]([^/\s]+\/[^/\s]+?)(?:\.git)?$/)?.[1] ?? null;

export function direcciones(repo) {
  const [autor, proyecto] = repo.split('/');
  const codigo = `https://github.com/${repo}`;
  return {
    autor,
    codigo,
    apk: `${codigo}/releases/latest/download/MiTienda.apk`,
    pagina: `https://${autor.toLowerCase()}.github.io/${proyecto}/`,
  };
}

/** Cambia cada {{dato}} por su valor. */
export const rellenar = (plantilla, datos) =>
  plantilla.replace(/\{\{(\w+)\}\}/g, (_, nombre) => {
    if (!(nombre in datos)) throw new Error(`La página pide {{${nombre}}} y el armado no lo conoce.`);
    return datos[nombre];
  });

/** La portada de la app, encendida por la demostración (sitio/ejemplo/). */
export function paginaDemo(html) {
  const arranque = '<script type="module" src="js/app.js"></script>';
  if (!html.includes(arranque)) throw new Error('web/index.html ya no enciende js/app.js: revisa paginaDemo().');
  return html
    .replace(arranque, '<link rel="stylesheet" href="ejemplo/ejemplo.css">\n    <script type="module" src="ejemplo/encender.js"></script>')
    .replace(/\s*<link rel="manifest"[^>]*>/, '')
    .replace('</title>', ', demostración</title>\n    <meta name="robots" content="noindex">');
}

function miRepo() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const origen = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: PROYECTO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return repoDe(origen) ?? 'usuario/mi-tienda';
  } catch {
    return 'usuario/mi-tienda'; // todavía no está en GitHub: la página se ve igual, pero sus enlaces no llevan a nada
  }
}

function armar() {
  const { version } = JSON.parse(readFileSync(join(PROYECTO, 'package.json'), 'utf8'));
  const datos = { ...direcciones(miRepo()), version };
  rmSync(SALIDA, { recursive: true, force: true });
  cpSync(join(PROYECTO, 'sitio'), SALIDA, { recursive: true, filter: (ruta) => !/[\\/]ejemplo$/.test(ruta) });
  writeFileSync(join(SALIDA, 'index.html'), rellenar(readFileSync(join(PROYECTO, 'sitio/index.html'), 'utf8'), datos));
  for (const destino of ['app', 'demo']) cpSync(join(PROYECTO, 'web'), join(SALIDA, destino), { recursive: true });
  cpSync(join(PROYECTO, 'sitio/ejemplo'), join(SALIDA, 'demo/ejemplo'), { recursive: true });
  writeFileSync(join(SALIDA, 'demo/index.html'), paginaDemo(readFileSync(join(PROYECTO, 'web/index.html'), 'utf8')));
  rmSync(join(SALIDA, 'demo/sw.js')); // la demostración no se guarda para usarla sin internet
  console.log(`Listo: _sitio/ para ${datos.pagina}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) armar();
