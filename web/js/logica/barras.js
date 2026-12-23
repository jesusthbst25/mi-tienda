// Lee códigos de barras de productos (EAN-13, UPC-A y EAN-8) en la imagen de la cámara, sin internet ni librerías.
// Un código es una fila de barras y espacios de 1 a 4 módulos; cada número son 4 de ellos que suman 7.

// Anchos (espacio, barra, espacio, barra) de cada número en la mitad izquierda; a la derecha son los mismos.
const ANCHOS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((t) => [...t].map(Number));
const NORMALES = ANCHOS.map((anchos, numero) => ({ numero, letra: 'L', anchos }));
const TODOS = [...NORMALES, ...ANCHOS.map((anchos, numero) => ({ numero, letra: 'G', anchos: [...anchos].reverse() }))];
// El primer número del EAN-13 no se dibuja: lo dice cuáles de la izquierda van al revés.
const PRIMERO = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const FORMATOS = [
  { largo: 13, porLado: 6, modulos: 95 },
  { largo: 8, porLado: 4, modulos: 67 },
];

const CONTRASTE = 22; // menos que esto entre claro y oscuro no es un código
const ERROR_NUMERO = 0.62; // cuánto puede alejarse un número de su dibujo
const VENTAJA = 0.2; // y cuánto mejor debe ser que el siguiente parecido

/** ¿Cuadra el último número con los demás? */
export function digitoValido(codigo) {
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(codigo)) return false;
  const suma = [...codigo].reverse().reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return suma % 10 === 0;
}

/** El código como se guarda: los de 12 números (UPC) son los de 13 que empiezan con 0. */
export function codigoLimpio(codigo) {
  const texto = String(codigo ?? '').trim();
  if (!digitoValido(texto)) return null;
  return texto.length === 12 ? `0${texto}` : texto;
}

/** Dónde cambia de claro a oscuro (con decimales) → anchos de cada tramo. El umbral sigue a las sombras. */
function tramos(linea) {
  const n = linea.length;
  const paso = Math.max(8, Math.round(n / 80));
  const bloques = Math.ceil(n / paso);
  const minimos = new Float32Array(bloques);
  const maximos = new Float32Array(bloques);
  for (let b = 0; b < bloques; b += 1) {
    let menor = Infinity;
    let mayor = -Infinity;
    for (let i = b * paso; i < Math.min(n, (b + 1) * paso); i += 1) {
      if (linea[i] < menor) menor = linea[i];
      if (linea[i] > mayor) mayor = linea[i];
    }
    minimos[b] = menor;
    maximos[b] = mayor;
  }
  const umbral = Float32Array.from({ length: bloques }, (_, b) => {
    let menor = Infinity;
    let mayor = -Infinity;
    for (let k = Math.max(0, b - 2); k <= Math.min(bloques - 1, b + 2); k += 1) {
      menor = Math.min(menor, minimos[k]);
      mayor = Math.max(mayor, maximos[k]);
    }
    return mayor - menor < CONTRASTE ? -1 : (menor + mayor) / 2; // sin contraste: todo claro
  });
  const anchos = [];
  let oscuro = false;
  let desde = 0;
  let previo = 1;
  for (let i = 0; i < n; i += 1) {
    const corte = umbral[Math.floor(i / paso)];
    const d = linea[i] - corte;
    if (d < 0 !== oscuro) {
      const lugar = i === 0 ? 0 : i - 1 + Math.abs(previo) / (Math.abs(previo) + Math.abs(d) || 1);
      anchos.push(lugar - desde);
      desde = lugar;
      oscuro = !oscuro;
    }
    previo = d;
  }
  anchos.push(n - desde);
  return anchos; // los impares (1, 3, 5…) son barras
}

function numeroDe(r, i, posibles) {
  const suma = r[i] + r[i + 1] + r[i + 2] + r[i + 3];
  let mejor = null;
  let error = Infinity;
  let segundo = Infinity;
  for (const p of posibles) {
    let e = 0;
    for (let k = 0; k < 4; k += 1) e += (r[i + k] * 7 / suma - p.anchos[k]) ** 2;
    if (e < error) {
      segundo = error;
      error = e;
      mejor = p;
    } else if (e < segundo) segundo = e;
  }
  return error <= ERROR_NUMERO && segundo - error >= VENTAJA ? mejor : null;
}

