// Piezas de pantalla compartidas: hoja que sube desde abajo, aviso con "Deshacer", teclado y pedir un monto.
import { escapar } from './escapar.js';
import { cifraSoles } from '../logica/dinero.js';
import { manejarTecla, totalExpresion, textoTeclado } from '../logica/teclado.js';
import { ICONOS } from './iconos.js';

// ---------- Redibujar y navegar (app.js registra la función de dibujo) ----------
let funcionRedibujar = () => {};
export const alRedibujar = (fn) => { funcionRedibujar = fn; };
export const redibujar = () => funcionRedibujar();

/** Cambia de pantalla sin llenar el historial: el botón Atrás lo decide la app. */
export function ir(ruta) {
  if (location.hash === ruta) redibujar();
  else location.replace(ruta);
}

/** Cambia solo una parte de la pantalla (así no se pierde lo que se escribe en un buscador). */
export function refrescarPantalla(nombre, html) {
  const region = document.querySelector(`#pantalla [data-region="${nombre}"]`);
  if (region) region.innerHTML = html;
}

export function enfocar(selector) {
  requestAnimationFrame(() => document.querySelector(selector)?.focus());
}

export function vibrar(cuanto = 8) {
  try {
    navigator.vibrate?.(cuanto);
  } catch {
    // Sin vibración en este equipo.
  }
}

// ---------- Hoja inferior ----------
let hojaActual = null;
let resolverCierre = [];
const capa = () => document.getElementById('capa-hoja');
const caja = () => capa().querySelector('.hoja');

/**
 * opciones: { render(estado) → html, acciones, entradas, estado, deCuenta, alCerrar, alDibujar(estado) }
 * "deCuenta": es parte de cobrar la cuenta de Vender; si llega el Yape, se cierra sola.
 */
export function abrirHoja(opciones) {
  ocultarAviso(); // el «Deshacer» de antes ya no va con lo que se está haciendo
  if (hojaActual) cerrarSinHistorial({ reemplazo: true });
  hojaActual = { estado: {}, acciones: {}, entradas: {}, ...opciones };
  if (history.state?.hoja) history.replaceState({ hoja: true }, '');
  else history.pushState({ hoja: true }, '');
  capa().hidden = false;
  dibujarHoja();
  requestAnimationFrame(() => capa().classList.add('abierta'));
  return hojaActual;
}

export const hojaAbierta = () => hojaActual;

export function refrescarHoja() {
  if (hojaActual) dibujarHoja();
}

function dibujarHoja() {
  caja().innerHTML = `${hojaActual.render(hojaActual.estado)}
    <button type="button" class="hoja-cerrar" data-accion="cerrar-hoja" aria-label="Cerrar">${ICONOS.cerrar}</button>`;
  hojaActual.alDibujar?.(hojaActual.estado, caja());
}

/** Actualiza solo una parte de la hoja (para no perder el foco de un campo). */
export function refrescarRegion(nombre, html) {
  const region = caja()?.querySelector(`[data-region="${nombre}"]`);
  if (region) region.innerHTML = html;
}

/** Cierra la hoja; la promesa se cumple cuando ya se cerró. */
export function cerrarHoja() {
  if (!hojaActual) return Promise.resolve();
  const hoja = hojaActual;
  return new Promise((resolve) => {
    resolverCierre.push(resolve);
    if (history.state?.hoja) {
      history.back();
      // Por si el navegador no avisa del "atrás": se cierra igual.
      setTimeout(() => {
        if (hojaActual === hoja) cerrarSinHistorial();
      }, 800);
    } else {
      cerrarSinHistorial();
    }
  });
}

function cerrarSinHistorial({ reemplazo = false } = {}) {
  const hoja = hojaActual;
  hojaActual = null;
  if (!reemplazo) {
    capa().classList.remove('abierta');
    capa().hidden = true;
    caja().innerHTML = '';
  }
  hoja?.alCerrar?.();
  const pendientes = resolverCierre;
  resolverCierre = [];
  pendientes.forEach((r) => r());
}

window.addEventListener('popstate', () => {
  if (hojaActual && !history.state?.hoja) cerrarSinHistorial();
});

