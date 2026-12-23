// Lo que se guarda de verdad: ventas, Yapes que se anotan solos, cierre del día y copia.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { instalar } from './falso-indexeddb.js';

const base = instalar();
const db = await import('../../web/js/datos/db.js');
const E = await import('../../web/js/datos/estado.js');
const { estado } = E;

let n = 0;
const aviso = (monto, extra = {}) => ({
  id: `y${(n += 1)}`,
  at: Date.now(),
  monto,
  nombre: 'Rosa P*',
  codigo: '123',
  estado: 'ok',
  origen: 'android',
  ...extra,
});
const vigentes = () => estado.ventas.filter((v) => !v.anulada);
const totalYape = () => E.resumenActual().ventasYape + E.resumenActual().abonosYape;

beforeEach(async () => {
  await db.abrir();
  base.vaciar();
  Object.assign(estado, { turno: null, ventas: [], gastos: [], yapes: [] });
  await E.cargar();
});

test('un Yape que llega sin cobro abierto queda anotado solo como venta', async () => {
  const evento = await E.recibirYape(aviso(500));
  assert.equal(vigentes().length, 1);
  assert.equal(vigentes()[0].monto, 500);
  assert.equal(vigentes()[0].metodo, 'yape');
  assert.equal(vigentes()[0].auto, true);
  assert.deepEqual(evento.vinculo, { tipo: 'venta', id: vigentes()[0].id, auto: true });
  assert.equal((await db.obtener('ventas', vigentes()[0].id)).yapeId, evento.id);
});

test('ni los avisos dudosos, ni los de práctica, ni los repetidos crean ventas', async () => {
  await E.recibirYape(aviso(500, { estado: 'dudoso' }));
  await E.recibirYape(aviso(500, { origen: 'practica' }));
  assert.equal(estado.ventas.length, 0);
  const uno = aviso(700);
  await E.recibirYape(uno);
  assert.equal(await E.recibirYape(uno), null);
  assert.equal(vigentes().length, 1);
});

test('cobrar con un Yape que ya llegó no lo cuenta dos veces', async () => {
  const evento = await E.recibirYape(aviso(500));
  const venta = await E.cobrarYape({ eventoId: evento.id, monto: 500, items: [{ nombre: 'Pan', precio: 500, cantidad: 1 }] });
  assert.equal(vigentes().length, 1);
  assert.equal(venta.auto, false);
  assert.equal(venta.items[0].nombre, 'Pan');
  assert.equal(estado.yapes[0].vinculo.auto, undefined);
  assert.equal(totalYape(), 500);
});

test('si yapeó otro monto, la venta queda con lo que llegó', async () => {
  const evento = await E.recibirYape(aviso(950));
  const venta = await E.cobrarYape({ eventoId: evento.id, monto: 1000, items: [] });
  assert.equal(venta.monto, 950);
  assert.equal(totalYape(), 950);
});

test('deshacer un cobro por Yape no borra la plata que llegó: vuelve a ser venta automática', async () => {
  const evento = await E.recibirYape(aviso(500));
  const venta = await E.cobrarYape({ eventoId: evento.id, monto: 500, items: [{ nombre: 'Pan', precio: 500, cantidad: 1 }] });
  await E.deshacerCobro(venta.id);
  assert.equal(vigentes().length, 1);
  assert.equal(vigentes()[0].auto, true);
  assert.deepEqual(vigentes()[0].items, []);
  const otra = await E.cobrarYape({ eventoId: evento.id, monto: 500, items: [] });
  assert.equal(otra.id, venta.id);
  assert.equal(totalYape(), 500);
});

test('deshacer un cobro sin aviso sí quita la venta', async () => {
  const venta = await E.cobrarYape({ eventoId: null, monto: 500, items: [] });
  await E.deshacerCobro(venta.id);
  assert.equal(vigentes().length, 0);
});

test('un cobro guardado sin aviso se junta con el Yape que llega después', async () => {
  const venta = await E.cobrarYape({ eventoId: null, monto: 500, items: [] });
  const evento = await E.recibirYape(aviso(500));
  assert.equal(vigentes().length, 1);
  assert.equal(evento.vinculo.id, venta.id);
  assert.equal(evento.vinculo.auto, undefined);
});

test('dos clientes yapean lo mismo: son dos ventas', async () => {
  const a = await E.recibirYape(aviso(500));
  const b = await E.recibirYape(aviso(500));
  await E.cobrarYape({ eventoId: a.id, monto: 500, items: [] });
  await E.cobrarYape({ eventoId: b.id, monto: 500, items: [] });
  assert.equal(vigentes().length, 2);
  assert.equal(totalYape(), 1000);
});

