// Vender: escribir el monto (o tocar un producto). Si el cliente yapea, la cuenta se cobra sola;
// si no, se toca Efectivo o Fiado.
import { estado, registrarVenta, anularVenta, cobrarYape, deshacerCobro } from '../datos/estado.js';
import { formatearSoles, opcionesPagaCon, calcularVuelto } from '../logica/dinero.js';
import { manejarTecla, totalExpresion, textoTeclado, quitarTermino } from '../logica/teclado.js';
import { masVendidos, cobroDe } from '../logica/precios.js';
import { yapeDeLaCuenta } from '../logica/yape.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import * as nativo from '../nativo.js';
import { tecladoHTML, cifra, montoGrande, botonGrande, codigoHTML, abrirHoja, cerrarHoja, hojaAbierta, pedirMonto, mostrarListo, aviso, redibujar, vibrar } from '../ui/componentes.js';
import { articuloHTML } from '../ui/estante.js';
import { hayCamara } from '../ui/camara.js';
import { elegirCliente } from './elegir-cliente.js';
import { calculadoraGranel } from './granel.js';
import { leerCodigos } from './leer-codigo.js';
import { venderHablando } from './hablar.js';

const CUANTOS_RAPIDOS = 12;
let expresion = '';
let items = []; // productos tocados: { nombre, precio, productoId }
let ultimoTocado = false; // lo último de la cuenta es un producto, no algo tecleado

// ---------- La cuenta que se cobra sola ----------
const TRES_MINUTOS = 3 * 60_000;
let desde = 0; // cuándo se empezó a escribir esta cuenta
let ultimaTecla = 0;
let cobrando = false;
let luz = false;

/** La cuenta escrita ahora; total 0 = no hay. */
export const cuenta = () => ({ total: cobrando ? 0 : totalExpresion(expresion), desde, ultimaTecla, ahora: Date.now() });

/** Mientras se espera que el cliente yapee, el celular no se apaga (hasta 3 minutos). */
function cuidarLuz() {
  const encender = expresion !== '' && Date.now() - ultimaTecla < TRES_MINUTOS;
  if (encender === luz) return;
  luz = encender;
  nativo.pantallaEncendida(luz);
}

/** Se llama cada vez que cambia lo escrito. */
function cuentaTocada() {
  ultimaTecla = Date.now();
  if (expresion === '') desde = 0;
  else if (!desde) desde = ultimaTecla;
  cuidarLuz();
}

/** Mientras se guarda un cobro, ni otro toque ni un Yape que llega pueden cobrar lo mismo otra vez. */
async function enCobro(hacer) {
  if (cobrando) return;
  cobrando = true;
  try {
    await hacer();
  } finally {
    cobrando = false;
    redibujar();
  }
}

const VEINTE_SEGUNDOS = 20_000;

/** La línea morada. Si el Yape demora en salir, se vuelve un botón para anotarlo a mano. */
function pistaHTML() {
  const demora = totalExpresion(expresion) > 0 && Date.now() - ultimaTecla > VEINTE_SEGUNDOS;
  return demora
    ? `<button type="button" class="pista-yape" data-accion="sin-aviso">${ICONOS.yape}<span>¿Te yapeó y no salió aquí?</span></button>`
    : `<p class="pista-yape">${ICONOS.yape}<span>Si te yapea, se cobra solo</span></p>`;
}

function pintarPista() {
  const region = document.querySelector('#pantalla [data-region="pista"]');
  if (region && Boolean(region.querySelector('button')) !== pistaHTML().startsWith('<button')) region.innerHTML = pistaHTML();
}

/** ¿Ya llegó el Yape de esta cuenta? Entonces queda cobrada, sin tocar nada. */
export async function revisarCuenta() {
  cuidarLuz();
  pintarPista();
  const hoja = hojaAbierta();
  if (cobrando || (hoja && !hoja.deCuenta)) return;
  const evento = yapeDeLaCuenta(estado.yapes, cuenta());
  if (evento) await cobrarConYape(evento);
}

/** evento: el Yape que llegó, o null si el vendedor lo vio en su Yape pero no salió el aviso. */
export const cobrarConYape = (evento) =>
  enCobro(async () => {
    const monto = totalExpresion(expresion);
    const detalle = vendidos();
    await cerrarHoja();
    const { venta, recuperar } = await vaciarY(() => cobrarYape({ eventoId: evento?.id ?? null, monto, items: detalle }));
    const deshacer = async () => {
      await deshacerCobro(venta.id);
      recuperar(); // la cuenta vuelve a empezar: ese Yape ya no la cobra solo
    };
    if (!evento) {
      aviso(`Venta de ${formatearSoles(monto)} por Yape guardada`, { deshacer });
      return;
    }
    mostrarListo({
      titulo: '¡Pagado!',
      monto: evento.monto,
      tono: 'yape',
      contenido: `<p class="listo-quien">${escapar(evento.nombre || 'Sin nombre')}</p>${evento.codigo ? codigoHTML(evento.codigo) : ''}`,
      deshacer,
      seVaSolo: true,
    });
  });