/** Intenta leer un código que empieza en la barra "i". */
function leerDesde(anchos, i, { largo, porLado, modulos }) {
  const cuantos = porLado * 8 + 11;
  if (i + cuantos > anchos.length) return null;
  let total = 0;
  for (let k = 0; k < cuantos; k += 1) total += anchos[i + k];
  const modulo = total / modulos;
  if (modulo < 0.9) return null;
  // Antes y después de un código hay papel en blanco.
  if (anchos[i - 1] < modulo * 3 || (anchos[i + cuantos] ?? 0) < modulo * 3) return null;
  const medio = 3 + porLado * 4;
  const guias = [0, 1, 2, medio, medio + 1, medio + 2, medio + 3, medio + 4, cuantos - 3, cuantos - 2, cuantos - 1];
  let barras = 0;
  let espacios = 0;
  for (const g of guias) {
    const ancho = anchos[i + g] / modulo;
    if (ancho < 0.3 || ancho > 1.9) return null;
    if (g % 2 === 0) barras += ancho;
    else espacios += ancho;
  }
  // Las guías miden 1 módulo: si las barras salen más gordas, la tinta se corrió, y se corrige.
  const tinta = ((barras / 6 - espacios / 5) / 2) * modulo;
  const r = Array.from({ length: cuantos }, (_, k) => Math.max(0.1, anchos[i + k] + (k % 2 === 0 ? -tinta : tinta)));

  let codigo = '';
  let letras = '';
  for (let k = 0; k < porLado; k += 1) {
    const leido = numeroDe(r, 3 + k * 4, largo === 13 ? TODOS : NORMALES);
    if (!leido) return null;
    codigo += leido.numero;
    letras += leido.letra;
  }
  for (let k = 0; k < porLado; k += 1) {
    const leido = numeroDe(r, medio + 5 + k * 4, NORMALES);
    if (!leido) return null;
    codigo += leido.numero;
  }
  if (largo === 13) {
    const primero = PRIMERO.indexOf(letras);
    if (primero < 0) return null;
    codigo = `${primero}${codigo}`;
  }
  return digitoValido(codigo) ? codigo : null;
}

function buscar(anchos) {
  for (const formato of FORMATOS) {
    for (let i = 1; i < anchos.length; i += 2) {
      const codigo = leerDesde(anchos, i, formato);
      if (codigo) return codigo;
    }
  }
  return null;
}

// ---------- Segundo intento: chiquito o borroso ----------
// Las barras finas se juntan y ya no se pueden medir una por una. Se compara la forma completa
// de cada número con la que tendría cada dibujo visto así de borroso.

const PUNTOS = 4; // por módulo
const BORROSOS = [0.45, 0.8]; // cuánto se corre la luz, en módulos
const CORRERSE = [0, -0.2, 0.2, -0.4, 0.4];
const PARECIDO = { 13: 0.8, 8: 0.88 }; // los de 8 números tienen menos con qué revisarse: se les pide más
const PARECIDO_GUIAS = 0.72;

/** Área de la campana hasta x (aproximada): así se ve un borde borroso. */
const campana = (x) => 1 / (1 + Math.exp(-1.702 * x));

/** modulos: '0001101' (1 = barra). A los lados va lo que siempre hay ahí. Devuelve la forma centrada y con largo 1. */
function forma(modulos, izquierda, derecha, borroso) {
  const barras = [];
  const todo = `${izquierda}${modulos}${derecha}`;
  for (let k = 0; k < todo.length; k += 1) if (todo[k] === '1') barras.push(k - izquierda.length);
  const f = Float32Array.from({ length: modulos.length * PUNTOS }, (_, k) => {
    const x = (k + 0.5) / PUNTOS;
    return -barras.reduce((s, b) => s + campana((x - b) / borroso) - campana((x - b - 1) / borroso), 0);
  });
  return centrar(f) ? f : null;
}