test('«Pagó un fiado» pasa el Yape de venta a pago, y deshacerlo lo regresa a venta', async () => {
  const cliente = await E.guardarCliente({ nombre: 'Rosa' });
  await E.fiar(cliente.id, 2000);
  const evento = await E.recibirYape(aviso(1500));
  const pago = await E.yapePagoFiado(evento.id, cliente.id);
  assert.equal(vigentes().length, 0);
  assert.equal(E.resumenActual().abonosYape, 1500);
  assert.equal(totalYape(), 1500);
  await E.anularMovimiento(pago.id);
  assert.equal(vigentes().length, 1);
  assert.equal(E.resumenActual().abonosYape, 0);
  assert.equal(totalYape(), 1500);
});

test('«No es venta» lo saca de la cuenta, y deshacerlo lo regresa', async () => {
  const evento = await E.recibirYape(aviso(500));
  await E.noEsVenta(evento.id);
  assert.equal(vigentes().length, 0);
  assert.equal(evento.vinculo.tipo, 'ignorado');
  assert.equal(await E.recibirYape(aviso(500, { id: evento.id })), null);
  await E.volverVenta(evento.id);
  assert.equal(totalYape(), 500);
});

test('las ventas suman a los más vendidos', async () => {
  const pan = await E.guardarProducto({ nombre: 'Pan', precio: 30, unidad: 'unidad' });
  await E.registrarVenta({ monto: 90, metodo: 'efectivo', items: [{ nombre: 'Pan', precio: 30, cantidad: 3, productoId: pan.id }] });
  assert.equal(estado.productos[0].usos, 3);
  assert.equal((await db.obtener('productos', pan.id)).usos, 3);
});

test('cerrar el día compara lo contado y deja lo que se queda para mañana', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  await E.agregarGasto(200, 'Bolsas');
  const turno = await E.cerrarTurno({ contado: 700, deja: 500 });
  assert.equal(turno.esperado, 800);
  assert.equal(turno.resultado, 'falta');
  assert.equal(turno.retiro, 200);
  assert.equal(estado.turno, null);
  assert.equal(E.sugerenciaCajaInicial(), 500);
  await E.registrarVenta({ monto: 100, metodo: 'efectivo' });
  assert.equal(E.resumenActual().esperado, 600);
});

test('la copia guarda todo y se recupera igual', async () => {
  await E.guardarAjustes({ configurado: true, tienda: 'Bodega Juanita' });
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  await E.recibirYape(aviso(500));
  const texto = await E.exportarCopia();
  base.vaciar();
  Object.assign(estado, { turno: null, ventas: [], yapes: [] });
  await E.importarCopia(texto);
  assert.equal(estado.ajustes.tienda, 'Bodega Juanita');
  assert.equal(vigentes().length, 2);
  assert.equal(estado.yapes.length, 1);
});

test('si la copia falla a la mitad, no se borra nada de lo que había', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  await assert.rejects(db.importar({ ajustes: [{ clave: 'general' }], ventas: [{ id: 'x' }, { sinId: true }] }));
  assert.equal((await db.todos('ventas')).length, 1);
  assert.equal((await db.todos('ventas'))[0].monto, 1000);
});

test('si el celular se apagó justo al anotar un Yape, al volver no se anota dos veces', async () => {
  const dato = aviso(500);
  await E.recibirYape(dato);
  await db.borrar('yapes', dato.id); // la venta alcanzó a guardarse; el aviso no
  estado.yapes = [];
  await E.recibirYape(dato);
  assert.equal(vigentes().length, 1);
  assert.equal(estado.yapes[0].vinculo.id, vigentes()[0].id);
});

const DIA = 24 * 60 * 60 * 1000;

test('si nadie cerró ayer, hoy empieza solo y con la plata que quedó', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  const ayer = estado.turno;
  ayer.abiertoEn -= DIA;
  await E.empezarDiaNuevo();
  assert.equal(estado.turno, null);
  assert.equal(ayer.automatico, true);
  assert.equal(ayer.resultado, null, 'nadie contó: no se dice que cuadra');
  assert.equal(E.resumenActual().ventasEfectivo, 0);
  assert.equal(E.resumenActual().esperado, 1000);
  assert.equal((await db.obtener('turnos', ayer.id)).deja, 1000);
});

test('la primera venta de hoy no cae en el día de ayer', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  const ayer = estado.turno;
  ayer.abiertoEn -= DIA;
  const venta = await E.registrarVenta({ monto: 300, metodo: 'efectivo' });
  assert.notEqual(venta.turnoId, ayer.id);
  assert.equal(E.resumenActual().ventasEfectivo, 300);
  assert.equal(E.resumenActual().esperado, 1300);
});

