// La tienda inventada de la demostración tiene que cuadrar como una de verdad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { tiendaDeEjemplo as inventar } from '../../sitio/ejemplo/datos.js';
import { leerCopia } from '../../web/js/logica/respaldo.js';
import { resumenTurno, resultadoCuadre, turnoAbierto, esOtroDia } from '../../web/js/logica/caja.js';
import { clientesConDeuda, normalizarCelular } from '../../web/js/logica/fiados.js';
import { yapesSinConfirmar } from '../../web/js/logica/yape.js';
import { delCatalogo } from '../../web/js/datos/catalogo.js';
import { conocido } from '../../web/js/datos/codigos.js';
import { leerImagen } from '../../web/js/logica/barras.js';
import { anchosEAN, textoVoz } from '../../sitio/ejemplo/telefono.js';

const tiendaDeEjemplo = (ahora) => inventar(ahora, { delCatalogo, resumenTurno, resultadoCuadre });

// Un martes a las 5 de la tarde, y también la madrugada, cuando el día de trabajo todavía es el anterior.
const TARDE = new Date(2026, 11, 22, 17, 0).getTime();
const MADRUGADA = new Date(2026, 11, 22, 0, 40).getTime();
const TEMPRANO = new Date(2026, 11, 22, 4, 5).getTime();

for (const [cuando, ahora] of [['de tarde', TARDE], ['de madrugada', MADRUGADA], ['apenas empieza el día', TEMPRANO]]) {
  const d = tiendaDeEjemplo(ahora);

  test(`${cuando}: es una copia que la app acepta`, () => {
    const copia = leerCopia(JSON.stringify({ app: 'mi-tienda', version: 1, exportadoEn: ahora, datos: d }));
    assert.equal(copia.tienda, 'Bodega Lupita');
  });

  test(`${cuando}: nada pasa en el futuro y lo de hoy es de hoy`, () => {
    const hoy = turnoAbierto(d.turnos);
    assert.ok(hoy);
    assert.equal(esOtroDia(hoy.abiertoEn, ahora), false);
    for (const r of [...d.ventas, ...d.gastos, ...d.movimientos, ...d.yapes]) assert.ok(r.at <= ahora, JSON.stringify(r));
    for (const v of d.ventas.filter((x) => x.turnoId === hoy.id)) assert.equal(esOtroDia(v.at, ahora), false);
  });
}

const datos = tiendaDeEjemplo(TARDE);

test('cada día cerrado cuadra con sus ventas y empieza con lo que quedó del anterior', () => {
  const dias = [...datos.turnos].sort((a, b) => a.abiertoEn - b.abiertoEn);
  assert.ok(dias.length >= 4);
  dias.forEach((dia, i) => {
    if (i) assert.equal(dia.cajaInicial, dias[i - 1].deja);
    if (!dia.cerradoEn) return;
    const resumen = resumenTurno(dia, datos);
    assert.deepEqual(dia.resumen, resumen);
    assert.equal(dia.esperado, resumen.esperado);
    const { diferencia, estado } = resultadoCuadre(resumen.esperado, dia.contado);
    assert.equal(dia.diferencia, diferencia);
    assert.equal(dia.resultado, estado);
    assert.equal(dia.retiro, dia.contado - dia.deja);
  });
});

test('cada Yape tiene su venta o su pago, y ninguna venta por Yape quedó sin aviso', () => {
  assert.deepEqual(yapesSinConfirmar([...datos.ventas, ...datos.movimientos]), []);
  for (const y of datos.yapes) {
    const lista = y.vinculo.tipo === 'venta' ? datos.ventas : datos.movimientos;
    const r = lista.find((x) => x.id === y.vinculo.id);
    assert.equal(r.yapeId, y.id);
    assert.equal(r.monto, y.monto);
  }
});

test('hay fiados por cobrar y los clientes no tienen un celular de verdad', () => {
  assert.ok(clientesConDeuda(datos.clientes, datos.movimientos).length >= 3);
  for (const c of datos.clientes) if (c.celular) assert.match(normalizarCelular(c.celular), /^519000000\d\d$/);
});

test('todos los productos salen del catálogo, con foto y precio', () => {
  assert.ok(datos.productos.length >= 18);
  for (const p of datos.productos) {
    const suyo = delCatalogo(p.catalogo);
    assert.ok(suyo?.conFoto, p.catalogo);
    assert.equal(p.nombre, suyo.nombre);
    assert.equal(p.unidad, suyo.unidad);
    assert.ok(p.precio > 0 && p.precio % 10 === 0, p.nombre);
    assert.ok(existsSync(new URL(`../../web/fotos/${p.catalogo}.webp`, import.meta.url)), p.catalogo);
  }
});

test('lo vendido coincide con el precio de cada producto', () => {
  for (const v of datos.ventas.filter((x) => x.items.length)) {
    assert.equal(v.items.reduce((t, i) => t + i.precio * i.cantidad, 0), v.monto, JSON.stringify(v));
  }
});

test('el código que muestra la cámara de mentira lo lee el lector de la app', () => {
  for (const codigo of ['7758574005213', '7750236000239', '7758574004445']) {
    assert.ok(conocido(codigo), codigo);
    const anchos = anchosEAN(codigo);
    assert.equal(anchos.reduce((a, b) => a + b), 95);
    const [width, height, modulo, margen] = [460, 90, 4, 40];
    const data = new Uint8ClampedArray(width * height * 4).fill(255);
    let x = margen;
    anchos.forEach((ancho, i) => {
      for (let px = x; i % 2 === 0 && px < x + ancho * modulo; px += 1) {
        for (let y = 10; y < 80; y += 1) data.fill(20, (y * width + px) * 4, (y * width + px) * 4 + 3);
      }
      x += ancho * modulo;
    });
    assert.equal(leerImagen({ width, height, data }), codigo);
  }
});

test('la demostración dice lo mismo que la app de Android', () => {
  // El mismo ejemplo de YapeVozTest.java
  assert.equal(textoVoz({ nombre: 'Rosa Per*', monto: 1250, codigo: '471' }), 'Yape de Rosa Per. 12 soles con 50 céntimos. Código 4, 7, 1.');
  assert.equal(textoVoz({ nombre: 'Ana', monto: 100, codigo: '057' }), 'Yape de Ana. 1 sol. Código 0, 5, 7.');
});
