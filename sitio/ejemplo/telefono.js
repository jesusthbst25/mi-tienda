// El celular de mentira de la demostración. Contesta lo mismo que la app de Android (PuenteNativo.java), pero todo
// pasa dentro de la página: no pide cámara ni micrófono, no abre WhatsApp y no manda nada a ningún lado.

const FRASE = 'tres panes, una leche y dos Inca Kola'; // lo que «oye» al tocar Hablar
const DURA = 3200; // cuánto se queda cada producto frente a la cámara
// Los dos primeros ya están en la tienda. El último es nuevo: la app reconoce el código y pregunta el precio.
const FRENTE_A_LA_CAMARA = [
  { codigo: '7758574005213', foto: 'fotos/lays.webp' },
  { codigo: '7750236000239', foto: 'fotos/inca-kola-personal.webp' },
  { codigo: '7758574004445', foto: 'fotos/doritos.webp' },
];

// ---------- El código de barras, como se imprime ----------
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'];
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const alReves = (texto) => [...texto].reverse().join('');

/** Los anchos de un EAN-13, en módulos: barra, espacio, barra… (95 en total). */
export function anchosEAN(codigo) {
  const [primero, ...resto] = [...codigo].map(Number);
  const izquierda = resto.slice(0, 6).map((d, i) => (PARIDAD[primero][i] === 'L' ? L[d] : alReves(L[d])));
  const derecha = resto.slice(6).map((d) => L[d]);
  return [...`111${izquierda.join('')}11111${derecha.join('')}111`].map(Number);
}

function pintarEtiqueta(c, codigo, centro, arriba) {
  const modulo = 3.5;
  const largo = 95 * modulo;
  c.fillStyle = '#fff';
  c.fillRect(centro - largo / 2 - 36, arriba, largo + 72, 168);
  c.fillStyle = '#111';
  let x = centro - largo / 2;
  anchosEAN(codigo).forEach((ancho, i) => {
    if (i % 2 === 0) c.fillRect(x, arriba + 16, ancho * modulo, 112);
    x += ancho * modulo;
  });
  c.font = '700 26px sans-serif';
  c.textAlign = 'center';
  c.fillText(codigo, centro, arriba + 156);
}

const cargarFoto = (ruta) =>
  new Promise((resolve) => {
    const foto = new Image();
    foto.onload = () => resolve(foto);
    foto.onerror = () => resolve(null);
    foto.src = ruta;
  });

/** Una cámara que mira el mostrador: los productos pasan uno por uno, con el pulso de una mano. */
async function camaraDeMentira() {
  const productos = await Promise.all(FRENTE_A_LA_CAMARA.map(async (p) => ({ ...p, imagen: await cargarFoto(p.foto) })));
  const lienzo = document.createElement('canvas');
  Object.assign(lienzo, { width: 1080, height: 1920 });
  const c = lienzo.getContext('2d');
  const empezo = performance.now();
  let prendida = true;
  (function pintar() {
    if (!prendida) return;
    const van = performance.now() - empezo;
    const actual = productos[Math.floor(van / DURA)];
    c.fillStyle = '#c98f52';
    c.fillRect(0, 0, 1080, 1920);
    c.fillStyle = '#b97f43';
    for (let y = 40; y < 1920; y += 130) c.fillRect(0, y, 1080, 5);
    if (actual) {
      const entrada = Math.max(0, 1 - (van % DURA) / 350) * 700;
      c.save();
      c.translate(540 + entrada + Math.sin(van / 330) * 9, 960 + Math.cos(van / 270) * 7);
      c.rotate(0.05);
      c.fillStyle = '#fff';
      c.fillRect(-250, -250, 500, 500);
      if (actual.imagen) c.drawImage(actual.imagen, -150, -245, 300, 300);
      pintarEtiqueta(c, actual.codigo, 0, 66);
      c.restore();
    }
    setTimeout(pintar, 40);
  })();
  const flujo = lienzo.captureStream(25);
  for (const pista of flujo.getTracks()) {
    const parar = pista.stop.bind(pista);
    pista.stop = () => {
      prendida = false;
      parar();
    };
  }
  return flujo;
}

// ---------- Lo que se ve encima de la app ----------

