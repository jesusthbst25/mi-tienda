// La cámara dentro de la app: un visor cuadrado y un solo botón. La foto se guarda chiquita (unos 15 KB).
import { recorteCuadrado } from '../logica/foto.js';
import { leerImagen, codigoLimpio } from '../logica/barras.js';
import { ICONOS } from './iconos.js';

const LADO = 320;
let flujo = null;
let visor = null;
let pidiendo = false;
let nitida = false;

export const hayCamara = () => Boolean(navigator.mediaDevices?.getUserMedia);

/**
 * Muestra lo que ve la cámara de atrás en ese <video>. Falla si no hay cámara o no dieron permiso.
 * nitida: con todo el detalle que dé, para leer códigos de barras chiquitos sin tener que pegarse.
 */
export async function encenderCamara(video, opciones = { nitida }) {
  visor = video;
  if (opciones.nitida !== nitida) soltar();
  nitida = opciones.nitida;
  if (!flujo && !pidiendo) {
    pidiendo = true;
    try {
      const nuevo = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'environment', width: { ideal: nitida ? 3840 : 1280 }, height: { ideal: nitida ? 2160 : 960 } },
      });
      // Si cerraron la hoja mientras Android preguntaba, la cámara no se queda prendida.
      if (visor) flujo = nuevo;
      else nuevo.getTracks().forEach((t) => t.stop());
    } finally {
      pidiendo = false;
    }
  }
  if (visor && flujo) visor.srcObject = flujo;
}

export function apagarCamara() {
  visor = null;
  soltar();
  nitida = false;
}

function soltar() {
  flujo?.getTracks().forEach((t) => t.stop());
  flujo = null;
}

// Al salir de la app la cámara se apaga; al volver sigue donde estaba.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') soltar();
  else if (visor?.isConnected && !flujo) encenderCamara(visor).catch(() => {});
});

function achicar(origen, ancho, alto) {
  const { x, y, lado } = recorteCuadrado(ancho, alto);
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO;
  lienzo.height = LADO;
  const c = lienzo.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(origen, x, y, lado, lado, 0, 0, LADO, LADO);
  const foto = lienzo.toDataURL('image/webp', 0.82);
  return foto.startsWith('data:image/webp') ? foto : lienzo.toDataURL('image/jpeg', 0.82); // iPhone
}

/** La foto de lo que se ve ahora, o null si la cámara todavía no enciende. */
export const tomarFoto = () => (visor?.videoWidth ? achicar(visor, visor.videoWidth, visor.videoHeight) : null);

/** Una foto elegida de la galería. */
export async function fotoDeArchivo(archivo) {
  const imagen = await createImageBitmap(archivo);
  try {
    return achicar(imagen, imagen.width, imagen.height);
  } finally {
    imagen.close();
  }
}

// ---------- Códigos de barras ----------
const ACERCADO = 1.6; // igual que en app.css (.visor-codigo video): se mira solo lo que se ve en el visor
const ANCHO_LECTURA = 1280;
let detector; // el de Android, si lo trae; si no, el propio
let turno = 0;
let lienzoLectura = null;

async function detectorDelCelular() {
  if (detector !== undefined) return detector;
  detector = null;
  try {
    const formatos = ['ean_13', 'ean_8', 'upc_a'];
    const hay = (await window.BarcodeDetector?.getSupportedFormats()) ?? [];
    if (formatos.every((f) => hay.includes(f))) detector = new window.BarcodeDetector({ formats: formatos });
  } catch {
    // Se queda con el lector propio.
  }
  return detector;
}

/** El código de barras que se ve ahora en el visor, o null. */
export async function buscarCodigo() {
  const video = visor;
  if (!video?.videoWidth) return null;
  const { videoWidth: w, videoHeight: h } = video;
  // El mismo pedazo que muestra el visor (4 a 3, al centro).
  const ancho = Math.min(w, (h * 4) / 3) / ACERCADO;
  const alto = (ancho * 3) / 4;
  lienzoLectura ??= document.createElement('canvas');
  lienzoLectura.width = Math.round(Math.min(ANCHO_LECTURA, ancho));
  lienzoLectura.height = Math.round((lienzoLectura.width * 3) / 4);
  const c = lienzoLectura.getContext('2d', { willReadFrequently: true });
  c.drawImage(video, (w - ancho) / 2, (h - alto) / 2, ancho, alto, 0, 0, lienzoLectura.width, lienzoLectura.height);
  const suyo = await detectorDelCelular();
  turno += 1;
  if (suyo && turno % 3) {
    try {
      for (const hallado of await suyo.detect(lienzoLectura)) {
        const codigo = codigoLimpio(hallado.rawValue);
        if (codigo) return codigo;
      }
      return null;
    } catch {
      detector = null;
    }
  }
  return leerImagen(c.getImageData(0, 0, lienzoLectura.width, lienzoLectura.height));
}

export const visorHTML = () => `<div class="visor"><video autoplay playsinline muted></video>
  <button type="button" class="obturador" data-accion="tomar-foto" aria-label="Tomar la foto">${ICONOS.camara}</button></div>`;

export const galeriaHTML = () => `<label class="boton-texto galeria">Elegir de la galería<input type="file" accept="image/*" data-cambio="galeria"></label>`;
