// Caja: cómo va el día y cuánta plata debe haber. No se abre: se abre sola con la primera venta.
import { estado, cambiarCajaInicial, agregarGasto, anularGasto, anularVenta, anularMovimiento, cerrarTurno, resumenActual } from '../datos/estado.js';
import { formatearSoles } from '../logica/dinero.js';
import { resultadoCuadre, opcionesDejar, lineaDelDia } from '../logica/caja.js';
import { yapesSinConfirmar } from '../logica/yape.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, aviso, confirmar, pedirMonto, montoGrande, botonGrande, cifra } from '../ui/componentes.js';
import { hora, cuando } from '../ui/formato.js';
import * as nativo from '../nativo.js';

const MOTIVOS = ['Proveedor', 'Bolsas', 'Pasaje', 'Otra cosa'];
const nombreCliente = (id) => estado.clientes.find((c) => c.id === id)?.nombre ?? 'Cliente';

function textoResultado(resultado, diferencia) {
  if (resultado === 'cuadra') return '¡Cuadra!';
  return `${resultado === 'falta' ? 'Falta' : 'Sobra'} ${formatearSoles(Math.abs(diferencia))}`;
}

// ---------- Lo que pasó hoy ----------

const nombreItems = (items) => items.map((i) => (i.cantidad > 1 ? `${i.nombre} ×${i.cantidad}` : i.nombre)).join(', ');

/** Cada renglón del día: { titulo, tono, icono, signo, borrado }. */
function describir({ tipo, registro: r }, sinConfirmar) {
  if (tipo === 'gasto') return { titulo: r.motivo, tono: 'alerta', icono: ICONOS.sale, signo: '−', borrado: r.anulado };
  if (tipo === 'abono') return { titulo: `${nombreCliente(r.clienteId)} pagó`, tono: r.metodo, icono: ICONOS[r.metodo], borrado: r.anulado };
  if (tipo === 'fiado') return { titulo: nombreCliente(r.clienteId), tono: 'fiado', icono: ICONOS.fiado, borrado: r.anulado };
  const yape = r.yapeId ? estado.yapes.find((e) => e.id === r.yapeId) : null;
  let titulo = r.items?.length ? nombreItems(r.items) : 'Venta';
  if (r.metodo === 'fiado') titulo = nombreCliente(r.clienteId);
  else if (yape?.nombre && !r.items?.length) titulo = yape.nombre;
  return { titulo, tono: r.metodo, icono: ICONOS[r.metodo], borrado: r.anulada, nota: sinConfirmar.includes(r) ? 'No llegó el aviso' : '' };
}

function filaDia(linea, sinConfirmar) {
  const d = describir(linea, sinConfirmar);
  return `<li class="${d.borrado ? 'anulado' : ''}"><button type="button" class="fila" data-accion="ver-linea" data-tipo="${linea.tipo}" data-id="${escapar(linea.registro.id)}" ${d.borrado ? 'disabled' : ''}>
    <span class="sello tono-${d.tono}">${d.icono}</span>
    <span class="fila-principal"><span class="fila-titulo">${escapar(d.titulo)}</span><span class="fila-detalle${d.nota ? ' tinta-alerta' : ''}">${d.nota ? `${d.nota}, ` : ''}${hora(linea.at)}</span></span>
    <span class="fila-monto">${d.signo ?? ''}${cifra(linea.registro.monto)}</span></button></li>`;
}

const parte = (metodo, texto, monto) =>
  `<div class="parte tono-${metodo}">${ICONOS[metodo]}<span class="parte-texto">${texto}</span><strong>${cifra(monto)}</strong></div>`;

function diasHTML() {
  const cerrados = estado.turnos
    .filter((t) => t.cerradoEn)
    .sort((a, b) => b.abiertoEn - a.abiertoEn)
    .slice(0, 14);
  if (!cerrados.length) return '';
  return `<details class="plegado"><summary>Días anteriores</summary><ul class="lista">${cerrados
    .map((t) => {
      const r = t.resumen ?? {};
      const vendido = (r.ventasEfectivo ?? 0) + (r.ventasYape ?? 0) + (r.ventasFiado ?? 0);
      return `<li><div class="fila"><span class="fila-principal"><span class="fila-titulo">Vendiste ${formatearSoles(vendido)}</span><span class="fila-detalle">${t.automatico ? cuando(t.abiertoEn) : `Cerraste ${cuando(t.cerradoEn)}`}</span></span>
        ${t.resultado ? `<span class="fila-monto resultado-${t.resultado}">${textoResultado(t.resultado, t.diferencia)}</span>` : '<span class="fila-detalle">Sin contar</span>'}</div></li>`;
    })
    .join('')}</ul></details>`;
}

