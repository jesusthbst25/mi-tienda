import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yapesSinConfirmar, disponible, yapeDeLaCuenta, yapePorPreguntar, yapesDelFiado, yapeDelFiado } from '../../web/js/logica/yape.js';

const AHORA = 1_000_000_000_000;
const MINUTO = 60_000;

function evento(id, monto, haceMinutos, extra = {}) {
  return {
    id,
    at: AHORA - haceMinutos * MINUTO,
    monto,
    nombre: null,
    codigo: null,
    estado: 'ok',
    origen: 'android',
    vinculo: null,
    ...extra,
  };
}

test('un Yape anotado solo como venta sigue disponible para el cobro que lo reclame', () => {
  const auto = evento('a', 500, 2, { vinculo: { tipo: 'venta', id: 'v1', auto: true } });
  const cobrado = evento('b', 500, 3, { vinculo: { tipo: 'venta', id: 'v2' } });
  const ajeno = evento('c', 500, 4, { vinculo: { tipo: 'ignorado', id: null } });
  assert.equal(disponible(auto), true);
  assert.equal(disponible(cobrado), false);
  assert.equal(disponible(ajeno), false);
});

test('yapesSinConfirmar lista lo anotado por Yape a lo que no le llegó aviso', () => {
  const ventas = [
    { id: 'v1', metodo: 'yape', yapeId: 'e1' },
    { id: 'v2', metodo: 'yape' },
    { id: 'v3', metodo: 'yape', anulada: true },
    { id: 'v4', metodo: 'efectivo' },
  ];
  assert.deepEqual(yapesSinConfirmar(ventas).map((v) => v.id), ['v2']);
});

// La cuenta se empezó a escribir hace 1 minuto y nadie toca el teclado hace 5 segundos.
const cuenta = (extra = {}) => ({ total: 760, desde: AHORA - MINUTO, ultimaTecla: AHORA - 5000, ahora: AHORA, ...extra });

test('yapeDeLaCuenta reconoce el Yape del mismo monto que llega con la cuenta escrita', () => {
  const eventos = [evento('otro', 500, 0.2), evento('pago', 760, 0.1)];
  assert.equal(yapeDeLaCuenta(eventos, cuenta()).id, 'pago');
  assert.equal(yapeDeLaCuenta(eventos, cuenta({ total: 0 })), null);
});

test('yapeDeLaCuenta espera a que se termine de escribir: «1» camino a «15» no es un pago de S/ 1', () => {
  const eventos = [evento('uno', 100, 0.1)];
  assert.equal(yapeDeLaCuenta(eventos, cuenta({ total: 100, ultimaTecla: AHORA - 400 })), null);
  assert.equal(yapeDeLaCuenta(eventos, cuenta({ total: 100 })).id, 'uno');
});

test('un Yape de antes de escribir la cuenta no la cobra solo: puede ser de otro cliente, así que se pregunta', () => {
  const eventos = [evento('antes', 760, 2)];
  assert.equal(yapeDeLaCuenta(eventos, cuenta()), null);
  assert.equal(yapePorPreguntar(eventos, cuenta()).id, 'antes');
});

test('yapePorPreguntar también pregunta si llegó otro monto con la cuenta escrita, y prefiere el monto exacto', () => {
  const redondeo = evento('redondeo', 800, 0.1);
  assert.equal(yapePorPreguntar([redondeo], cuenta()).id, 'redondeo');
  assert.equal(yapePorPreguntar([redondeo, evento('exacto', 760, 3)], cuenta()).id, 'exacto');
  assert.equal(yapePorPreguntar([evento('viejo', 760, 9)], cuenta()), null);
  assert.equal(yapePorPreguntar([evento('ajeno', 800, 2)], cuenta()), null);
});

test('dos clientes pagan lo mismo: cada cuenta se lleva un Yape distinto', () => {
  const eventos = [evento('a', 760, 0.5), evento('b', 760, 0.1)];
  const primero = yapeDeLaCuenta(eventos, cuenta());
  assert.equal(primero.id, 'a');
  primero.vinculo = { tipo: 'venta', id: 'v1' };
  assert.equal(yapeDeLaCuenta(eventos, cuenta()).id, 'b');
});

test('yapesDelFiado ofrece los Yapes recientes que caben en la deuda, el último primero', () => {
  const eventos = [
    evento('viejo', 500, 11),
    evento('antes', 500, 4),
    evento('ahora', 900, 1),
    evento('muyGrande', 2500, 1),
    evento('dudoso', 500, 1, { estado: 'dudoso' }),
    evento('usado', 500, 1, { vinculo: { tipo: 'venta', id: 'v1' } }),
  ];
  assert.deepEqual(yapesDelFiado(eventos, { saldo: 2000, ahora: AHORA }).map((e) => e.id), ['ahora', 'antes']);
});

test('yapeDelFiado anota solo el Yape que llega con ese monto o de ese cliente', () => {
  const pago = { monto: 2000, saldo: 2000, nombreYape: 'Rosa Q*', desde: AHORA - MINUTO };
  assert.equal(yapeDelFiado([evento('justo', 2000, 0.1)], pago).id, 'justo');
  assert.equal(yapeDelFiado([evento('parte', 500, 0.1, { nombre: 'Rosa Q*' })], pago).id, 'parte');
  assert.equal(yapeDelFiado([evento('otro', 500, 0.1, { nombre: 'Juan P*' })], pago), null);
  assert.equal(yapeDelFiado([evento('sinNombre', 500, 0.1)], { ...pago, nombreYape: undefined }), null);
  assert.equal(yapeDelFiado([evento('antes', 2000, 3)], pago), null);
  assert.equal(yapeDelFiado([evento('deMas', 2500, 0.1, { nombre: 'Rosa Q*' })], pago), null);
});
