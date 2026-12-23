import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumenTurno, resultadoCuadre, turnoAbierto, opcionesDejar, lineaDelDia, esOtroDia } from '../../web/js/logica/caja.js';

const turno = { id: 't1', cajaInicial: 5000 };
const ventas = [
  { id: 'v1', monto: 1250, metodo: 'efectivo', turnoId: 't1' },
  { id: 'v2', monto: 800, metodo: 'yape', turnoId: 't1' },
  { id: 'v3', monto: 300, metodo: 'fiado', turnoId: 't1' },
  { id: 'v4', monto: 999, metodo: 'efectivo', turnoId: 't1', anulada: true },
  { id: 'v5', monto: 700, metodo: 'efectivo', turnoId: 't2' },
];
const movimientos = [
  { id: 'm1', clienteId: 'c1', tipo: 'abono', metodo: 'efectivo', monto: 1000, turnoId: 't1' },
  { id: 'm2', clienteId: 'c1', tipo: 'abono', metodo: 'yape', monto: 500, turnoId: 't1' },
  { id: 'm3', clienteId: 'c1', tipo: 'fiado', monto: 300, turnoId: 't1' },
  { id: 'm4', clienteId: 'c1', tipo: 'abono', metodo: 'efectivo', monto: 200, turnoId: 't1', anulado: true },
];
const gastos = [
  { id: 'g1', monto: 600, turnoId: 't1' },
  { id: 'g2', monto: 100, turnoId: 't1', anulado: true },
];

test('resumenTurno suma solo lo del turno y deja fuera lo anulado', () => {
  assert.deepEqual(resumenTurno(turno, { ventas, movimientos, gastos }), {
    cajaInicial: 5000,
    ventasEfectivo: 1250,
    ventasYape: 800,
    ventasFiado: 300,
    abonosEfectivo: 1000,
    abonosYape: 500,
    gastos: 600,
    esperado: 6650,
    cantidadVentas: 3,
  });
});

test('resultadoCuadre dice si la caja cuadra, si falta o si sobra', () => {
  assert.deepEqual(resultadoCuadre(6650, 6650), { diferencia: 0, estado: 'cuadra' });
  assert.deepEqual(resultadoCuadre(6650, 6000), { diferencia: -650, estado: 'falta' });
  assert.deepEqual(resultadoCuadre(6650, 7000), { diferencia: 350, estado: 'sobra' });
});

test('turnoAbierto devuelve el turno más nuevo que sigue abierto', () => {
  const turnos = [
    { id: 'a', abiertoEn: 1, cerradoEn: 2 },
    { id: 'b', abiertoEn: 3 },
    { id: 'c', abiertoEn: 5 },
  ];
  assert.equal(turnoAbierto(turnos).id, 'c');
  assert.equal(turnoAbierto([{ id: 'a', abiertoEn: 1, cerradoEn: 2 }]), null);
  assert.equal(turnoAbierto([]), null);
});

test('opcionesDejar ofrece billetes redondos menores a lo que se contó', () => {
  assert.deepEqual(opcionesDejar(18050), [2000, 5000, 10000]);
  assert.deepEqual(opcionesDejar(5000), [2000]);
  assert.deepEqual(opcionesDejar(1500), []);
});

test('lineaDelDia junta ventas, plata que salió y pagos de fiados del turno, lo último primero', () => {
  const lista = lineaDelDia('t1', {
    ventas: [{ id: 'v1', at: 10, turnoId: 't1' }],
    gastos: [{ id: 'g1', at: 30, turnoId: 't1' }],
    movimientos: [
      { id: 'm1', at: 20, turnoId: 't1', tipo: 'abono' },
      { id: 'm2', at: 10, turnoId: 't1', tipo: 'fiado', ventaId: 'v1' },
      { id: 'm3', at: 40, turnoId: 't1', tipo: 'fiado' },
      { id: 'm4', at: 50, turnoId: 't2', tipo: 'abono' },
    ],
  });
  assert.deepEqual(lista.map((x) => `${x.tipo}:${x.registro.id}`), ['fiado:m3', 'gasto:g1', 'abono:m1', 'venta:v1']);
});

test('esOtroDia cambia a las 4 de la mañana: la venta de la 1 a. m. sigue siendo de la noche anterior', () => {
  const noche = new Date(2026, 11, 22, 20, 0).getTime();
  assert.equal(esOtroDia(noche, new Date(2026, 11, 22, 23, 50).getTime()), false);
  assert.equal(esOtroDia(noche, new Date(2026, 11, 23, 1, 0).getTime()), false);
  assert.equal(esOtroDia(noche, new Date(2026, 11, 23, 6, 0).getTime()), true);
  assert.equal(esOtroDia(noche, new Date(2027, 0, 1, 9, 0).getTime()), true);
});

test('lineaDelDia muestra una sola vez el Yape que era de un fiado, sin la venta que se quitó', () => {
  const ventas = [
    { id: 'v1', at: 10, turnoId: 't1', yapeId: 'y1', anulada: true },
    { id: 'v2', at: 20, turnoId: 't1', yapeId: 'y2', anulada: true },
  ];
  const movimientos = [{ id: 'm1', at: 11, turnoId: 't1', tipo: 'abono', yapeId: 'y1' }];
  const ver = (movs) => lineaDelDia('t1', { ventas, movimientos: movs }).map((x) => x.registro.id);
  assert.deepEqual(ver(movimientos), ['v2', 'm1']);
  assert.deepEqual(ver([]), ['v2', 'v1'], 'si nada la reemplaza, lo borrado se sigue viendo');
});
