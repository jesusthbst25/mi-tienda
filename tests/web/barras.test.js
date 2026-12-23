import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digitoValido, codigoLimpio, leerLinea, leerImagen, crearVigia, productoDeCodigo } from '../../web/js/logica/barras.js';

// ---------- Un código dibujado como lo vería la cámara ----------
const ANCHOS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'];
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const alReves = (t) => [...t].reverse().join('');

/** Los anchos de cada barra y espacio, empezando por barra. */
function anchosDe(codigo) {
  const d = [...codigo].map(Number);
  const [izq, der, paridad] =
    codigo.length === 13 ? [d.slice(1, 7), d.slice(7), PARIDAD[d[0]]] : [d.slice(0, 4), d.slice(4), 'LLLL'];
  const mitad = izq.map((n, i) => (paridad[i] === 'L' ? ANCHOS[n] : alReves(ANCHOS[n]))).join('');
  return [...`111${mitad}11111${der.map((n) => ANCHOS[n]).join('')}111`].map(Number);
}

/** Una línea de luz: claro = 210, oscuro = 45. "tinta" engorda las barras, como en una impresión mala. */
function linea(codigo, { modulo = 3.3, margen = 60, borroso = 0, ruido = 0, tinta = 0, sombra = 0 } = {}) {
  const fino = 20;
  const anchos = anchosDe(codigo);
  const total = anchos.reduce((a, b) => a + b, 0) * modulo + margen * 2;
  const alta = new Float32Array(Math.ceil(total * fino)).fill(210);
  let x = margen;
  anchos.forEach((a, i) => {
    if (i % 2 === 0) alta.fill(45, Math.round((x - tinta) * fino), Math.round((x + a * modulo + tinta) * fino));
    x += a * modulo;
  });
  let azar = 7;
  const siguiente = () => ((azar = (azar * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  const radio = (0.5 + borroso) * fino;
  return Float32Array.from({ length: Math.floor(total) }, (_, j) => {
    let suma = 0;
    let n = 0;
    for (let k = Math.max(0, Math.round((j + 0.5) * fino - radio)); k < Math.min(alta.length, (j + 0.5) * fino + radio); k += 1) {
      suma += alta[k];
      n += 1;
    }
    return (suma / n) * (1 - (sombra * j) / total) + siguiente() * ruido;
  });
}

const EAN13 = '7751271021975';
const EAN8 = '96385074';

test('digitoValido revisa el último número del código', () => {
  assert.equal(digitoValido('4006381333931'), true);
  assert.equal(digitoValido('4006381333932'), false);
  assert.equal(digitoValido(EAN8), true);
  assert.equal(digitoValido('hola'), false);
});

test('codigoLimpio deja igual el mismo código leído de dos formas (UPC de 12 y EAN de 13)', () => {
  assert.equal(codigoLimpio('036000291452'), '0036000291452');
  assert.equal(codigoLimpio('0036000291452'), '0036000291452');
  assert.equal(codigoLimpio('123'), null);
});

const valido = (() => {
  const base = EAN13.slice(0, 12);
  return [...'0123456789'].map((n) => base + n).find(digitoValido);
})();

test('leerLinea lee un código de 13 y uno de 8', () => {
  assert.equal(leerLinea(linea(valido)), valido);
  assert.equal(leerLinea(linea(EAN8)), EAN8);
});

test('leerLinea lee los diez comienzos posibles', () => {
  for (let n = 0; n < 10; n += 1) {
    const base = `${n}50612345678`;
    const codigo = [...'0123456789'].map((d) => base + d).find(digitoValido);
    assert.equal(leerLinea(linea(codigo)), codigo);
  }
});

test('leerLinea lo lee de cabeza', () => {
  assert.equal(leerLinea(linea(valido).reverse()), valido);
});

test('leerLinea aguanta lo borroso, el grano, la sombra y la tinta corrida', () => {
  assert.equal(leerLinea(linea(valido, { borroso: 0.9 })), valido);
  assert.equal(leerLinea(linea(valido, { ruido: 12 })), valido);
  assert.equal(leerLinea(linea(valido, { sombra: 0.6 })), valido);
  assert.equal(leerLinea(linea(valido, { tinta: 0.7 })), valido);
  assert.equal(leerLinea(linea(valido, { modulo: 2.1 })), valido);
});

test('leerLinea lee códigos chiquitos y borrosos, cuando las barras ya casi no se separan', () => {
  assert.equal(leerLinea(linea(valido, { modulo: 1.5, borroso: 0.5, ruido: 4 })), valido);
  assert.equal(leerLinea(linea(valido, { modulo: 3, borroso: 1.3, ruido: 4 })), valido);
  assert.equal(leerLinea(linea(valido, { modulo: 1.5, borroso: 0.5, ruido: 4 }).reverse()), valido);
  assert.equal(leerLinea(linea(EAN8, { modulo: 1.6, borroso: 0.5, ruido: 3 })), EAN8);
});

test('leerLinea no inventa: sin código, con un número cambiado o cortado, da null', () => {
  assert.equal(leerLinea(new Float32Array(600).fill(180)), null);
  const malo = valido.slice(0, 12) + ((Number(valido[12]) + 3) % 10);
  assert.equal(leerLinea(linea(malo)), null);
  assert.equal(leerLinea(linea(valido).slice(0, 220)), null);
  let azar = 3;
  for (let i = 0; i < 300; i += 1) {
    const basura = Float32Array.from({ length: 700 }, () => ((azar = (azar * 16807) % 2147483647) % 6 < 3 ? 40 : 210));
    assert.equal(leerLinea(basura), null);
  }
});

function imagen(fila, alto, girada = false) {
  const n = fila.length;
  const [w, h] = girada ? [alto, n] : [n, alto];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const enBarras = girada ? x > alto * 0.2 && x < alto * 0.8 : y > alto * 0.2 && y < alto * 0.8;
      const v = enBarras ? fila[girada ? y : x] : 200;
      data.set([v, v, v, 255], (y * w + x) * 4);
    }
  }
  return { width: w, height: h, data };
}

test('leerImagen lo encuentra derecho o de costado', () => {
  assert.equal(leerImagen(imagen(linea(valido), 300)), valido);
  assert.equal(leerImagen(imagen(linea(valido), 300, true)), valido);
  assert.equal(leerImagen(imagen(new Float32Array(400).fill(150), 300)), null);
});

test('el vigía acepta un código cuando lo ve dos veces seguidas', () => {
  const ver = crearVigia();
  assert.equal(ver('A', 0), null);
  assert.equal(ver('A', 150), 'A');
});

test('el vigía no repite el mismo producto mientras sigue delante, aunque parpadee', () => {
  const ver = crearVigia();
  ver('A', 0);
  ver('A', 150);
  assert.equal(ver('A', 300), null);
  assert.equal(ver(null, 450), null);
  assert.equal(ver('A', 1600), null);
  assert.equal(ver('A', 1750), null);
});

test('el vigía acepta otro igual si el primero ya se retiró hace rato', () => {
  const ver = crearVigia();
  ver('A', 0);
  ver('A', 150);
  assert.equal(ver(null, 300), null);
  assert.equal(ver('A', 2600), null);
  assert.equal(ver('A', 2750), 'A');
});

test('el vigía no se confunde con una lectura mala entre dos buenas', () => {
  const ver = crearVigia();
  assert.equal(ver('A', 0), null);
  assert.equal(ver('B', 150), null);
  assert.equal(ver('A', 300), null);
  assert.equal(ver('A', 450), 'A');
});

test('productoDeCodigo encuentra el producto por cualquiera de sus códigos', () => {
  const productos = [{ id: '1', codigos: ['111', '222'] }, { id: '2' }];
  assert.equal(productoDeCodigo(productos, '222').id, '1');
  assert.equal(productoDeCodigo(productos, '333'), undefined);
});

test('el vigía no vuelve a contar el que se acaba de enseñar', () => {
  const ver = crearVigia();
  ver.yaVisto('A', 0);
  ver('A', 500);
  assert.equal(ver('A', 650), null);
});