function render() {
  const r = resumenActual();
  const vendido = r.ventasEfectivo + r.ventasYape + r.ventasFiado;
  const vigila = nativo.estadoVerificador().activo;
  const sinConfirmar = vigila ? yapesSinConfirmar(estado.ventas) : [];
  const dia = estado.turno ? lineaDelDia(estado.turno.id, estado) : [];
  const renglon = (texto, monto, signo = '') => `<dt>${texto}</dt><dd>${signo}${formatearSoles(monto)}</dd>`;
  return `
    <section class="caja">
      <div class="hoy">
        <p class="etiqueta">Hoy vendiste</p>${montoGrande(vendido)}
        <div class="partes">${parte('efectivo', 'Efectivo', r.ventasEfectivo)}${parte('yape', 'Yape', r.ventasYape)}${parte('fiado', 'Fiado', r.ventasFiado)}</div>
      </div>
      <details class="cajon">
        <summary><span class="etiqueta">En tu caja debe haber</span><strong>${formatearSoles(r.esperado)}</strong></summary>
        <dl class="cuenta">
          ${renglon('Empezaste con', r.cajaInicial)}
          ${renglon('Ventas en efectivo', r.ventasEfectivo, '+ ')}
          ${r.abonosEfectivo ? renglon('Te pagaron fiados', r.abonosEfectivo, '+ ') : ''}
          ${r.gastos ? renglon('Sacaste', r.gastos, '− ') : ''}
        </dl>
        <button type="button" class="boton-texto" data-accion="cambiar-inicial">Empecé con otro monto</button>
      </details>
      <div class="botones-color cuantos-2">
        ${botonGrande({ accion: 'sacar-plata', texto: 'Saqué plata', tono: 'claro', icono: ICONOS.sale })}
        ${botonGrande({ accion: 'cerrar-dia', texto: 'Cerrar el día', tono: 'tinta', icono: ICONOS.luna, activo: Boolean(estado.turno) })}
      </div>
      ${
        sinConfirmar.length
          ? `<p class="linea-alerta">${sinConfirmar.length === 1 ? 'Una venta por Yape no tiene aviso' : `${sinConfirmar.length} ventas por Yape no tienen aviso`}. Está marcado abajo: revisa si te llegó.</p>`
          : ''
      }
      <h2 class="titulo-seccion">Lo de hoy</h2>
      ${dia.length ? `<ul class="lista">${dia.map((x) => filaDia(x, sinConfirmar)).join('')}</ul>` : '<p class="hoja-nota">Todavía no vendes nada hoy.</p>'}
      ${diasHTML()}
    </section>`;
}

// ---------- Hojas ----------

function cambiarInicial() {
  pedirMonto({
    titulo: '¿Con cuánta plata empezaste?',
    pregunta: 'La que tenías en la caja para dar vuelto.',
    inicial: resumenActual().cajaInicial,
    permiteCero: true,
    botones: () => [{ id: 'si', texto: 'Guardar', tono: 'tinta' }],
    alElegir: async (_id, monto) => {
      await cerrarHoja();
      await cambiarCajaInicial(monto);
    },
  });
}

function sacarPlata() {
  pedirMonto({
    titulo: '¿Cuánta plata sacaste?',
    pregunta: 'Escribe cuánto y toca para qué.',
    botones: () => MOTIVOS.map((m) => ({ id: m, texto: m, tono: 'claro' })),
    alElegir: async (motivo, monto) => {
      await cerrarHoja();
      const gasto = await agregarGasto(monto, motivo);
      aviso(`Sacaste ${formatearSoles(monto)}`, { deshacer: () => anularGasto(gasto.id) });
    },
  });
}

