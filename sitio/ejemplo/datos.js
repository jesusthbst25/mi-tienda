// La tienda inventada de la demostración: «Bodega Lupita», con tres días cerrados y el de hoy a medias.
// Nombres, celulares, códigos y montos son de mentira. Las horas se calculan desde "ahora": siempre parece de hoy.

const HORA = 60 * 60_000;
const AMANECE = 4 * HORA; // el día de trabajo cambia a las 4 a. m. (ver web/js/logica/caja.js)

// Clave del catálogo, precio en céntimos (el kilo, si va por kilo), cuántos se vendieron y su código de barras.
const PRODUCTOS = [
  ['pan', 30, 96],
  ['huevo', 60, 62],
  ['gloria-azul', 450, 44],
  ['inca-kola-personal', 300, 38, '7750236000239'],
  ['arroz', 420, 33],
  ['oreo', 120, 29],
  ['coca-cola-personal', 300, 27, '7750182005746'],
  ['azucar', 380, 24],
  ['san-luis', 150, 22],
  ['lays', 250, 21, '7758574005213'],
  ['soda-field', 100, 19, '7622201714826'],
  ['sublime', 250, 18],
  ['papa', 280, 16],
  ['atun-florida', 600, 14],
  ['cebolla', 350, 13],
  ['tomate', 390, 12],
  ['aceite-primor', 950, 11],
  ['fideo-nicolini', 320, 10],
  ['papel-elite', 650, 9],
  ['limon', 600, 9],
  ['palta', 900, 8],
  ['opal', 550, 7],
  ['yogurt-fresa', 750, 6],
  ['bonbonbum', 50, 5],
];

const CLIENTES = [
  { id: 'c-carmen', nombre: 'Señora Carmen', celular: '900000001', nombreYape: 'Carmen Que*' },
  { id: 'c-julio', nombre: 'Don Julio', celular: '900000002' },
  { id: 'c-miguel', nombre: 'Miguel, el del taxi', celular: '' },
  { id: 'c-elena', nombre: 'Señora Elena', celular: '900000003', nombreYape: 'Elena Vil*' },
];

// Lo de hoy, en orden. "en": en qué parte de lo que va del día pasó (0 al abrir, 1 ahora).
const HOY = [
  { en: 0.01, que: 'efectivo', llevo: [['pan', 6], ['gloria-azul', 1]], pagaCon: 1000 },
  { en: 0.06, que: 'yape', monto: 1200, de: 'Rosa Per*', codigo: '471' },
  { en: 0.12, que: 'efectivo', llevo: [['huevo', 6]] },
  { en: 0.18, que: 'fiado', llevo: [['aceite-primor', 1]], cliente: 'c-carmen' },
  { en: 0.24, que: 'efectivo', monto: 2350 },
  { en: 0.31, que: 'gasto', monto: 2500, motivo: 'Proveedor' },
  { en: 0.38, que: 'yape', llevo: [['inca-kola-personal', 2], ['lays', 1]], de: 'Luis Ram*', codigo: '208' },
  { en: 0.45, que: 'efectivo', llevo: [['arroz', 1], ['papa', 1], ['cebolla', 1]], pagaCon: 2000 },
  { en: 0.52, que: 'pago', monto: 1000, cliente: 'c-julio', con: 'efectivo' },
  { en: 0.59, que: 'yape', monto: 2640, de: 'Jorge Sal*', codigo: '935' },
  { en: 0.66, que: 'efectivo', llevo: [['sublime', 2]] },
  { en: 0.73, que: 'pago', monto: 2200, cliente: 'c-elena', con: 'yape', de: 'Elena Vil*', codigo: '616' },
  { en: 0.8, que: 'efectivo', llevo: [['opal', 1], ['papel-elite', 1]], pagaCon: 2000 },
  { en: 0.87, que: 'fiado', llevo: [['coca-cola-personal', 1], ['soda-field', 1]], cliente: 'c-miguel' },
  { en: 0.95, que: 'yape', llevo: [['yogurt-fresa', 1]], de: 'Ana Tor*', codigo: '057' },
];

// Los días cerrados, del más viejo al de ayer. "sobra": lo contado menos lo que debía haber.
const ANTES = [
  { efectivo: [1850, 640, 3200, 980, 2475, 1530, 4100], yape: [1200, 2750, 860, 3390], fiado: [['c-julio', 4500], ['c-elena', 2200]], gasto: 3000, sobra: 0, deja: 5000 },
  { efectivo: [2210, 1390, 750, 2890, 1960, 3340], yape: [1740, 930, 4120, 1580, 2060], fiado: [['c-carmen', 2800]], gasto: 1500, sobra: -200, deja: 5000 },
  { efectivo: [990, 3560, 1420, 2730, 610, 2280, 3150, 1870], yape: [2490, 1310, 3070], fiado: [['c-miguel', 1250]], gasto: 4000, sobra: 0, deja: 5000 },
];

const COMPRADORES = ['Rosa Per*', 'Luis Ram*', 'Marta Hua*', 'Jorge Sal*', 'Ana Tor*'];

