// Entiende lo que se dice al vender: «dos panes, medio kilo de arroz y un sol de ajo».
import { normalizarTexto } from './precios.js';
import { dibujoDe } from './dibujo.js';
import { suCatalogo } from '../datos/catalogo.js';

const NUMEROS = Object.fromEntries(
  ('un:1 una:1 uno:1 dos:2 tres:3 cuatro:4 cinco:5 seis:6 siete:7 ocho:8 nueve:9 diez:10 once:11 doce:12 trece:13 catorce:14 quince:15 '
    + 'dieciseis:16 diecisiete:17 dieciocho:18 diecinueve:19 veinte:20 veintiun:21 veintiuno:21 veintiuna:21 veintidos:22 veintitres:23 '
    + 'veinticuatro:24 veinticinco:25 veintiseis:26 veintisiete:27 veintiocho:28 veintinueve:29')
    .split(' ')
    .map((par) => par.split(':'))
    .map(([palabra, n]) => [palabra, Number(n)]),
);
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CIENTOS = { cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };

const palabras = (texto) => new Set(texto.split(' '));
const UNEN = palabras('y e mas tambien ademas'); // aquí puede empezar otro producto
const SOBRAN = palabras(
  'de del la las el los lo al a en con por para porfa porfavor favor dame deme dale me da das quiero quisiera llevo lleva ponme pon agrega '
    + 'nomas casera casero vecina vecino senora senor amigo amiga gracias ya ahi aqui que se este esta ese esa otro otra',
);
const ENVASES = palabras('paquete bolsa bolsita lata latita botella caja cajita sobre sobrecito tarro tubo unidad pieza vaso frasco');
const KILO = palabras('kilo kilos kg kgs kilogramo kilogramos');
const GRAMO = palabras('gramo gramos gr grs g');
const CENTIMO = palabras('centimo centimos centavo centavos');

/** «panes» → «pan», «leches» → «leche», «sobres» → «sobre». */
function singular(p) {
  if (/[aeiou][lnrdjz]es$/.test(p)) return p.slice(0, -2);
  return p.length > 3 && p.endsWith('s') ? p.slice(0, -1) : p;
}

/** Cómo suena: «inka cola» e «Inca Kola» son lo mismo para el oído. */
const sonido = (p) =>
  singular(p)
    .replace(/ch|sh/g, 'X')
    .replace(/ph/g, 'f')
    .replace(/ll/g, 'y')
    .replace(/qu(?=[ei])/g, 'k')
    .replace(/gu(?=[ei])/g, 'G')
    .replace(/g(?=[ei])/g, 'j')
    .replace(/c(?=[ei])|z/g, 's')
    .replace(/[cq]/g, 'k')
    .replace(/v/g, 'b')
    .replace(/h/g, '')
    .replace(/y$/, 'i')
    .replace(/(.)\1+/g, '$1');

/** ¿Se diferencian en una sola letra (cambiada, de más o de menos)? */
function casiIguales(a, b) {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  let fin = 0;
  while (fin < Math.min(a.length, b.length) - i && a.at(-1 - fin) === b.at(-1 - fin)) fin += 1;
  return Math.max(a.length, b.length) - i - fin <= 1;
}

