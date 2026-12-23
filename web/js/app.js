// Arranque de Mi Tienda: carga los datos, dibuja la pantalla de la ruta y recibe los Yapes de Android.
import { estado, cargar, alCambiar, recibirYape, acomodarDias, empezarDiaNuevo, vendedorActual, cambiarVendedor } from './datos/estado.js';
import * as nativo from './nativo.js';
import { alRedibujar, hojaAbierta, cerrarHoja, deshacerAviso, aviso, colocarAviso, ocultarAviso, ir } from './ui/componentes.js';
import { escapar } from './ui/escapar.js';
import { ICONOS } from './ui/iconos.js';
import { fotoCaida } from './ui/estante.js';
import { formatearSoles } from './logica/dinero.js';
import inicio from './pantallas/inicio.js';
import vender, { cuenta, revisarCuenta } from './pantallas/vender.js';
import caja from './pantallas/caja.js';
import fiados from './pantallas/fiados.js';
import cliente from './pantallas/cliente.js';
import precios from './pantallas/precios.js';
import elegir from './pantallas/elegir.js';
import compras from './pantallas/compras.js';
import ajustes from './pantallas/ajustes.js';
import { hayCambios, respaldar } from './pantallas/copia.js';
import { bandaYapeHTML, yapeEnBanda, accionesYape } from './pantallas/llegada-yape.js';