/** Quita el promedio y deja el largo en 1; false si es liso. */
function centrar(f) {
  let media = 0;
  for (const v of f) media += v;
  media /= f.length;
  let largo = 0;
  for (let k = 0; k < f.length; k += 1) {
    f[k] -= media;
    largo += f[k] * f[k];
  }
  largo = Math.sqrt(largo);
  if (largo < 1e-3) return false;
  for (let k = 0; k < f.length; k += 1) f[k] /= largo;
  return true;
}

const enModulos = (anchos, primero) => anchos.map((a, k) => String((k + primero) % 2).repeat(a)).join('');
const FORMAS = BORROSOS.map((borroso) => ({
  izquierda: TODOS.map((p) => ({ ...p, f: forma(enModulos(p.anchos, 0), '1', '0', borroso) })),
  derecha: NORMALES.map((p) => ({ ...p, f: forma(enModulos(p.anchos, 1), '0', '1', borroso) })),
  punta: forma('00101', '0', '', borroso),
  medio: forma('01010', '', '', borroso),
  fin: forma('10100', '', '0', borroso),
}));

/** Cuánto se parece la línea, desde "x" y con ese módulo, a cada forma (1 = igual). */
function comparar(linea, x, modulo, largo, formas) {
  const trozo = new Float32Array(largo);
  for (let k = 0; k < largo; k += 1) {
    const p = x + ((k + 0.5) / PUNTOS) * modulo - 0.5;
    const i = Math.floor(p);
    if (i < 0 || i + 1 >= linea.length) return null;
    trozo[k] = linea[i] + (linea[i + 1] - linea[i]) * (p - i);
  }
  if (!centrar(trozo)) return null;
  return formas.map((f) => {
    let s = 0;
    for (let k = 0; k < largo; k += 1) s += f[k] * trozo[k];
    return s;
  });
}

function leerForma(linea, desde, hasta, { largo, porLado, modulos }) {
  const medio = 3 + porLado * 7;
  // Primero, dónde empieza y termina exactamente: donde mejor calzan las tres guías.
  let mejor = null;
  for (let b = 0; b < FORMAS.length; b += 1) {
    for (let i = -2; i <= 2; i += 1) {
      for (let j = -2; j <= 2; j += 1) {
        const base = (hasta - desde) / modulos;
        const x0 = desde + i * 0.25 * base;
        const modulo = (hasta + j * 0.25 * base - x0) / modulos;
        const guia = (f, donde) => comparar(linea, x0 + donde * modulo, modulo, f.length, [f])?.[0] ?? -1;
        const s = (guia(FORMAS[b].punta, -2) + guia(FORMAS[b].medio, medio) + guia(FORMAS[b].fin, modulos - 3)) / 3;
        if (!mejor || s > mejor.s) mejor = { s, b, x0, modulo };
      }
    }
  }
  if (mejor.s < PARECIDO_GUIAS) return null;
  const { x0, modulo, b } = mejor;
  let codigo = '';
  let letras = '';
  for (const lado of ['izquierda', 'derecha']) {
    const posibles = lado === 'izquierda' && largo === 8 ? FORMAS[b].izquierda.slice(0, 10) : FORMAS[b][lado];
    let corrido = 0;
    for (let k = 0; k < porLado; k += 1) {
      const inicio = (lado === 'izquierda' ? 3 : medio + 5) + k * 7;
      let elegido = null;
      for (const c of CORRERSE) {
        const s = comparar(linea, x0 + (inicio + corrido + c) * modulo, modulo, 7 * PUNTOS, posibles.map((p) => p.f));
        s?.forEach((v, n) => {
          const valor = v - Math.abs(c) * 0.08;
          if (!elegido || valor > elegido.valor) elegido = { valor, c, p: posibles[n] };
        });
      }
      if (!elegido || elegido.valor < PARECIDO[largo]) return null;
      corrido += elegido.c * 0.5;
      codigo += elegido.p.numero;
      if (lado === 'izquierda') letras += elegido.p.letra;
    }
  }
  if (largo === 13) {
    const primero = PRIMERO.indexOf(letras);
    if (primero < 0) return null;
    codigo = `${primero}${codigo}`;
  }
  return digitoValido(codigo) ? codigo : null;
}