/** Un cartelito que explica qué haría el celular de verdad. */
function globo(titulo, texto = '', boton = 'Entendido') {
  const caja = document.createElement('div');
  caja.className = 'globo';
  caja.setAttribute('role', 'status');
  const parrafo = Object.assign(document.createElement('p'), { textContent: titulo });
  const fuerte = Object.assign(document.createElement('strong'), { textContent: texto });
  caja.append(parrafo, fuerte);
  if (boton) {
    const cerrar = Object.assign(document.createElement('button'), { type: 'button', textContent: boton });
    cerrar.addEventListener('click', () => caja.remove());
    caja.append(cerrar);
  }
  document.querySelector('.globo')?.remove();
  document.body.append(caja);
  return { decir: (algo) => { fuerte.textContent = algo; }, cerrar: () => caja.remove() };
}

function dictar() {
  const cartel = globo('Te escucho…', '', '');
  const palabras = FRASE.split(' ');
  palabras.forEach((_, i) => setTimeout(() => cartel.decir(`«${palabras.slice(0, i + 1).join(' ')}»`), 350 + i * 170));
  setTimeout(() => {
    cartel.cerrar();
    window.TiendaVoz.oido([FRASE]);
  }, 1100 + palabras.length * 170);
}

// ---------- La voz ----------
const enSoles = (monto) => {
  const soles = Math.floor(monto / 100);
  const centimos = monto % 100;
  return [soles && `${soles} ${soles === 1 ? 'sol' : 'soles'}`, centimos && `${centimos} céntimos`].filter(Boolean).join(' con ');
};

/** Lo mismo que dice la app de Android (YapeVoz.java). */
export const textoVoz = ({ nombre, monto, codigo }) =>
  `Yape de ${nombre.replace('*', '')}. ${enSoles(monto)}. Código ${[...codigo].join(', ')}.`;

function hablar(texto) {
  if (!window.speechSynthesis) return;
  const dicho = new SpeechSynthesisUtterance(texto);
  const voces = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('es'));
  dicho.voice = voces.find((v) => /PE|US|MX|419/.test(v.lang)) ?? voces[0] ?? null;
  dicho.lang = dicho.voice?.lang ?? 'es-PE';
  speechSynthesis.cancel();
  speechSynthesis.speak(dicho);
}

// ---------- El celular ----------

/** Pone window.TiendaNativa y devuelve { llegaYape({ monto, nombre, codigo, voz }) }. */
export function ponerTelefono() {
  let pendientes = [];
  const avisos = [];
  window.TiendaNativa = {
    estado: () => JSON.stringify({ disponible: true, activo: true, voz: true, oye: true }),
    abrirPermiso() {},
    vozActiva() {},
    pantallaEncendida() {},
    yapesPendientes: () => JSON.stringify(pendientes),
    confirmarYapes(ids) {
      const recibidos = JSON.parse(ids);
      pendientes = pendientes.filter((y) => !recibidos.includes(y.id));
    },
    diagnostico: () => JSON.stringify(avisos),
    guardarRespaldo() {},
    respaldoGuardado: () => '',
    estadoRespaldo: () => JSON.stringify({ celular: Date.now() - 4 * 60_000, google: new Date().setHours(2, 10, 0, 0) - 86_400_000 }),
    enviarCopia: () => globo('En tu celular se abriría WhatsApp o Drive para mandar la copia.'),
    escuchar: dictar,
  };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = camaraDeMentira;
  if (navigator.storage) navigator.storage.persist = async () => false; // que el navegador no pregunte nada
  document.addEventListener('click', (ev) => {
    const enlace = ev.target.closest?.('a[href^="https://wa.me/"]');
    if (!enlace) return;
    ev.preventDefault();
    globo('En tu celular se abriría WhatsApp con este mensaje:', new URL(enlace.href).searchParams.get('text'));
  });

  return {
    llegaYape({ monto, nombre, codigo, voz = false }) {
      const at = Date.now();
      const texto = `${nombre} te envió un pago por S/ ${(monto / 100).toFixed(2)}. El cód. de seguridad es: ${codigo}`;
      const yape = { id: `demo-${at}-${codigo}`, at, monto, nombre, codigo, estado: 'ok', origen: 'android', crudo: texto };
      pendientes.push(yape);
      avisos.unshift({ at, titulo: 'Confirmación de Pago', texto, monto, resultado: 'ok' });
      window.TiendaYape?.revisar();
      if (voz) hablar(textoVoz(yape));
    },
  };
}