/** ayuda: lo que la app ya sabe hacer, { delCatalogo, resumenTurno, resultadoCuadre }. */
export function tiendaDeEjemplo(ahora, { delCatalogo, resumenTurno, resultadoCuadre }) {
  const datos = { ajustes: [], productos: [], clientes: [], movimientos: [], ventas: [], gastos: [], turnos: [], yapes: [] };
  let n = 0;
  const id = (tipo) => `${tipo}-${(n += 1)}`;
  const vendedor = 'Lupita';

  datos.productos = PRODUCTOS.map(([catalogo, precio, usos, codigo]) => {
    const { nombre, unidad } = delCatalogo(catalogo);
    return { id: `p-${catalogo}`, nombre, catalogo, unidad, precio, usos, favorito: false, codigos: codigo ? [codigo] : [] };
  });
  const producto = (clave) => datos.productos.find((p) => p.catalogo === clave);
  const enLista = (clave) => ({ nombre: producto(clave).nombre, productoId: producto(clave).id, catalogo: clave });

  datos.ajustes.push({
    clave: 'general', configurado: true, tienda: 'Bodega Lupita', vendedores: ['Lupita', 'Beto'], vendedor,
    yape: '900000009', voz: true, compras: ['azucar', 'atun-florida', 'papel-elite'].map(enLista), dichos: {},
  });

  /** El comienzo (4 a. m.) del día de trabajo de hace "dias" días. */
  const comienzo = (dias) => {
    const fecha = new Date(ahora - AMANECE);
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - dias, 4).getTime();
  };

  function venta(turno, at, monto, metodo, extra = {}) {
    const v = { id: id('v'), at, turnoId: turno.id, vendedor, items: [], monto, metodo, ...extra };
    datos.ventas.push(v);
    return v;
  }
  function yape(at, monto, nombre, codigo, tipo, registro) {
    const y = { id: id('y'), at, monto, nombre, codigo, estado: 'ok', origen: 'android', crudo: `${nombre} te envió un pago por S/ ${monto / 100}. El cód. de seguridad es: ${codigo}` };
    registro.yapeId = y.id;
    datos.yapes.push({ ...y, vinculo: { tipo, id: registro.id, ...(registro.auto ? { auto: true } : {}) } });
  }
  function movimiento(turno, at, tipo, clienteId, monto, extra = {}) {
    const m = { id: id('m'), clienteId, tipo, monto, at, turnoId: turno.id, vendedor, ...extra };
    datos.movimientos.push(m);
    return m;
  }

  let enCaja = 5000;
  ANTES.forEach((dia, i) => {
    const inicio = comienzo(ANTES.length - i);
    const turno = { id: id('t'), abiertoEn: inicio + 3 * HORA, abiertoPor: vendedor, cajaInicial: enCaja };
    let reloj = turno.abiertoEn;
    const luego = () => (reloj += 41 * 60_000);
    dia.efectivo.forEach((monto) => venta(turno, luego(), monto, 'efectivo'));
    dia.yape.forEach((monto, k) => {
      const at = luego();
      yape(at, monto, COMPRADORES[k % COMPRADORES.length], String(137 * (k + 2) + i).slice(-3), 'venta', venta(turno, at, monto, 'yape', { auto: true }));
    });
    dia.fiado.forEach(([cliente, monto]) => movimiento(turno, luego(), 'fiado', cliente, monto, { nota: '' }));
    datos.gastos.push({ id: id('g'), at: luego(), monto: dia.gasto, motivo: 'Proveedor', turnoId: turno.id, vendedor });
    const resumen = resumenTurno(turno, datos);
    const contado = resumen.esperado + dia.sobra;
    const { diferencia, estado } = resultadoCuadre(resumen.esperado, contado);
    datos.turnos.push({
      ...turno, contado, esperado: resumen.esperado, diferencia, resultado: estado, retiro: contado - dia.deja, deja: dia.deja, resumen,
      cerradoEn: inicio + 17.5 * HORA, cerradoPor: vendedor,
    });
    enCaja = dia.deja;
  });

  // Hoy abrió a las 7, o hace un rato si la demostración se mira más temprano.
  const amanecio = comienzo(0);
  const abrio = Math.max(amanecio, Math.min(amanecio + 3 * HORA, ahora - 2 * HORA));
  const hoy = { id: id('t'), abiertoEn: abrio, abiertoPor: vendedor, cajaInicial: enCaja };
  datos.turnos.push(hoy);
  for (const { en, que, llevo = [], cliente, con, de, codigo, motivo, pagaCon, monto: escrito } of HOY) {
    const at = Math.round(abrio + (ahora - abrio) * en);
    const items = llevo.map(([clave, cantidad]) => {
      const { id: productoId, nombre, unidad, precio } = producto(clave);
      return { nombre: unidad === 'kilo' ? `${nombre} ${cantidad} kg` : nombre, precio, productoId, cantidad };
    });
    const monto = escrito ?? items.reduce((total, i) => total + i.precio * i.cantidad, 0);
    if (que === 'gasto') datos.gastos.push({ id: id('g'), at, monto, motivo, turnoId: hoy.id, vendedor });
    else if (que === 'pago') {
      const pago = movimiento(hoy, at, 'abono', cliente, monto, { metodo: con });
      if (con === 'yape') yape(at, monto, de, codigo, 'abono', pago);
    } else {
      const v = venta(hoy, at, monto, que, { items, ...(pagaCon ? { pagaCon } : {}), ...(cliente ? { clienteId: cliente } : {}) });
      if (que === 'fiado') movimiento(hoy, at, 'fiado', cliente, monto, { nota: items.map((i) => i.nombre).join(', '), ventaId: v.id });
      if (que === 'yape') {
        if (!items.length) v.auto = true;
        yape(at, monto, de, codigo, 'venta', v);
      }
    }
  }

  datos.clientes = CLIENTES.map((c) => ({ creadoEn: comienzo(20), limite: null, ...c }));
  return datos;
}