function verLinea(tipo, id) {
  const lista = { venta: estado.ventas, gasto: estado.gastos }[tipo] ?? estado.movimientos;
  const r = lista.find((x) => x.id === id);
  if (!r) return;
  const detalle = [];
  if (tipo === 'venta') {
    if (r.items?.length) detalle.push(nombreItems(r.items));
    if (r.pagaCon > r.monto) detalle.push(`Pagó con ${formatearSoles(r.pagaCon)} y le diste ${formatearSoles(r.pagaCon - r.monto)} de vuelto`);
    const yape = r.yapeId ? estado.yapes.find((e) => e.id === r.yapeId) : null;
    if (yape) detalle.push(`Yape de ${yape.nombre || 'alguien'}${yape.codigo ? `, código ${yape.codigo}` : ''}`);
  }
  if (r.vendedor) detalle.push(`Atendió ${r.vendedor}`);
  const esYape = tipo === 'venta' && r.yapeId;
  confirmar({
    titulo: formatearSoles(r.monto),
    texto: [...detalle, `A las ${hora(r.at)}`].join('. '),
    si: esYape ? 'No es venta, quitarlo' : 'Me equivoqué, borrarlo',
    peligro: true,
    alConfirmar: async () => {
      await cerrarHoja();
      if (tipo === 'venta') await anularVenta(id);
      else if (tipo === 'gasto') await anularGasto(id);
      else await anularMovimiento(id);
      aviso('Borrado');
    },
  });
}

/** Dos pasos: cuánta plata hay, y cuánta se queda para mañana. */
function cerrarDia() {
  const { esperado } = resumenActual();
  const comparar = (contado) => resultadoCuadre(esperado, contado);
  pedirMonto({
    titulo: 'Cuenta la plata de tu caja',
    pregunta: `Debe haber ${formatearSoles(esperado)}`,
    permiteCero: true,
    extraHTML(m, s) {
      const { diferencia, estado: resultado } = comparar(m);
      return `<p class="resultado resultado-${resultado}" role="status">${s.tocado ? textoResultado(resultado, diferencia) : '&nbsp;'}</p>`;
    },
    botones: () => [{ id: 'si', texto: 'Seguir', tono: 'tinta' }],
    alElegir: (_id, contado) => preguntarDejar(contado, comparar(contado)),
  });
}

function preguntarDejar(contado, { diferencia, estado: resultado }) {
  const cerrar = async (deja) => {
    await cerrarHoja();
    const turno = await cerrarTurno({ contado, deja });
    const r = turno.resumen;
    abrirHoja({
      render: () => `
        <div class="listo tono-${resultado === 'falta' ? 'alerta' : 'efectivo'}">
          <span class="listo-marca">${ICONOS.luna}</span>
          <h2 class="listo-titulo">Día cerrado</h2>
          <p class="resultado">${textoResultado(resultado, diferencia)}</p>
          <p>Vendiste ${formatearSoles(r.ventasEfectivo + r.ventasYape + r.ventasFiado)}. Mañana empiezas con ${formatearSoles(deja)}.</p>
        </div>
        ${botonGrande({ accion: 'cerrar-hoja', texto: 'Hasta mañana', tono: 'tinta' })}`,
    });
  };
  if (contado === 0) {
    cerrar(0);
    return;
  }
  const ficha = (monto, texto) => `<button type="button" class="ficha ficha-grande" data-accion="dejar" data-monto="${monto}">${texto}</button>`;
  abrirHoja({
    render: () => `
      <p class="resultado resultado-${resultado} resultado-grande">${textoResultado(resultado, diferencia)}</p>
      <h2 class="hoja-titulo">¿Cuánto dejas en la caja para mañana?</h2>
      <p class="hoja-pregunta">Lo demás te lo llevas.</p>
      <div class="fichas">${opcionesDejar(contado).map((m) => ficha(m, `S/ ${m / 100}`)).join('')}${ficha(contado, `Todo: ${formatearSoles(contado)}`)}${ficha(0, 'Nada')}</div>
      <button type="button" class="boton-texto" data-accion="dejar-otro">Otro monto</button>`,
    acciones: {
      dejar: (el) => cerrar(Number(el.dataset.monto)),
      'dejar-otro'() {
        pedirMonto({
          titulo: '¿Cuánto dejas para mañana?',
          pregunta: `Tienes ${formatearSoles(contado)}`,
          botones: (m) => [{ id: 'si', texto: 'Cerrar el día', tono: 'tinta', icono: ICONOS.luna, activo: m <= contado }],
          alElegir: (_id, m) => cerrar(m),
        });
      },
    },
  });
}

export default {
  id: 'caja',
  render,
  acciones: {
    'cambiar-inicial': cambiarInicial,
    'sacar-plata': sacarPlata,
    'cerrar-dia': cerrarDia,
    'ver-linea': (el) => verLinea(el.dataset.tipo, el.dataset.id),
  },
};
