// El logo de Mi Tienda: el gato de la bodega asomado al mostrador, entre el pan y la leche, bajo el toldo.
// Lo guarda en PNG para la web y para Android: node herramientas/iconos.js
// Usa Edge (viene con Windows) para pintarlo y ffmpeg para achicarlo.
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const correr = promisify(execFile);
const PROYECTO = fileURLToPath(new URL('../', import.meta.url));
const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const TINTA = '#12312e';

// Lienzo de 108 × 108, como los íconos de Android: siempre se ve del 18 al 90; el resto lo recorta el celular.
const ondas = (bajo) =>
  Array.from({ length: 9 }, (_, i) => `M${(-10.8 + 14.4 * i).toFixed(1)}-2h14.400v${bajo}a7.200 7.200 0 0 1-14.400 0z`);
const toldo = `<path d="${ondas(37).join('')}" opacity=".3"/>${ondas(33)
  .map((d, i) => `<path d="${d}" fill="${i % 2 ? '#fff' : '#ffc928'}"/>`)
  .join('')}`;
const mostrador = `<path d="M-2 77h112v33H-2z" fill="#c98f52"/><path d="M-2 77h112v3.400H-2z" fill="#e6b478"/><path d="M-2 80.400h112v2.200H-2z" fill="#9c6a36"/>`;

const orejas = 'M-17 0C-19-12-18-22-17-29c.3-1.600 1.800-2 3-1l7 6c4-1.200 10-1.200 14 0l7-6c1.200-1 2.700-.6 3 1 1 7 2 17 0 29z';
const cara = `<path d="M-10-12.500c1.600-2.600 4.600-2.600 6.200 0M3.800-12.500c1.600-2.600 4.600-2.600 6.200 0" stroke-width="2.100"/>
  <path d="M0-6.200v1.800M-3.800-4c1.200 1.600 3 1.600 3.800-.4.800 2 2.600 2 3.800.4" stroke-width="1.500"/>`;
const gato = `<g transform="translate(54 79)"><path d="${orejas}" fill="#f08a2c"/>
  <path d="M-14.500-25.500l5 4.300-5.500 4zM14.500-25.500l-5 4.300 5.500 4z" fill="#ffd9b0"/>
  <path d="M-3-24.800h6l-1.200 6.500h-3.600zM-9-23.600l2.800-.7.600 4.500zM9-23.600l-2.800-.7-.6 4.500z" fill="#c4601a"/>
  <ellipse cy="-5" rx="8" ry="5.500" fill="#fff3e2"/><path d="M-2.200-8.600h4.400L0-6.200z" fill="${TINTA}"/>
  <g stroke="${TINTA}" fill="none" stroke-linecap="round">${cara}</g></g>`;
const patas = [45.500, 62.500]
  .map((x) => `<rect x="${x - 5.2}" y="73.500" width="10.400" height="8.600" rx="4.300" fill="#f08a2c"/>
    <path d="M${x - 1.7} 78.600v2.600M${x + 1.7} 78.600v2.600" stroke="#c4601a" stroke-width="1.200" stroke-linecap="round"/>`)
  .join('');
const pan = `<g transform="translate(32.500 72.300)"><ellipse rx="11" ry="8.400" fill="#e9a44c"/><path d="M-11 0a11 8.400 0 0 0 22 0c-3 3.600-19 3.600-22 0z" fill="#c97f2c"/>
  <path d="M-6.500-2.800C-3-.6 3-.6 6.500-2.800" stroke="#fbe0b0" stroke-width="2.600" fill="none" stroke-linecap="round"/></g>`;
const leche = `<g transform="translate(76.500 62.500) scale(.9)"><path d="M-3-17h6v6c0 3 4.500 4.500 4.500 10V18h-15V-1C-7.500-6.500-3-8-3-11z" fill="#f4fbff"/>
  <path d="M3-17v6c0 3 4.500 4.500 4.500 10V18h-4V-1C3.500-6 .5-8 .5-11v-6z" fill="#cfe3ee"/><rect x="-4" y="-20.500" width="8" height="5" rx="1.400" fill="#1e45be"/></g>`;

