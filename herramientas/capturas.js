// Saca las imágenes de la página y del README usando la demostración, con Chrome o Edge sin ventana.
//   node herramientas/armar-sitio.js && node herramientas/capturas.js
// Necesita Chrome o Edge (o su ruta en la variable CHROME) y ffmpeg, que arma la animación.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROYECTO = fileURLToPath(new URL('../', import.meta.url));
const PUERTO = 5199;
const PAGINA = `http://localhost:${PUERTO}/mi-tienda/`;
const FRANJA = 56; // el alto de la franja de probar.html: queda fuera de las capturas
const CELULAR = { ancho: 412, alto: 854 };
const NAVEGADOR = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((ruta) => ruta && existsSync(ruta));

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const temporal = mkdtempSync(join(tmpdir(), 'mi-tienda-capturas-'));

/** Espera a que un programa escriba algo que calce con `patron`. */
const cuandoDiga = (flujo, patron) =>
  new Promise((resolve) => {
    let dicho = '';
    flujo.on('data', (parte) => {
      dicho += parte;
      const calza = dicho.match(patron);
      if (calza) resolve(calza[0]);
    });
  });

// ---------- El navegador, por el protocolo de DevTools ----------
async function abrirNavegador() {
  const proceso = spawn(
    NAVEGADOR,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${join(temporal, 'perfil')}`, '--no-first-run', '--hide-scrollbars', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const canal = new WebSocket(await cuandoDiga(proceso.stderr, /ws:\/\/\S+/));
  await new Promise((resolve) => canal.addEventListener('open', resolve, { once: true }));
  const esperando = new Map();
  let turno = 0;
  canal.addEventListener('message', ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const quien = esperando.get(id);
    if (!quien) return;
    esperando.delete(id);
    if (error) quien.reject(new Error(error.message));
    else quien.resolve(result);
  });
  const pedir = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      turno += 1;
      esperando.set(turno, { resolve, reject });
      canal.send(JSON.stringify({ id: turno, method, params, sessionId }));
    });

  return {
    async pestana(ruta, { ancho, alto, escala = 1 }) {
      const { targetId } = await pedir('Target.createTarget', { url: 'about:blank', newWindow: true });
      const { sessionId } = await pedir('Target.attachToTarget', { targetId, flatten: true });
      const aqui = (metodo, datos) => pedir(metodo, datos, sessionId);
      await aqui('Page.enable');
      await aqui('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: false });
      await aqui('Page.addScriptToEvaluateOnNewDocument', { source: `(${ponerLaHora})()` });
      await aqui('Page.navigate', { url: PAGINA + ruta });
      const hacer = async (codigo) => {
        const { result, exceptionDetails } = await aqui('Runtime.evaluate', { expression: `(async () => { ${codigo} })()`, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      };
      for (let i = 0; !(await hacer("return document.querySelector('#yape')?.disabled === false").catch(() => false)); i += 1) {
        if (i > 100) throw new Error(`La demostración no encendió en ${ruta || 'la portada'}`);
        await pausa(100);
      }
      return {
        hacer,
        /** Toca un botón de la app, que corre dentro del marco. */
        tocar: (selector) => hacer(`document.querySelector('#demo').contentDocument.querySelector(${JSON.stringify(selector)}).click()`),
        llegaYape: () => hacer("document.querySelector('#yape').click()"),
        async foto(formato, calidad, recorte) {
          const { data } = await aqui('Page.captureScreenshot', { format: formato, quality: calidad, clip: recorte && { ...recorte, scale: 1 } });
          return Buffer.from(data, 'base64');
        },
      };
    },
    async cerrar() {
      const fin = new Promise((resolve) => proceso.once('exit', resolve));
      await pedir('Browser.close').catch(() => {});
      await fin;
    },
  };
}

/** Corre dentro de la página: en las capturas siempre son las 6 y 20 de la tarde. */
function ponerLaHora() {
  const Real = Date;
  const corrido = new Real().setHours(18, 20, 0, 0) - Real.now();
  window.Date = class extends Real {
    constructor(...datos) {
      if (datos.length) super(...datos);
      else super(Real.now() + corrido);
    }

    static now() {
      return Real.now() + corrido;
    }
  };
}

const SOLO_LA_APP = { x: 0, y: FRANJA, width: CELULAR.ancho, height: CELULAR.alto };
const CERRAR = '.hoja [data-accion=cerrar-hoja]';
const pestana = (nombre) => `nav [href="#/${nombre}"], nav [data-ruta="#/${nombre}"]`;

// ---------- Las capturas ----------
async function pantallas(navegador) {
  const carpeta = join(PROYECTO, 'sitio/capturas');
  mkdirSync(carpeta, { recursive: true });
  const app = await navegador.pestana('probar.html', { ancho: CELULAR.ancho, alto: CELULAR.alto + FRANJA, escala: 2 });
  const guardar = async (nombre) => writeFileSync(join(carpeta, `${nombre}.webp`), await app.foto('webp', 82, SOLO_LA_APP));
  await pausa(2500);
  await guardar('vender');
  await app.llegaYape();
  await pausa(1500);
  await guardar('pagado');
  await app.tocar(CERRAR);
  await pausa(500);
  for (const nombre of ['fiados', 'caja', 'precios']) {
    await app.tocar(pestana(nombre));
    await pausa(1200);
    await guardar(nombre);
  }
}

/** La imagen que sale al compartir el enlace: la misma fachada, con el nombre bien grande. */
async function portada(navegador) {
  const pagina = await navegador.pestana('', { ancho: 1200, alto: 630 });
  await pagina.hacer(`document.querySelector('h1').textContent = 'Mi Tienda';
    document.head.append(Object.assign(document.createElement('style'), { textContent: \`
      .letrero, .nota, .descarga { display: none !important }
      .toldo { height: 112px; background-size: 150px 98px, 100% 55px }
      .adentro { padding: 0 104px 0 64px } .mensaje { padding-top: 104px } h1 { font-size: 118px } .bajada { max-width: 25ch; font-size: 34px }
      .gato { --ancho: 236px; margin-top: 0 } .celular { --escala: .58 } .mostrador { height: 60px }\` }))`);
  await pausa(2500);
  await pagina.llegaYape();
  await pausa(1500);
  writeFileSync(join(PROYECTO, 'sitio/portada.jpg'), await pagina.foto('jpeg', 88));
}

/** Un paseo por la app para el README: llega un Yape, se vende hablando y se lee un código de barras. */
async function animacion(navegador) {
  const app = await navegador.pestana('probar.html', { ancho: CELULAR.ancho, alto: CELULAR.alto + FRANJA });
  await pausa(2500);
  let grabando = true;
  const cuadros = [];
  const grabacion = (async () => {
    while (grabando) {
      const empezo = performance.now();
      const archivo = join(temporal, `${String(cuadros.length).padStart(4, '0')}.jpg`);
      writeFileSync(archivo, await app.foto('jpeg', 95, SOLO_LA_APP));
      cuadros.push({ archivo, empezo });
      await pausa(Math.max(0, 100 - (performance.now() - empezo)));
    }
  })();
  const pasos = [
    [1300, () => app.llegaYape()],
    [2300, () => app.tocar(CERRAR)],
    [900, () => app.tocar('[data-accion=hablar]')],
    [4600, () => app.tocar('[data-accion=leer-codigo]')],
    [5200, () => app.tocar(CERRAR)],
    [1800, () => app.tocar(pestana('caja'))],
    [2000, () => app.tocar(pestana('fiados'))],
    [2000, () => {}],
  ];
  for (const [espera, hacer] of pasos) {
    await pausa(espera);
    await hacer();
  }
  grabando = false;
  await grabacion;
  const lista = cuadros.map(({ archivo, empezo }, i) => {
    const dura = ((cuadros[i + 1]?.empezo ?? empezo + 100) - empezo) / 1000;
    return `file '${archivo.replaceAll('\\', '/')}'\nduration ${dura.toFixed(3)}`;
  });
  writeFileSync(join(temporal, 'cuadros.txt'), lista.join('\n'));
  mkdirSync(join(PROYECTO, 'docs/imagenes'), { recursive: true });
  const filtro = 'fps=10,scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle';
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(temporal, 'cuadros.txt'), '-vf', filtro, join(PROYECTO, 'docs/imagenes/demo.gif')]);
}

// ---------- Todo junto ----------
if (!NAVEGADOR) throw new Error('No encontré Chrome ni Edge. Pon su ruta en la variable CHROME.');
const servidor = spawn(process.execPath, [join(PROYECTO, 'herramientas/servidor.js'), '_sitio', 'mi-tienda'], {
  env: { ...process.env, PORT: String(PUERTO) },
  stdio: ['ignore', 'pipe', 'inherit'],
});
try {
  await cuandoDiga(servidor.stdout, /http/);
  const navegador = await abrirNavegador();
  try {
    await Promise.all([pantallas(navegador), portada(navegador), animacion(navegador)]);
  } finally {
    await navegador.cerrar();
  }
  console.log('Listo: sitio/capturas/, sitio/portada.jpg y docs/imagenes/demo.gif');
} finally {
  servidor.kill();
  rmSync(temporal, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