test('un Yape de anoche que se lee hoy cuenta en el día de anoche', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  const ayer = estado.turno;
  ayer.abiertoEn -= DIA;
  await E.recibirYape(aviso(500, { at: ayer.abiertoEn + 1000 }));
  assert.equal(estado.turno.id, ayer.id);
  assert.equal(E.resumenActual().ventasYape, 500);
  await E.recibirYape(aviso(700));
  assert.notEqual(estado.turno.id, ayer.id);
  assert.equal(E.resumenActual().ventasYape, 700);
});

test('al anotar que un Yape era de un fiado, se recuerda el nombre de Yape de ese cliente', async () => {
  const cliente = await E.guardarCliente({ nombre: 'Rosa' });
  await E.fiar(cliente.id, 2000);
  const evento = await E.recibirYape(aviso(500, { nombre: 'Rosa Q*' }));
  await E.yapePagoFiado(evento.id, cliente.id);
  assert.equal((await db.obtener('clientes', cliente.id)).nombreYape, 'Rosa Q*');
});

test('al deshacer un pago por Yape mal asignado, se olvida ese nombre', async () => {
  const cliente = await E.guardarCliente({ nombre: 'Rosa' });
  await E.fiar(cliente.id, 2000);
  const evento = await E.recibirYape(aviso(500, { nombre: 'Juan P*' }));
  const pago = await E.yapePagoFiado(evento.id, cliente.id);
  await E.anularMovimiento(pago.id);
  assert.ok(!(await db.obtener('clientes', cliente.id)).nombreYape);
});

const yapeDelDia = (turno) => turno.resumen.ventasYape;

test('los Yapes que llegaron en varios días con la app cerrada van cada uno a su día, no a hoy', async () => {
  await E.registrarVenta({ monto: 1000, metodo: 'efectivo' });
  const viejo = estado.turno;
  viejo.abiertoEn -= 9 * DIA;
  const ahora = Date.now();
  await E.recibirYape(aviso(5000, { at: ahora - 5 * DIA }));
  await E.recibirYape(aviso(3000, { at: ahora - 5 * DIA + 1000 }));
  await E.recibirYape(aviso(10000, { at: ahora - 2 * DIA }));
  await E.empezarDiaNuevo();
  assert.equal(E.resumenActual().ventasYape, 0, 'hoy no vendió nada');
  assert.equal(E.resumenActual().esperado, 1000, 'la plata de la caja no cambia');
  const dias = estado.turnos.filter((x) => x.id !== viejo.id).sort((a, b) => a.abiertoEn - b.abiertoEn);
  assert.deepEqual(dias.map(yapeDelDia), [8000, 10000]);
  assert.ok(dias.every((x) => x.automatico && x.cerradoEn && x.resultado === null));
  assert.equal(yapeDelDia(viejo), 0);
  await E.recibirYape(aviso(700));
  assert.equal(E.resumenActual().ventasYape, 700);
});

test('acomodarDias saca de hoy las ventas de días anteriores que quedaron juntas', async () => {
  await E.registrarVenta({ monto: 300, metodo: 'efectivo' });
  const hoy = estado.turno;
  const suelta = async (monto, dias) => {
    const venta = { id: `s${monto}`, at: Date.now() - dias * DIA, monto, metodo: 'yape', auto: true, turnoId: hoy.id, items: [] };
    await db.guardar('ventas', venta);
    estado.ventas.push(venta);
  };
  await suelta(5000, 6);
  await suelta(10000, 3);
  await E.acomodarDias();
  assert.equal(estado.turno.id, hoy.id);
  assert.equal(E.resumenActual().ventasYape, 0);
  assert.equal(E.resumenActual().ventasEfectivo, 300);
  const pasados = estado.turnos.filter((x) => x.id !== hoy.id).sort((a, b) => a.abiertoEn - b.abiertoEn);
  assert.deepEqual(pasados.map(yapeDelDia), [5000, 10000]);
  await E.cargar();
  assert.equal(E.resumenActual().ventasYape, 0, 'también después de cerrar y abrir la app');
  await E.acomodarDias();
  assert.equal(estado.turnos.length, 3, 'hacerlo otra vez no cambia nada');
});

test('cobrar con un Yape ya anotado, justo después de cerrar el día, no cuenta la plata dos veces', async () => {
  const evento = await E.recibirYape(aviso(760));
  const dia = await E.cerrarTurno({ contado: 0, deja: 0 });
  const venta = await E.cobrarYape({ eventoId: evento.id, monto: 760 });
  assert.equal((await db.todos('ventas')).length, 1);
  assert.equal(venta.turnoId, dia.id);
  await E.deshacerCobro(venta.id);
  const [guardada] = await db.todos('ventas');
  assert.equal(guardada.auto, true);
  assert.ok(!guardada.anulada);
  await E.noEsVenta(evento.id);
  assert.equal(yapeDelDia(dia), 0, 'el total de ese día también se corrige');
});