function enPalabras(texto) {
  return normalizarTexto(texto)
    .replace(/½/g, ' 1/2 ').replace(/¼/g, ' 1/4 ').replace(/¾/g, ' 3/4 ')
    .replace(/s\/\.?\s*(\d+(?:[.,]\d+)?)/g, '$1 soles')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[,;:\n]|\.(?!\d)/g, ' y ')
    .replace(/['’&]/g, '')
    .split(/[^a-z0-9./]+/)
    .filter(Boolean);
}

// ---------- Cuánto ----------

function numeroEn(t, i) {
  const p = t[i];
  if (p === undefined) return null;
  if (/^\d+(\.\d+)?$/.test(p)) return { valor: Number(p), hasta: i + 1 };
  const parte = p.match(/^(\d+)\/([1-9]\d*)$/);
  if (parte) return { valor: parte[1] / parte[2], hasta: i + 1 };
  let valor = 0;
  let hasta = i;
  if (Object.hasOwn(CIENTOS, t[hasta])) valor += CIENTOS[t[hasta++]];
  if (Object.hasOwn(DECENAS, t[hasta] ?? '')) {
    valor += DECENAS[t[hasta++]];
    if (t[hasta] === 'y' && NUMEROS[t[hasta + 1]] < 10) {
      valor += NUMEROS[t[hasta + 1]];
      hasta += 2;
    }
  } else if (Object.hasOwn(NUMEROS, t[hasta] ?? '')) valor += NUMEROS[t[hasta++]];
  return hasta > i ? { valor, hasta } : null;
}

/** «medio», «un cuarto», «tres cuartos» → parte de un kilo. */
function parteEn(t, i) {
  if (t[i] === 'medio' || t[i] === 'media') return { valor: 0.5, hasta: i + 1 };
  if (t[i] === 'cuarto') return { valor: 0.25, hasta: i + 1 };
  const n = numeroEn(t, i);
  return n && /^cuartos?$/.test(t[n.hasta] ?? '') ? { valor: n.valor / 4, hasta: n.hasta + 1 } : null;
}

/** { cantidad | gramos | monto, hasta } o null si ahí no se dice cuánto. */
function cuantoEn(t, i) {
  const parte = parteEn(t, i);
  if (parte) {
    if (t[parte.hasta] === 'docena') return { cantidad: 12 * parte.valor, hasta: parte.hasta + 1 };
    if (/^litros?$/.test(t[parte.hasta] ?? '')) return null; // «de medio litro» es parte del nombre
    const kilo = t[parte.hasta] === 'de' && KILO.has(t[parte.hasta + 1]) ? parte.hasta + 2 : parte.hasta + (KILO.has(t[parte.hasta]) ? 1 : 0);
    return { gramos: 1000 * parte.valor, hasta: kilo };
  }
  const n = numeroEn(t, i) ?? (KILO.has(t[i]) || t[i] === 'docena' ? { valor: 1, hasta: i } : null);
  if (!n) return null;
  const que = t[n.hasta] ?? '';
  let { hasta } = n;
  if (KILO.has(que)) {
    let gramos = n.valor * 1000;
    hasta += 1;
    const sigue = t[hasta] === 'y' ? hasta + 1 : hasta;
    const mas = parteEn(t, sigue);
    const gr = numeroEn(t, sigue);
    if (mas && sigue > hasta) {
      gramos += mas.valor * 1000;
      hasta = mas.hasta;
    } else if (gr && GRAMO.has(t[gr.hasta])) {
      gramos += gr.valor;
      hasta = gr.hasta + 1;
    }
    return { gramos: Math.round(gramos), hasta };
  }
  if (GRAMO.has(que)) return { gramos: Math.round(n.valor), hasta: hasta + 1 };
  if (que === 'sol' || que === 'soles') {
    let monto = Math.round(n.valor * 100);
    hasta += 1;
    const sigue = t[hasta] === 'y' || t[hasta] === 'con' ? hasta + 1 : hasta;
    const mas = numeroEn(t, sigue);
    if (t[sigue] === 'medio') {
      monto += 50;
      hasta = sigue + 1;
    } else if (mas && mas.valor >= 5 && mas.valor < 100 && (CENTIMO.has(t[mas.hasta]) || t[mas.hasta] === 'de' || mas.hasta === t.length)) {
      monto += mas.valor;
      hasta = mas.hasta + (CENTIMO.has(t[mas.hasta]) ? 1 : 0);
    }
    return { monto, hasta };
  }
  if (CENTIMO.has(que)) return { monto: Math.round(n.valor), hasta: hasta + 1 };
  if (que === 'docena' || que === 'docenas') return { cantidad: n.valor * 12, hasta: hasta + 1 };
  if (Number.isInteger(n.valor)) return n.valor > 0 ? { cantidad: n.valor, hasta } : null;
  return t[i].includes('/') ? { gramos: Math.round(n.valor * 1000), hasta } : { monto: Math.round(n.valor * 100), hasta };
}

// ---------- Qué ----------

/** Las palabras con que se puede pedir cada producto, y cuánto vale acertar cada una. */
function fichaDe(producto) {
  const lista = (texto) => normalizarTexto(texto).replace(/['’&]/g, '').split(/[^a-z0-9]+/).filter((p) => p && !SOBRAN.has(p) && p !== 'y');
  const nombre = lista(producto.nombre);
  const otras = [...lista(suCatalogo(producto)?.tambien ?? ''), ...lista(dibujoDe(producto.nombre) ?? '')];
  return {
    producto,
    primera: nombre[0],
    cuantas: nombre.length,
    nombre: nombre.map((p) => ({ exacta: singular(p), suena: sonido(p) })),
    otras: otras.map((p) => ({ exacta: singular(p), suena: sonido(p) })),
  };
}

function puntos(ficha, palabra) {
  const exacta = singular(palabra);
  const suena = sonido(palabra);
  if (ficha.nombre.some((p) => p.exacta === exacta)) return 6;
  if (ficha.nombre.some((p) => p.suena === suena)) return 5;
  if (ficha.nombre.some((p) => casiIguales(p.suena, suena))) return 3;
  if (ficha.otras.some((p) => p.suena === suena)) return 2;
  return ficha.otras.some((p) => casiIguales(p.suena, suena)) ? 1 : 0;
}

/** Los productos que calzan con las palabras que siguen, tomando todas las que se pueda. */
function productoEn(t, i, fichas) {
  let quedan = fichas.map((ficha) => ({ ficha, total: 0 }));
  const dichas = [];
  let hasta = i;
  for (let j = i; j < t.length; j += 1) {
    const palabra = t[j];
    if (SOBRAN.has(palabra) || UNEN.has(palabra)) {
      if (!dichas.length) break;
      continue;
    }
    const siguen = quedan
      .map(({ ficha, total }) => ({ ficha, suma: puntos(ficha, palabra), total }))
      .filter((q) => q.suma)
      .map(({ ficha, suma, total }) => ({ ficha, total: total + suma }));
    if (!siguen.length) {
      if (ENVASES.has(singular(palabra))) continue;
      break;
    }
    quedan = siguen;
    dichas.push(singular(palabra));
    hasta = j + 1;
  }
  if (!dichas.length) return null;
  const mejor = Math.max(...quedan.map((q) => q.total));
  quedan = quedan.filter((q) => q.total === mejor);
  const justos = quedan.filter((q) => q.ficha.cuantas === dichas.length); // «pan» es Pan, no Pan Bimbo
  if (justos.length === 1) quedan = justos;
  const productos = quedan
    .map((q) => q.ficha.producto)
    .sort((a, b) => (b.usos ?? 0) - (a.usos ?? 0) || a.nombre.localeCompare(b.nombre, 'es'));
  return { productos, dichas, hasta };
}

/**
 * Lo dicho, por renglones: { dicho, cantidad, gramos?, monto?, producto } si está claro;
 * con "opciones" si puede ser más de uno; sin producto si no se tiene.
 * dichos: { leche: idProducto }, lo que ya se eligió otras veces.
 */
export function entender(texto, productos, dichos = {}) {
  const t = enPalabras(texto);
  const fichas = productos.map(fichaDe);
  const lineas = [];
  const saltar = (i) => {
    while (i < t.length && (SOBRAN.has(t[i]) || UNEN.has(t[i]))) i += 1;
    return i;
  };
  let i = saltar(0);
  while (i < t.length) {
    // «Siete Semillas» no son siete de «Semillas».
    const conNumero = numeroEn(t, i) ? productoEn(t, i, fichas) : null;
    const esNombre = conNumero?.dichas.length > 1 && conNumero.productos.every((p) => normalizarTexto(p.nombre).startsWith(t[i]));
    let cuanto = esNombre || (conNumero && conNumero.hasta === t.length && /^\d+$/.test(t[i])) ? null : cuantoEn(t, i);
    if (cuanto) i = saltar(cuanto.hasta);
    while (ENVASES.has(singular(t[i] ?? '')) && !productoEn(t, i, fichas)) i = saltar(i + 1);
    if (i >= t.length) break;

    const hallado = productoEn(t, i, fichas);
    const dichas = hallado ? [...hallado.dichas] : [];
    if (hallado) i = hallado.hasta;
    // Palabras que nadie conoce: son parte de lo que se pidió («leche condensada»).
    let raras = 0;
    while (i < t.length && !UNEN.has(t[i])) {
      if (SOBRAN.has(t[i])) {
        i += 1;
        continue;
      }
      if (cuantoEn(t, i) || productoEn(t, i, fichas)) break;
      if (!ENVASES.has(singular(t[i]))) {
        dichas.push(singular(t[i]));
        raras += 1;
      }
      i += 1;
    }
    // «arroz medio kilo»: la cantidad después.
    if (!cuanto && hallado && !raras) {
      const despues = cuantoEn(t, i);
      if (despues && !despues.cantidad && t[despues.hasta] !== 'de') {
        cuanto = despues;
        i = despues.hasta;
      }
    }
    i = saltar(i);
    if (!dichas.length) continue;

    const dicho = dichas.join(' ');
    const { hasta: _hasta, ...medida } = cuanto ?? {};
    const linea = { dicho, cantidad: 1, ...medida };
    const aprendido = productos.find((p) => p.id === dichos[dicho]);
    const posibles = hallado?.productos ?? [];
    if (posibles.length === 1 && !raras) linea.producto = posibles[0];
    else if (aprendido) linea.producto = aprendido;
    else if (posibles.length) linea.opciones = posibles;
    lineas.push(linea);
  }
  return lineas;
}

/** El celular da varias versiones de lo que oyó: la que se entiende mejor. */
export function mejorDicho(versiones, productos, dichos = {}) {
  const nota = (texto) => entender(texto, productos, dichos).reduce((n, l) => n + (l.producto ? 2 : l.opciones ? 1 : -1), 0);
  let mejor = versiones[0] ?? '';
  let puntaje = nota(mejor);
  for (const version of versiones.slice(1)) {
    const n = nota(version);
    if (n > puntaje) [mejor, puntaje] = [version, n];
  }
  return mejor;
}