/** Los pedazos de la línea que pueden ser un código: muchas barras seguidas con papel en blanco a los dos lados. */
function buscarForma(linea, anchos) {
  const inicio = [0];
  for (const a of anchos) inicio.push(inicio.at(-1) + a);
  for (const formato of FORMATOS) {
    const maximo = formato.porLado * 8 + 11;
    for (let i = 1; i < anchos.length; i += 2) {
      for (let j = i + Math.floor(maximo * 0.45); j < Math.min(anchos.length - 1, i + maximo); j += 1) {
        if ((j - i) % 2) continue;
        const modulo = (inicio[j + 1] - inicio[i]) / formato.modulos;
        if (modulo < 1.2 || anchos[i - 1] < modulo * 3.5 || anchos[j + 1] < modulo * 3.5) continue;
        const codigo = leerForma(linea, inicio[i], inicio[j + 1], formato);
        if (codigo) return codigo;
      }
    }
  }
  return null;
}

/** El código que cruza esa línea de luz (0 = negro, 255 = blanco), en cualquier sentido, o null. */
export function leerLinea(linea, { aFondo = true } = {}) {
  const anchos = tramos(linea);
  if (anchos.length < 20) return null;
  const alReves = [...anchos].reverse();
  if (alReves.length % 2 === 0) alReves.unshift(0); // que las barras sigan en los impares
  const facil = buscar(anchos) ?? buscar(alReves);
  if (facil || !aFondo) return facil;
  return buscarForma(linea, anchos) ?? buscarForma(Float32Array.from(linea).reverse(), alReves);
}

const LINEAS = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]; // del centro hacia afuera
const CERCA = 2; // las del centro se miran a fondo

/** Pasa varias líneas por la imagen (a lo ancho y a lo alto). Vale el código que sale igual en dos de ellas. */
export function leerImagen({ width, height, data }) {
  const vistos = new Map();
  const grosor = 2; // cada línea junta 5 filas: el grano de la cámara se borra
  for (const acostada of [true, false]) {
    const [n, fondo] = acostada ? [width, height] : [height, width];
    const linea = new Float32Array(n);
    for (const k of LINEAS) {
      const centro = Math.round(fondo * (0.5 + k * 0.06));
      if (centro < grosor || centro + grosor >= fondo) continue;
      for (let i = 0; i < n; i += 1) {
        let suma = 0;
        for (let g = -grosor; g <= grosor; g += 1) {
          const p = (acostada ? (centro + g) * width + i : i * width + centro + g) * 4;
          suma += data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11;
        }
        linea[i] = suma / (grosor * 2 + 1);
      }
      const codigo = leerLinea(linea, { aFondo: Math.abs(k) <= CERCA });
      if (!codigo) continue;
      const veces = (vistos.get(codigo) ?? 0) + 1;
      if (veces >= 2) return codigoLimpio(codigo);
      vistos.set(codigo, veces);
    }
  }
  return null;
}

const RETIRADO = 2000; // sin verlo este tiempo, ya es otro igual

/** Decide cuándo una lectura cuenta: dos seguidas iguales, y no otra vez el mismo mientras sigue delante. */
export function crearVigia() {
  let anterior = null;
  let ultimo = null;
  let vistoEn = 0;
  const ver = (codigo, ahora) => {
    const seguido = codigo && codigo === anterior;
    anterior = codigo;
    if (!codigo) return null;
    if (codigo === ultimo && ahora - vistoEn < RETIRADO) {
      vistoEn = ahora;
      return null;
    }
    if (!seguido) return null;
    ultimo = codigo;
    vistoEn = ahora;
    return codigo;
  };
  /** Este ya se contó (se vuelve de preguntar qué producto era). */
  ver.yaVisto = (codigo, ahora) => {
    ultimo = codigo;
    vistoEn = ahora;
  };
  return ver;
}

/** Un producto puede tener varios códigos (por ejemplo, cada sabor). */
export const productoDeCodigo = (productos, codigo) => productos.find((p) => p.codigos?.includes(codigo));