function sumarTermino(monto, nombre, productoId) {
  const termino = textoTeclado(monto);
  if (expresion === '' || expresion.endsWith('+')) expresion += termino;
  else expresion = `${expresion.replace(/\.$/, '')}+${termino}`;
  if (nombre) items.push({ nombre, precio: monto, productoId });
  ultimoTocado = Boolean(nombre);
  cuentaTocada();
}

/** Desde Precios: suma un producto a la cuenta que se está armando. */
export const agregarAlTotal = sumarTermino;

/** Suma un producto (tocado, leído o dicho). Devuelve cómo deshacerlo, o null si falta preguntar cuánto. */
function agregarProducto(producto, cuanto) {
  const cobro = cobroDe(producto, cuanto);
  if (!cobro) return null;
  const antes = expresion;
  const yaEstaban = items.length;
  for (let n = 0; n < cobro.veces; n += 1) sumarTermino(cobro.monto, cobro.nombre, producto.id);
  const nuevos = items.slice(yaEstaban);
  const despues = expresion;
  actualizar();
  return () => {
    if (!expresion.startsWith(despues)) return; // esa cuenta ya se cobró
    const resto = expresion.slice(despues.length);
    expresion = antes ? antes + resto : resto.replace(/^\+/, '');
    items = items.filter((item) => !nuevos.includes(item));
    cuentaTocada();
    actualizar();
  };
}

const cuantosHay = (producto) => items.filter((item) => item.productoId === producto.id).length;

/** Saca de la cuenta el último de ese producto. */
function quitarProducto(producto) {
  const i = items.findLastIndex((item) => item.productoId === producto.id);
  if (i < 0) return;
  const [item] = items.splice(i, 1);
  const terminos = expresion.split('+');
  terminos.splice(terminos.findLastIndex((t) => totalExpresion(t) === item.precio), 1);
  expresion = terminos.join('+');
  cuentaTocada();
  actualizar();
}

/** Una tecla. Borrar después de tocar un producto lo quita entero. */
function teclear(tecla) {
  const ultimo = items.at(-1);
  if (tecla === '⌫' && ultimoTocado && ultimo && totalExpresion(expresion.split('+').at(-1)) === ultimo.precio) {
    items.pop();
    expresion = quitarTermino(expresion);
  } else {
    expresion = manejarTecla(expresion, tecla);
    ultimoTocado = false;
  }
  if (tecla === 'C') items = [];
  cuentaTocada();
  actualizar();
}

/** La cuenta por renglones: productos (agrupados) y montos escritos a mano. */
function renglones() {
  const pendientes = [...items];
  const lista = [];
  for (const texto of expresion.split('+').filter((t) => t !== '')) {
    const valor = totalExpresion(texto);
    const i = pendientes.findIndex((item) => item.precio === valor);
    const item = i >= 0 ? pendientes.splice(i, 1)[0] : null;
    const igual = item && lista.find((r) => r.productoId === item.productoId && r.nombre === item.nombre && r.precio === item.precio);
    if (igual) igual.cantidad += 1;
    else lista.push({ nombre: item?.nombre ?? null, precio: valor, productoId: item?.productoId ?? null, cantidad: 1 });
  }
  return lista;
}

const vendidos = () => renglones().filter((r) => r.nombre);

function boletaHTML() {
  const total = totalExpresion(expresion);
  const lista = renglones();
  const detalle =
    lista.length > 1 || lista[0]?.nombre
      ? `<ul class="boleta-lista">${lista
          .map(
            (r) => `<li><span>${escapar(r.nombre ?? 'Monto')}${r.cantidad > 1 ? ` ×${r.cantidad}` : ''}</span><span>${cifra(r.precio * r.cantidad)}</span></li>`,
          )
          .join('')}</ul>`
      : '';
  return `${detalle}${expresion === '' ? '<p class="boleta-ayuda">¿Cuánto es?</p>' : ''}${montoGrande(total, 'monto-boleta')}`;
}

