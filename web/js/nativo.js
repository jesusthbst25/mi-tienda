// Puente con la app de Android (window.TiendaNativa). En el navegador o en iPhone hay reemplazos simples.
const nativa = () => window.TiendaNativa;

export const esAndroid = () => typeof window.TiendaNativa !== 'undefined';

function leerJSON(texto, siFalla) {
  try {
    return JSON.parse(texto);
  } catch {
    return siFalla;
  }
}

/** { disponible, activo, voz }: disponible solo en la app de Android. */
export function estadoVerificador() {
  if (!esAndroid()) return { disponible: false, activo: false, voz: false };
  return leerJSON(nativa().estado(), { disponible: true, activo: false, voz: false });
}

/** Abre la pantalla de Android donde se da permiso para leer los avisos. */
export function activarVerificador() {
  if (esAndroid()) nativa().abrirPermiso();
}

export function vozActiva(activa) {
  if (esAndroid()) nativa().vozActiva(Boolean(activa));
}

// ---------- Oír lo que se dice ----------

const Oido = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;

export const puedeEscuchar = () => (esAndroid() ? Boolean(estadoVerificador().oye) : Boolean(Oido()));

/** Lo que se dijo, en varias versiones (la primera es la más probable). [] si se arrepintió; null si falló. */
export function escuchar(nombres) {
  return new Promise((resolve) => {
    if (esAndroid()) {
      window.TiendaVoz = { oido: (versiones) => resolve(Array.isArray(versiones) ? versiones : null) };
      nativa().escuchar(JSON.stringify(nombres));
      return;
    }
    const oido = new (Oido())();
    Object.assign(oido, { lang: 'es-PE', maxAlternatives: 5, interimResults: false });
    oido.onresult = (ev) => resolve([...ev.results[0]].map((v) => v.transcript));
    oido.onerror = (ev) => resolve(ev.error === 'no-speech' || ev.error === 'aborted' ? [] : null);
    oido.onend = () => resolve([]);
    oido.start();
  });
}

/** Yapes que Android guardó y la app todavía no recibió. */
export function traerYapesPendientes() {
  if (!esAndroid()) return [];
  const lista = leerJSON(nativa().yapesPendientes(), []);
  return Array.isArray(lista) ? lista : [];
}

export function confirmarYapes(ids) {
  if (esAndroid() && ids.length) nativa().confirmarYapes(JSON.stringify(ids));
}

/** Android llama a window.TiendaYape.revisar() cada vez que guarda un Yape nuevo. */
export function alRecibirYape(revisar) {
  window.TiendaYape = { revisar: () => revisar() };
}

// ---------- Copia que se guarda sola ----------

/** Android la guarda en el celular, en Descargas y, de noche, en la cuenta de Google. */
export function guardarRespaldo(texto) {
  if (esAndroid()) nativa().guardarRespaldo(texto);
}

/** La copia que quedó de antes (celular nuevo o app reinstalada), o ''. */
export const respaldoGuardado = () => (esAndroid() ? String(nativa().respaldoGuardado() ?? '') : '');

/** { celular, google }: cuándo se guardó por última vez en cada lado (0 = todavía no). */
export function estadoRespaldo() {
  if (!esAndroid()) return { celular: 0, google: 0 };
  return leerJSON(nativa().estadoRespaldo(), { celular: 0, google: 0 });
}

/** Manda la copia por WhatsApp, Drive o lo que elija; en el navegador, la descarga. */
export function enviarCopia(nombre, contenido) {
  if (esAndroid()) {
    nativa().enviarCopia(nombre, contenido);
    return;
  }
  const url = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

let candado = null;
export function pantallaEncendida(encendida) {
  if (esAndroid()) {
    nativa().pantallaEncendida(Boolean(encendida));
    return;
  }
  if (encendida && navigator.wakeLock) {
    navigator.wakeLock
      .request('screen')
      .then((c) => {
        candado = c;
      })
      .catch(() => {});
  } else if (!encendida && candado) {
    candado.release().catch(() => {});
    candado = null;
  }
}

/** Últimos avisos de Yape tal como llegaron (para revisar si la app los lee bien). */
export function diagnostico() {
  if (!esAndroid()) return [];
  const lista = leerJSON(nativa().diagnostico(), []);
  return Array.isArray(lista) ? lista : [];
}