// ---------- Aviso con "Deshacer" ----------
let temporizador = null;
let accionDeshacer = null;

/**
 * El aviso va sobre el letrero de la tienda: ahí no tapa ni la cuenta, ni los botones, ni la franja de Yape.
 * Si la pantalla tiene flecha para volver, va debajo, para no tapar la flecha.
 */
export function colocarAviso() {
  const el = document.getElementById('aviso');
  const cabecera = document.getElementById('cabecera');
  const abajo = (parte) => (parte && !parte.hidden ? parte.getBoundingClientRect().bottom : 0);
  const conFlecha = Boolean(cabecera?.querySelector('[aria-label="Volver"]'));
  el.style.top = conFlecha ? `${Math.round(Math.max(abajo(cabecera) + 26, abajo(document.getElementById('banda-yape')) + 8))}px` : '';
}

export function aviso(texto, { deshacer } = {}) {
  const el = document.getElementById('aviso');
  accionDeshacer = deshacer || null;
  el.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? '<button type="button" data-accion="deshacer-aviso">Deshacer</button>' : ''}`;
  colocarAviso();
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add('visible'));
  clearTimeout(temporizador);
  temporizador = setTimeout(ocultarAviso, deshacer ? 8000 : 3500);
}

export function ocultarAviso() {
  const el = document.getElementById('aviso');
  el.classList.remove('visible');
  accionDeshacer = null;
  setTimeout(() => {
    if (!el.classList.contains('visible')) el.hidden = true;
  }, 250);
}

export async function deshacerAviso() {
  const fn = accionDeshacer;
  ocultarAviso();
  if (fn) {
    await fn();
    aviso('Listo, se deshizo');
  }
}

// ---------- Teclado ----------
const NOMBRE_TECLA = { '⌫': 'Borrar', C: 'Borrar todo', '+': 'Sumar otro monto', '.': 'Punto decimal' };

function tecla(t, clase = '') {
  const etiqueta = NOMBRE_TECLA[t] ? ` aria-label="${NOMBRE_TECLA[t]}"` : '';
  return `<button type="button" class="tecla ${clase}" data-accion="tecla" data-tecla="${t}"${etiqueta}>${t}</button>`;
}

/** Teclado grande. conMas: con "C" y "+" (pantalla Vender); sin: teclado simple de 3 columnas. */
export function tecladoHTML({ conMas = false } = {}) {
  if (conMas) {
    return `<div class="teclado teclado-completo">
      ${tecla('7')}${tecla('8')}${tecla('9')}${tecla('C', 'tecla-suave')}
      ${tecla('4')}${tecla('5')}${tecla('6')}${tecla('⌫', 'tecla-suave')}
      ${tecla('1')}${tecla('2')}${tecla('3')}${tecla('+', 'tecla-mas')}
      ${tecla('0', 'tecla-cero')}${tecla('.')}
    </div>`;
  }
  return `<div class="teclado teclado-simple">
    ${tecla('7')}${tecla('8')}${tecla('9')}
    ${tecla('4')}${tecla('5')}${tecla('6')}
    ${tecla('1')}${tecla('2')}${tecla('3')}
    ${tecla('.')}${tecla('0')}${tecla('⌫', 'tecla-suave')}
  </div>`;
}

/** "12.50" sin el "S/" para mostrarlo grande. */
export const cifra = cifraSoles;

export const montoGrande = (monto, clase = '') =>
  `<p class="monto ${clase}${monto > 0 ? '' : ' vacio'}"><span class="moneda">S/</span>${cifra(monto)}</p>`;

export const codigoHTML = (codigo) =>
  `<p class="codigo-yape" aria-label="Código ${escapar(codigo)}">${[...String(codigo)].map((d) => `<span>${escapar(d)}</span>`).join('')}</p>`;

/** Botón grande de color con ícono: así se ven todos los "toca y listo". */
export function botonGrande({ accion, texto, tono = 'tinta', icono = '', datos = '', activo = true }) {
  return `<button type="button" class="boton-color tono-${tono}" data-accion="${accion}" ${datos} ${activo ? '' : 'disabled'}>${icono}<span>${escapar(texto)}</span></button>`;
}

/**
 * Hoja para escribir un monto. Los botones de abajo son la respuesta: tocar uno guarda y listo.
 * { titulo, imagen (va al lado del título), pregunta, inicial (la primera tecla lo reemplaza), permiteCero,
 *   botones(monto) → [{ id, texto, tono, icono, activo }], extraHTML(monto), pieHTML (debajo de los botones),
 *   acciones (de extraHTML y pieHTML), alCerrar, alElegir(id, monto) }
 */
export function pedirMonto({ titulo, imagen = '', pregunta = '', inicial = 0, permiteCero = false, botones, extraHTML = () => '', pieHTML = '', acciones = {}, alCerrar, alElegir, deCuenta = false }) {
  return abrirHoja({
    deCuenta,
    alCerrar,
    estado: { expresion: inicial ? textoTeclado(inicial) : '', nuevo: Boolean(inicial), tocado: false },
    render(s) {
      const monto = totalExpresion(s.expresion);
      const lista = botones(monto);
      return `
        ${imagen ? `<div class="granel-cabeza">${imagen}<div>` : ''}
        <h2 class="hoja-titulo">${escapar(titulo)}</h2>
        ${pregunta ? `<p class="hoja-pregunta">${escapar(pregunta)}</p>` : ''}
        ${imagen ? '</div></div>' : ''}
        ${montoGrande(monto)}
        ${extraHTML(monto, s)}
        ${tecladoHTML()}
        <div class="botones-color cuantos-${lista.length}">${lista
          .map((b) =>
            botonGrande({
              ...b,
              accion: 'elegir-monto',
              datos: `data-id="${escapar(b.id)}"`,
              activo: (b.activo ?? true) && (monto > 0 || (permiteCero && s.tocado)),
            }),
          )
          .join('')}</div>${pieHTML}`;
    },
    acciones: {
      ...acciones,
      tecla(el, _ev, hoja) {
        const s = hoja.estado;
        const tecla = el.dataset.tecla;
        s.expresion = manejarTecla(s.nuevo ? '' : s.expresion, tecla);
        Object.assign(s, { nuevo: false, tocado: true });
        refrescarHoja();
      },
      async 'elegir-monto'(el, _ev, hoja) {
        await alElegir(el.dataset.id, totalExpresion(hoja.estado.expresion));
      },
    },
  });
}

/** Lo que ya quedó guardado, en grande: el vuelto que hay que dar o el Yape que llegó. */
export function mostrarListo({ titulo, monto = null, tono = 'efectivo', contenido = '', deshacer = null, seVaSolo = false }) {
  const hoja = abrirHoja({
    render: () => `
      <div class="listo tono-${tono}">
        <span class="listo-marca">${ICONOS.listo}</span>
        <h2 class="listo-titulo">${escapar(titulo)}</h2>
        ${monto == null ? '' : montoGrande(monto, 'monto-listo')}
        ${contenido}
      </div>
      ${botonGrande({ accion: 'cerrar-hoja', texto: 'Listo', tono })}
      ${deshacer ? '<button type="button" class="boton-texto" data-accion="deshacer-listo">Me equivoqué, deshacer</button>' : ''}`,
    acciones: {
      async 'deshacer-listo'() {
        await cerrarHoja();
        await deshacer();
        aviso('Listo, se deshizo');
      },
    },
  });
  // Si nadie toca nada, se va sola: lista para el siguiente cliente.
  if (seVaSolo) setTimeout(() => hojaActual === hoja && cerrarHoja(), 8000);
  return hoja;
}

/** Pregunta de sí o no dentro de una hoja. Solo para lo que no se puede deshacer. */
export function confirmar({ titulo, texto = '', si, peligro = false, alConfirmar }) {
  return abrirHoja({
    render: () => `
      <h2 class="hoja-titulo">${escapar(titulo)}</h2>
      ${texto ? `<p class="hoja-pregunta">${escapar(texto)}</p>` : ''}
      ${botonGrande({ accion: 'si', texto: si, tono: peligro ? 'alerta' : 'tinta' })}`,
    acciones: {
      async si() {
        await alConfirmar();
      },
    },
  });
}