/** Se ve siempre lo último que se agregó; si hay más arriba, el borde se desvanece. */
function acomodarLista() {
  const lista = document.querySelector('#pantalla .boleta-lista');
  if (!lista) return;
  lista.classList.toggle('hay-mas', lista.scrollHeight > lista.clientHeight + 12);
  lista.scrollTop = lista.scrollHeight;
}

/** Cambia solo la boleta y los botones de pago (el teclado no se vuelve a dibujar). */
function actualizar() {
  const raiz = document.querySelector('#pantalla .vender');
  if (!raiz) return;
  const boleta = raiz.querySelector('[data-region="boleta"]');
  boleta.innerHTML = boletaHTML();
  acomodarLista();
  pintarPista();
  const hay = totalExpresion(expresion) > 0;
  raiz.querySelectorAll('.cobrar .boton-color').forEach((boton) => {
    boton.disabled = !hay;
  });
}

/** Dos maneras de llenar la cuenta sin buscar ni teclear. */
function ayudasHTML() {
  const boton = (accion, icono, texto) => `<button type="button" class="ayuda" data-accion="${accion}">${icono}<span>${texto}</span></button>`;
  const lista = [
    hayCamara() && boton('leer-codigo', ICONOS.codigo, '<span class="leer">Leer </span>código'),
    nativo.puedeEscuchar() && boton('hablar', ICONOS.microfono, 'Hablar'),
  ].filter(Boolean);
  return lista.length ? `<div class="ayudas">${lista.join('')}</div>` : '';
}

function render() {
  const activo = totalExpresion(expresion) > 0;
  // Con el aviso de Yape encendido, Yape no necesita botón: se cobra solo.
  const solo = nativo.estadoVerificador().activo;
  const rapidos = masVendidos(estado.productos, CUANTOS_RAPIDOS);
  const pago = (metodo, texto) =>
    botonGrande({ accion: 'pagar', texto, tono: metodo, icono: ICONOS[metodo], datos: `data-metodo="${metodo}"`, activo });
  return `
    <section class="vender">
      <div class="boleta" data-region="boleta" aria-live="polite">${boletaHTML()}</div>
      <div class="mostrador" aria-label="Lo que más vendes">
        ${rapidos.map((p) => articuloHTML(p, 'producto-rapido')).join('')}
        <button type="button" class="articulo articulo-nuevo${rapidos.length ? '' : ' solo'}" data-accion="ir" data-ruta="#/vender/elegir">
          <span class="articulo-mas">${ICONOS.mas}</span><span class="articulo-nombre">${rapidos.length ? 'Agregar' : 'Elige lo que vendes y cóbralo con un toque'}</span></button>
      </div>
      ${ayudasHTML()}
      ${tecladoHTML({ conMas: true })}
      ${solo ? `<div data-region="pista">${pistaHTML()}</div>` : ''}
      <div class="cobrar botones-color cuantos-${solo ? 2 : 3}" role="group" aria-label="Cómo pagó">
        ${pago('efectivo', 'Efectivo')}${solo ? '' : pago('yape', 'Yape')}${pago('fiado', 'Fiado')}
      </div>
    </section>`;
}

/** Limpia la cuenta, hace la venta y devuelve cómo recuperar la cuenta si se deshace. */
async function vaciarY(hacer) {
  const antes = { expresion, items };
  const recuperar = () => {
    if (expresion === '') {
      ({ expresion, items } = antes);
      desde = 0;
      cuentaTocada();
      redibujar();
    }
  };
  expresion = '';
  items = [];
  cuentaTocada();
  try {
    return { venta: await hacer(), recuperar };
  } catch (error) {
    recuperar();
    throw error;
  }
}

const guardarEfectivo = (total, pagaCon) =>
  enCobro(async () => {
    const detalle = vendidos();
    await cerrarHoja();
    const { venta, recuperar } = await vaciarY(() => registrarVenta({ monto: total, metodo: 'efectivo', pagaCon, items: detalle }));
    const deshacer = async () => {
      await anularVenta(venta.id);
      recuperar();
    };
    const vuelto = calcularVuelto(total, pagaCon);
    if (vuelto > 0) mostrarListo({ titulo: 'Dale de vuelto', monto: vuelto, tono: 'efectivo', deshacer });
    else aviso(`Venta de ${formatearSoles(total)} guardada`, { deshacer });
  });