const fondo = `<defs><radialGradient id="luz" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#2a8a7e"/><stop offset="1" stop-color="#12504a"/></radialGradient></defs>
  <path d="M-2-2h112v112H-2z" fill="url(#luz)"/>${mostrador}${toldo}`;
// El gato va detrás del mostrador: se corta justo en la tabla.
const figura = `<clipPath id="detras"><path d="M0 0h108v77H0z"/></clipPath><g clip-path="url(#detras)">${gato}</g>${leche}${pan}${patas}`;
// Íconos de un solo color de Android 13: toldo a rayas y silueta del gato, con la cara calada.
const mono = `<mask id="cara"><path d="M0 0h108v108H0z" fill="#fff"/><g transform="translate(54 79)" stroke="#000" fill="none" stroke-linecap="round">${cara}<path d="M-2.200-8.600h4.400L0-6.200z" fill="#000" stroke="none"/></g></mask>
  <clipPath id="recorte"><path d="M22 22h64v55H22z"/></clipPath><g fill="#fff"><g clip-path="url(#recorte)"><path d="${ondas(33).filter((_, i) => i % 2 === 0).join('')}"/><path mask="url(#cara)" d="M0 0" /><g mask="url(#cara)"><path transform="translate(54 79)" d="${orejas}"/></g></g><rect x="24" y="79" width="60" height="5" rx="2.500"/></g>`;

const svg = (dentro, { desde = 0, hasta = 108, radio = 0 } = {}) => {
  const lado = hasta - desde;
  const marco = `<clipPath id="marco"><rect x="${desde}" y="${desde}" width="${lado}" height="${lado}" rx="${lado * radio}"/></clipPath>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${desde} ${desde} ${lado} ${lado}">${marco}<g clip-path="url(#marco)">${dentro}</g></svg>`;
};

const RES = 'android/app/src/main/res';
const DENSIDADES = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const LAMINAS = {
  redondeado: { svg: svg(fondo + figura, { desde: 16, hasta: 92, radio: 0.22 }), salidas: { 'web/iconos/icono-192.png': 192, 'web/iconos/icono-512.png': 512, ...Object.fromEntries(Object.entries(DENSIDADES).map(([d, t]) => [`${RES}/mipmap-${d}/ic_launcher.png`, t])) } },
  entero: { svg: svg(fondo + figura), salidas: { 'web/iconos/icono-maskable-512.png': 512 } },
  iphone: { svg: svg(fondo + figura, { desde: 14, hasta: 94 }), salidas: { 'web/iconos/icono-180.png': 180 } },
  fondo: { svg: svg(fondo), salidas: { [`${RES}/mipmap-xxxhdpi/ic_launcher_fondo.png`]: 432 } },
  figura: { svg: svg(figura), salidas: { [`${RES}/mipmap-xxxhdpi/ic_launcher_figura.png`]: 432 } },
  mono: { svg: svg(mono), salidas: { [`${RES}/mipmap-xxxhdpi/ic_launcher_mono.png`]: 432 } },
};

const taller = mkdtempSync(join(tmpdir(), 'mitienda-iconos-'));
try {
  for (const [nombre, lamina] of Object.entries(LAMINAS)) {
    const pagina = join(taller, `${nombre}.html`);
    const grande = join(taller, `${nombre}.png`);
    writeFileSync(pagina, `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:1024px;height:1024px}</style>${lamina.svg}`);
    await correr(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1', '--default-background-color=00000000',
      `--user-data-dir=${join(taller, 'perfil')}`, '--window-size=1024,1024', `--screenshot=${grande}`, pathToFileURL(pagina).href], { timeout: 30_000 });
    for (const [ruta, tamano] of Object.entries(lamina.salidas)) {
      const salida = join(PROYECTO, ruta);
      mkdirSync(dirname(salida), { recursive: true });
      await correr('ffmpeg', ['-y', '-loglevel', 'error', '-i', grande, '-vf', `scale=${tamano}:${tamano}:flags=lanczos`, '-frames:v', '1', salida]);
      console.log('listo', ruta);
    }
  }
} finally {
  rmSync(taller, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