const RUTAS = [
  { patron: /^#\/vender$/, pantalla: vender, pestana: 'vender' },
  { patron: /^#\/caja$/, pantalla: caja, pestana: 'caja' },
  { patron: /^#\/fiados$/, pantalla: fiados, pestana: 'fiados' },
  { patron: /^#\/fiados\/([\w-]+)$/, pantalla: cliente, pestana: 'fiados', volver: '#/fiados' },
  { patron: /^#\/precios$/, pantalla: precios, pestana: 'precios' },
  { patron: /^#\/precios\/elegir$/, pantalla: elegir, pestana: 'precios', volver: '#/precios' },
  { patron: /^#\/vender\/elegir$/, pantalla: elegir, pestana: 'vender', volver: '#/vender' },
  { patron: /^#\/precios\/compras$/, pantalla: compras, pestana: 'precios', volver: '#/precios' },
  { patron: /^#\/ajustes$/, pantalla: ajustes, pestana: null, volver: '#/vender' },
];

const PESTANAS = [
  { id: 'vender', ruta: '#/vender', texto: 'Vender' },
  { id: 'caja', ruta: '#/caja', texto: 'Caja' },
  { id: 'fiados', ruta: '#/fiados', texto: 'Fiados' },
  { id: 'precios', ruta: '#/precios', texto: 'Precios' },
];

let actual = null;

function rutaActual() {
  if (!estado.ajustes.configurado) return { pantalla: inicio, pestana: null, params: [] };
  const hash = location.hash || '#/vender';
  for (const ruta of RUTAS) {
    const encontrada = hash.match(ruta.patron);
    if (encontrada) return { ...ruta, params: encontrada.slice(1) };
  }
  return { ...RUTAS[0], params: [] };
}

// ---------- Dibujar ----------

/** El letrero se achica con los nombres largos: el nombre siempre se lee completo. */
const tamanoLetrero = (texto) => (texto.length <= 15 ? '' : texto.length <= 24 ? ' mediano' : ' largo');

function pintarCabecera(ruta, configurado) {
  const el = document.getElementById('cabecera');
  el.hidden = !configurado;
  if (!configurado) return;
  const v = nativo.estadoVerificador();
  const { vendedores, tienda } = estado.ajustes;
  const texto = ruta.pantalla.titulo?.(...ruta.params) ?? (tienda || 'Mi Tienda');
  const quien = vendedorActual();
  el.innerHTML = `<div class="toldo">
      ${ruta.volver ? `<button type="button" class="boton-toldo" data-accion="ir" data-ruta="${ruta.volver}" aria-label="Volver">${ICONOS.atras}</button>` : ''}
      <p class="letrero${tamanoLetrero(texto)}">${escapar(texto)}</p>
      ${v.disponible && !v.activo && !ruta.volver ? `<button type="button" class="yape-apagado" data-accion="ir" data-ruta="#/ajustes">${ICONOS.yape}<span>Apagado</span></button>` : ''}
      ${vendedores.length > 1 && !ruta.volver ? `<button type="button" class="persona" data-accion="cambiar-vendedor" aria-label="Atiende ${escapar(quien)}. Tocar para cambiar">${escapar([...quien][0]?.toUpperCase() ?? '?')}</button>` : ''}
      ${ruta.volver ? '' : `<button type="button" class="boton-toldo" data-accion="ir" data-ruta="#/ajustes" aria-label="Ajustes">${ICONOS.ajustes}</button>`}
    </div><div class="flecos" aria-hidden="true"></div>`;
}

function pintarPestanas(activa, configurado) {
  const el = document.getElementById('pestanas');
  el.hidden = !configurado;
  if (!configurado) return;
  el.innerHTML = PESTANAS.map(
    (p) =>
      `<button type="button" class="pestana" data-accion="ir" data-ruta="${p.ruta}"${p.id === activa ? ' aria-current="page"' : ''}>${ICONOS[p.id]}<span>${p.texto}</span></button>`,
  ).join('');
}

let banda = { html: null, id: null };
function pintarBanda(configurado) {
  const el = document.getElementById('banda-yape');
  const html = configurado ? bandaYapeHTML() : '';
  if (html !== banda.html) el.innerHTML = html;
  // La animación de llegada, solo cuando aparece un Yape distinto (no a cada minuto).
  const evento = html ? yapeEnBanda() : null;
  const id = evento?.id ?? null;
  el.classList.toggle('dudoso', evento?.estado === 'dudoso');
  if (id && id !== banda.id) {
    el.classList.remove('llega');
    void el.offsetWidth;
    el.classList.add('llega');
  }
  banda = { html, id };
  el.hidden = !html;
  document.getElementById('app').classList.toggle('con-banda', Boolean(html));
  colocarAviso();
}

function pintarPantalla(ruta, nueva) {
  const raiz = document.getElementById('pantalla');
  const activo = document.activeElement;
  const idActivo = !nueva && activo && raiz.contains(activo) && activo.id ? activo.id : null;
  const seleccion = idActivo && typeof activo.selectionStart === 'number' ? [activo.selectionStart, activo.selectionEnd] : null;
  raiz.dataset.pantalla = ruta.pantalla.id;
  raiz.innerHTML = ruta.pantalla.render(...ruta.params);
  if (nueva) raiz.scrollTop = 0;
  const campo = idActivo ? document.getElementById(idActivo) : null;
  if (campo) {
    campo.focus({ preventScroll: true });
    if (seleccion) {
      try {
        campo.setSelectionRange(...seleccion);
      } catch {
        // Este campo no deja mover el cursor.
      }
    }
  }
}

function pintar() {
  if (!estado.listo) return;
  const ruta = rutaActual();
  const clave = `${ruta.pantalla.id}|${ruta.params.join('/')}`;
  const nueva = actual?.clave !== clave;
  // Al cambiar de pantalla, el aviso de la anterior ya no tapa el título de la nueva.
  if (nueva && actual) ocultarAviso();
  actual = { ...ruta, clave };
  const configurado = estado.ajustes.configurado;
  pintarCabecera(actual, configurado);
  pintarPestanas(ruta.pestana, configurado);
  pintarBanda(configurado);
  pintarPantalla(ruta, nueva);
  ruta.pantalla.alPintar?.();
}

// ---------- Acciones ----------

/** Un toque pasa a la siguiente persona. */
async function siguienteVendedor() {
  const { vendedores } = estado.ajustes;
  const nombre = vendedores[(vendedores.indexOf(vendedorActual()) + 1) % vendedores.length];
  await cambiarVendedor(nombre);
  aviso(`Ahora atiende ${nombre}`);
}

const GLOBALES = {
  ir: (el) => ir(el.dataset.ruta),
  'cambiar-vendedor': siguienteVendedor,
  ...accionesYape,
};

function mostrarError(error) {
  console.error(error);
  aviso(error?.paraUsuario ? error.message : 'No se pudo guardar. Intenta otra vez.');
}

// Mientras se guarda algo, otro toque no hace nada (evita ventas dobles).
let ocupado = false;
async function ejecutar(fn, ...args) {
  if (ocupado) return;
  let resultado;
  try {
    resultado = fn(...args);
  } catch (error) {
    mostrarError(error);
    return;
  }
  if (!(resultado instanceof Promise)) return;
  ocupado = true;
  try {
    await resultado;
  } catch (error) {
    mostrarError(error);
  } finally {
    ocupado = false;
  }
}

/** Para lo que se escribe: nunca se bloquea, y los errores se muestran. */
function correr(fn, ...args) {
  try {
    const resultado = fn(...args);
    if (resultado instanceof Promise) resultado.catch(mostrarError);
  } catch (error) {
    mostrarError(error);
  }
}

function manejador(tipo, nombre, el) {
  const hoja = hojaAbierta();
  if (hoja && el.closest('#capa-hoja')) {
    const fn = hoja[tipo]?.[nombre] ?? (tipo === 'acciones' ? GLOBALES[nombre] : null);
    return fn ? [fn, hoja] : null;
  }
  const fn = actual?.pantalla[tipo]?.[nombre] ?? (tipo === 'acciones' ? GLOBALES[nombre] : null);
  return fn ? [fn] : null;
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-accion]');
  if (!el || el.disabled) return;
  const nombre = el.dataset.accion;
  if (nombre === 'cerrar-hoja') {
    ejecutar(cerrarHoja);
    return;
  }
  if (nombre === 'deshacer-aviso') {
    ejecutar(deshacerAviso);
    return;
  }
  const encontrado = manejador('acciones', nombre, el);
  if (encontrado) ejecutar(encontrado[0], el, ev, encontrado[1]);
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('form[data-enviar]');
  if (!form) return;
  ev.preventDefault();
  const encontrado = manejador('acciones', form.dataset.enviar, form);
  if (encontrado) ejecutar(encontrado[0], form, ev, encontrado[1]);
});

function alEscribir(ev, atributo) {
  const el = ev.target.closest(`[${atributo}]`);
  if (!el) return;
  const encontrado = manejador('entradas', el.getAttribute(atributo), el);
  if (encontrado) correr(encontrado[0], el, ev, encontrado[1]);
}
document.addEventListener('input', (ev) => alEscribir(ev, 'data-entrada'));
document.addEventListener('change', (ev) => alEscribir(ev, 'data-cambio'));

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && hojaAbierta()) {
    ejecutar(cerrarHoja);
    return;
  }
  if (hojaAbierta() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.target.closest?.('input, textarea, select, button, a')) return;
  if (actual?.pantalla.teclaFisica?.(ev)) ev.preventDefault();
});

/** Botón Atrás de Android: cierra la hoja, vuelve a la lista o a Vender. false = salir de la app. */
function atras() {
  if (hojaAbierta()) {
    cerrarHoja();
    return true;
  }
  if (!estado.ajustes.configurado) return false;
  const ruta = rutaActual();
  if (ruta.volver) {
    ir(ruta.volver);
    return true;
  }
  if (ruta.pestana && ruta.pestana !== 'vender') {
    ir('#/vender');
    return true;
  }
  return false;
}

// ---------- Yapes que llegan de Android ----------

let sincronizando = false;
let otraVez = false;
async function sincronizarYapes() {
  if (!estado.listo) return;
  if (sincronizando) {
    otraVez = true;
    return;
  }
  sincronizando = true;
  try {
    do {
      otraVez = false;
      const vistos = [];
      for (const dato of nativo.traerYapesPendientes()) {
        if (!dato?.id) continue;
        const evento = await recibirYape(dato);
        vistos.push(String(dato.id));
        if (evento?.vinculo && !evento.vinculo.auto) aviso(`Llegó el Yape de ${formatearSoles(evento.monto)} que ya habías anotado`);
      }
      nativo.confirmarYapes(vistos);
    } while (otraVez);
  } catch (error) {
    console.error(error);
  } finally {
    sincronizando = false;
  }
}

/** Primero los Yapes que llegaron con la app cerrada (van en su día) y después, si ya es otro día, empieza el nuevo. */
async function ponerseAlDia() {
  await sincronizarYapes();
  await acomodarDias();
  await empezarDiaNuevo();
}

function registrarServiceWorker() {
  if (nativo.esAndroid() || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

async function iniciar() {
  alRedibujar(pintar);
  alCambiar(() => {
    hayCambios();
    pintar();
  });
  window.addEventListener('hashchange', pintar);
  document.addEventListener('error', (evento) => fotoCaida(evento.target), true);
  nativo.alRecibirYape(sincronizarYapes);
  window.TiendaAtras = atras;
  document.addEventListener('visibilitychange', () => {
    if (!estado.listo) return;
    if (document.visibilityState !== 'visible') {
      respaldar({ alSalir: true });
      return;
    }
    ponerseAlDia();
    pintar();
  });
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !estado.listo) return;
    pintarBanda(estado.ajustes.configurado);
    empezarDiaNuevo().catch(console.error);
    respaldar();
  }, 30_000);
  // Con una cuenta escrita, se mira seguido si ya llegó su Yape.
  let habiaCuenta = false;
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !estado.listo) return;
    const hay = cuenta().total > 0;
    if (hay) revisarCuenta().catch(mostrarError);
    if (hay || habiaCuenta) pintarBanda(estado.ajustes.configurado);
    habiaCuenta = hay;
  }, 500);

  try {
    await cargar();
  } catch (error) {
    console.error(error);
    document.getElementById('pantalla').innerHTML = `<div class="bloque">
      <p class="vacio-titulo">No se pudo abrir la app</p>
      <p>Ciérrala y vuelve a abrirla. Si sigue igual, revisa que el celular tenga espacio libre.</p></div>`;
    return;
  }
  navigator.storage?.persist?.().catch(() => {});
  nativo.vozActiva(estado.ajustes.voz);
  await ponerseAlDia();
  pintar();
  registrarServiceWorker();
}

iniciar();