function cobrarEfectivo(total) {
  abrirHoja({
    deCuenta: true,
    render: () => `
      <h2 class="hoja-titulo">¿Con cuánto te paga?</h2>
      <p class="hoja-pregunta">Son ${formatearSoles(total)}</p>
      ${botonGrande({ accion: 'paga-con', texto: 'Paga justo', tono: 'efectivo', icono: ICONOS.listo, datos: `data-monto="${total}"` })}
      <div class="billetes">${opcionesPagaCon(total)
        .map((v) => `<button type="button" class="billete billete-${v / 100}" data-accion="paga-con" data-monto="${v}" aria-label="Paga con ${v / 100} soles"><span>${v / 100}</span></button>`)
        .join('')}</div>
      <button type="button" class="boton-texto" data-accion="otro-monto">Me da otro monto</button>`,
    acciones: {
      'paga-con': (el) => guardarEfectivo(total, Number(el.dataset.monto)),
      'otro-monto'() {
        pedirMonto({
          deCuenta: true,
          titulo: '¿Cuánto te da?',
          pregunta: `Son ${formatearSoles(total)}`,
          extraHTML: (m) => (m > 0 && m < total ? `<p class="linea-alerta">Faltan ${formatearSoles(total - m)}</p>` : ''),
          botones: (m) => [{ id: 'si', texto: m >= total ? `Vuelto: ${formatearSoles(m - total)}` : 'Cobrar', tono: 'efectivo', activo: m >= total }],
          alElegir: (_id, monto) => guardarEfectivo(total, monto),
        });
      },
    },
  });
}

/** Si el aviso no salió, está apagado o no hay (iPhone, computadora), el Yape se mira a mano. */
function yapeAMano(total) {
  const { disponible, activo } = nativo.estadoVerificador();
  abrirHoja({
    deCuenta: true,
    render: () => `
      <h2 class="hoja-titulo">${activo ? '¿Te yapeó?' : 'Que te yapee'}</h2>${montoGrande(total, 'tinta-yape')}
      <p class="hoja-pregunta">Míralo en <strong>tu</strong> celular, no en el del cliente.</p>
      ${botonGrande({ accion: 'ya-llego', texto: 'Sí, ya me llegó', tono: 'yape', icono: ICONOS.listo })}
      ${disponible && !activo ? '<button type="button" class="boton-texto" data-accion="activar-verificador">Quiero que se cobre solo</button>' : ''}`,
    acciones: {
      'ya-llego': () => cobrarConYape(null),
      'activar-verificador': () => nativo.activarVerificador(),
    },
  });
}

const TECLAS_FISICAS = { Backspace: '⌫', Delete: 'C', Escape: 'C', ',': '.', '.': '.', '+': '+' };

export default {
  id: 'vender',
  render,
  alPintar: acomodarLista,
  acciones: {
    'sin-aviso': () => yapeAMano(totalExpresion(expresion)),
    tecla(el) {
      vibrar();
      teclear(el.dataset.tecla);
    },
    'producto-rapido'(el) {
      const producto = estado.productos.find((p) => p.id === el.dataset.id);
      if (!producto) return;
      vibrar();
      if (agregarProducto(producto)) return;
      calculadoraGranel(producto, {
        alElegir: async (monto, nombre) => {
          await cerrarHoja();
          sumarTermino(monto, nombre, producto.id);
          actualizar();
        },
      });
    },
    'leer-codigo': () => leerCodigos({ agregar: agregarProducto, quitar: quitarProducto, cuantos: cuantosHay, total: () => totalExpresion(expresion) }),
    hablar() {
      // Sin esperar: mientras se escucha, los demás botones siguen vivos.
      venderHablando({ agregar: agregarProducto }).catch((error) => {
        console.error(error);
        aviso('No se pudo escuchar. Prueba otra vez.');
      });
    },
    pagar(el) {
      const total = totalExpresion(expresion);
      if (total <= 0) return;
      const metodo = el.dataset.metodo;
      if (metodo === 'efectivo') cobrarEfectivo(total);
      else if (metodo === 'yape') yapeAMano(total);
      else {
        elegirCliente({
          modo: 'fiar',
          monto: total,
          alElegir: (cliente) => enCobro(async () => {
            const detalle = vendidos();
            await cerrarHoja();
            const { venta, recuperar } = await vaciarY(() =>
              registrarVenta({ monto: total, metodo: 'fiado', clienteId: cliente.id, items: detalle }),
            );
            aviso(`${cliente.nombre} te debe ${formatearSoles(total)} más`, {
              deshacer: async () => {
                await anularVenta(venta.id);
                recuperar();
              },
            });
          }),
        });
      }
    },
  },
  /** Teclado de la computadora o de una tablet con teclado. */
  teclaFisica(ev) {
    const tecla = /^\d$/.test(ev.key) ? ev.key : TECLAS_FISICAS[ev.key];
    if (!tecla) return false;
    teclear(tecla);
    return true;
  },
};
