import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  saldoCliente,
  validarAbono,
  normalizarCelular,
  textoRecordatorio,
  linkWhatsApp,
  clientesConDeuda,
  deudorDelYape,
} from '../../web/js/logica/fiados.js';

const movimientos = [
  { id: '1', clienteId: 'c1', tipo: 'fiado', monto: 1000 },
  { id: '2', clienteId: 'c1', tipo: 'fiado', monto: 500 },
  { id: '3', clienteId: 'c1', tipo: 'abono', monto: 300 },
  { id: '4', clienteId: 'c1', tipo: 'abono', monto: 200, anulado: true },
  { id: '5', clienteId: 'c2', tipo: 'fiado', monto: 700 },
];

test('saldoCliente resta los pagos a lo fiado y no cuenta lo anulado', () => {
  assert.equal(saldoCliente('c1', movimientos), 1200);
  assert.equal(saldoCliente('c2', movimientos), 700);
  assert.equal(saldoCliente('nadie', movimientos), 0);
});

test('validarAbono no deja pagar cero ni más de lo que debe', () => {
  assert.equal(validarAbono(1200, 0), 'Escribe cuánto pagó');
  assert.equal(validarAbono(1200, 1300), 'Solo debe S/\u00a012.00');
  assert.equal(validarAbono(1200, 1200), null);
});

test('normalizarCelular deja el celular peruano listo para WhatsApp', () => {
  assert.equal(normalizarCelular('987 654 321'), '51987654321');
  assert.equal(normalizarCelular('+51 987-654-321'), '51987654321');
  assert.equal(normalizarCelular('51987654321'), '51987654321');
  assert.equal(normalizarCelular('12345'), null);
  assert.equal(normalizarCelular('887654321'), null);
});

test('textoRecordatorio arma el mensaje con o sin número de Yape', () => {
  assert.equal(
    textoRecordatorio({ tienda: 'Bodega Juanita', nombre: 'Rosa', saldo: 4550, yape: '987654321' }),
    'Hola Rosa, le saluda Bodega Juanita. Su cuenta pendiente es S/\u00a045.50. Puede pagar en la tienda o por Yape al 987 654 321. ¡Gracias!',
  );
  assert.equal(
    textoRecordatorio({ tienda: 'Bodega Juanita', nombre: 'Rosa', saldo: 4550, yape: '' }),
    'Hola Rosa, le saluda Bodega Juanita. Su cuenta pendiente es S/\u00a045.50. Puede pagar en la tienda. ¡Gracias!',
  );
});

test('linkWhatsApp arma el enlace con el texto codificado', () => {
  assert.equal(linkWhatsApp('51987654321', 'Hola Rosa'), 'https://wa.me/51987654321?text=Hola%20Rosa');
});

test('clientesConDeuda deja fuera a quien no debe y ordena de mayor a menor deuda', () => {
  const clientes = [
    { id: 'c2', nombre: 'Juan' },
    { id: 'c1', nombre: 'Rosa' },
    { id: 'c3', nombre: 'Ana' },
  ];
  const lista = clientesConDeuda(clientes, movimientos);
  assert.deepEqual(
    lista.map((x) => [x.cliente.id, x.saldo]),
    [
      ['c1', 1200],
      ['c2', 700],
    ],
  );
});

import { validarCliente } from '../../web/js/logica/fiados.js';

test('validarCliente pide nombre, evita repetidos y revisa el celular', () => {
  const clientes = [{ id: 'c1', nombre: 'Rosa Pérez' }];
  assert.equal(validarCliente({ nombre: '  ', celular: '' }, clientes), 'Escribe el nombre.');
  assert.equal(validarCliente({ nombre: 'rosa perez', celular: '' }, clientes), 'Ya hay un cliente llamado Rosa Pérez.');
  assert.equal(validarCliente({ nombre: 'Rosa Pérez', celular: '' }, clientes, 'c1'), null);
  assert.equal(
    validarCliente({ nombre: 'Juan', celular: '12345' }, clientes),
    'El celular debe tener 9 dígitos y empezar con 9.',
  );
  assert.equal(validarCliente({ nombre: 'Juan', celular: '987 654 321' }, clientes), null);
});

import { celularLegible } from '../../web/js/logica/fiados.js';

test('celularLegible separa el celular en grupos de tres y no inventa nada si no es un celular', () => {
  assert.equal(celularLegible('900000000'), '900 000 000');
  assert.equal(celularLegible('+51 987654321'), '987 654 321');
  assert.equal(celularLegible('12345'), '12345');
  assert.equal(celularLegible(''), '');
  assert.equal(celularLegible(null), '');
});

test('deudorDelYape reconoce a quien ya pagó su fiado con ese nombre de Yape, si todavía debe', () => {
  const clientes = [{ id: 'c1', nombre: 'Rosa', nombreYape: 'Rosa Q*' }, { id: 'c2', nombre: 'Lucho' }];
  const debe = (monto) => [{ id: 'm', clienteId: 'c1', tipo: 'fiado', monto }];
  assert.equal(deudorDelYape({ nombre: 'Rosa Q*', monto: 500 }, clientes, debe(900)).id, 'c1');
  assert.equal(deudorDelYape({ nombre: 'Rosa Q*', monto: 1000 }, clientes, debe(900)), null);
  assert.equal(deudorDelYape({ nombre: 'Otra*', monto: 500 }, clientes, debe(900)), null);
  assert.equal(deudorDelYape({ nombre: null, monto: 500 }, clientes, debe(900)), null);
});
