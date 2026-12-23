// La hoja del cuaderno de un cliente: cuánto debe, fiarle más, anotar que pagó y recordarle.
import { estado, alCambiar, guardarCliente, fiar, abonar, yapePagoFiado, anularMovimiento, anularVenta } from '../datos/estado.js';
import { saldoCliente, validarAbono, validarCliente, normalizarCelular, celularLegible, textoRecordatorio, linkWhatsApp } from '../logica/fiados.js';
import { formatearSoles } from '../logica/dinero.js';
import { yapesDelFiado, yapeDelFiado } from '../logica/yape.js';
import * as nativo from '../nativo.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { abrirHoja, refrescarHoja, cerrarHoja, aviso, confirmar, hojaAbierta, mostrarListo, codigoHTML, pedirMonto, montoGrande, botonGrande, cifra, enfocar } from '../ui/componentes.js';
import { fechaCorta, cuando } from '../ui/formato.js';

let clienteId = null;
const clienteActual = () => estado.clientes.find((c) => c.id === clienteId);
const saldoDe = (cliente) => saldoCliente(cliente.id, estado.movimientos);

/** Crear o cambiar un cliente. alGuardar(cliente) se llama al terminar. */
export function formularioCliente(cliente = null, { alGuardar = null } = {}) {
  abrirHoja({
    estado: { nombre: cliente?.nombre ?? '', celular: celularLegible(cliente?.celular ?? ''), error: '' },
    render: (s) => `
      <h2 class="hoja-titulo">${cliente ? 'Cambiar datos' : '¿Quién es?'}</h2>
      <form class="formulario" data-enviar="guardar-cliente" novalidate>
        <label class="campo"><span class="campo-etiqueta">Nombre</span>
          <input id="cliente-nombre" class="entrada" data-entrada="nombre" value="${escapar(s.nombre)}" placeholder="Señora Rosa" maxlength="40" autocomplete="off" autocapitalize="words"></label>
        ${
          cliente
            ? `<label class="campo"><span class="campo-etiqueta">Celular</span>
          <input class="entrada" data-entrada="celular" value="${escapar(s.celular)}" inputmode="tel" maxlength="15" placeholder="987 654 321" autocomplete="off"></label>`
            : ''
        }
        <p class="campo-error" role="alert">${escapar(s.error)}</p>
        <button type="submit" class="boton-color tono-tinta"><span>Guardar</span></button>
      </form>`,
    entradas: {
      nombre(el, _ev, hoja) {
        hoja.estado.nombre = el.value;
      },
      celular(el, _ev, hoja) {
        hoja.estado.celular = el.value;
      },
    },
    acciones: {
      async 'guardar-cliente'(_el, _ev, hoja) {
        const s = hoja.estado;
        s.error = validarCliente(s, estado.clientes, cliente?.id ?? null) ?? '';
        if (s.error) {
          refrescarHoja();
          return;
        }
        const datos = { nombre: s.nombre.trim(), celular: s.celular.trim() };
        if (cliente) datos.id = cliente.id;
        const guardado = await guardarCliente(datos);
        await cerrarHoja();
        alGuardar?.(guardado);
      },
    },
  });
  if (!cliente) enfocar('#cliente-nombre');
}

function filaCuaderno(m) {
  const texto = m.tipo === 'fiado' ? m.nota || 'Fiado' : `Pagó${m.metodo === 'yape' ? ' por Yape' : ''}`;
  return `<li class="renglon${m.anulado ? ' anulado' : ''}">
    <button type="button" data-accion="ver-movimiento" data-id="${escapar(m.id)}" ${m.anulado ? 'disabled' : ''}>
      <span class="renglon-fecha">${fechaCorta(m.at)}</span>
      <span class="renglon-texto">${escapar(texto)}</span>
      <span class="renglon-monto ${m.tipo === 'fiado' ? 'tinta-fiado' : 'tinta-efectivo'}">${m.tipo === 'fiado' ? '+' : '−'} ${cifra(m.monto)}</span>
    </button></li>`;
}

const enlaceRecordar = (cliente) =>
  linkWhatsApp(
    normalizarCelular(cliente.celular),
    textoRecordatorio({ tienda: estado.ajustes.tienda, nombre: cliente.nombre, saldo: saldoDe(cliente), yape: estado.ajustes.yape }),
  );

function render(id) {
  clienteId = id;
  const cliente = clienteActual();
  if (!cliente) return '<section class="fiados"><div class="vacio"><h1>No está en tu cuaderno</h1></div></section>';
  const saldo = saldoDe(cliente);
  const movimientos = estado.movimientos.filter((m) => m.clienteId === cliente.id).sort((a, b) => b.at - a.at);
  let recordar = '';
  if (saldo > 0) {
    recordar = normalizarCelular(cliente.celular)
      ? `<a class="boton-borde" href="${escapar(enlaceRecordar(cliente))}" target="_blank" rel="noopener">${ICONOS.whatsapp}<span>Recordarle por WhatsApp</span></a>`
      : `<button type="button" class="boton-borde" data-accion="pedir-celular">${ICONOS.whatsapp}<span>Recordarle por WhatsApp</span></button>`;
  }
  return `
    <section class="fiados">
      <div class="cuaderno">
        <div class="cuaderno-cabeza">
          <p class="etiqueta">${saldo > 0 ? 'Te debe' : 'Está al día'}</p>${saldo > 0 ? montoGrande(saldo, 'tinta-fiado') : ''}
          <div class="botones-color cuantos-2">
            ${botonGrande({ accion: 'fiar', texto: 'Fiarle más', tono: 'fiado', icono: ICONOS.fiado })}
            ${botonGrande({ accion: 'pago', texto: 'Pagó', tono: 'efectivo', icono: ICONOS.efectivo, activo: saldo > 0 })}
          </div>
        </div>
        <ul class="renglones">${movimientos.map(filaCuaderno).join('') || '<li class="renglon lista-vacia">Todavía no hay nada anotado.</li>'}</ul>
      </div>
      ${recordar}
      <button type="button" class="boton-texto" data-accion="editar-cliente">Cambiar nombre o celular</button>
    </section>`;
}

function fiarMas(cliente) {
  pedirMonto({
    titulo: `¿Cuánto le fías a ${cliente.nombre}?`,
    botones: () => [{ id: 'si', texto: 'Anotar fiado', tono: 'fiado', icono: ICONOS.fiado }],
    alElegir: async (_id, monto) => {
      await cerrarHoja();
      const movimiento = await fiar(cliente.id, monto);
      aviso(`${cliente.nombre} te debe ${formatearSoles(monto)} más`, { deshacer: () => anularMovimiento(movimiento.id) });
    },
  });
}

/**
 * Sale escrito lo que debe: si pagó todo en efectivo, es un solo toque. Si paga por Yape, ninguno:
 * el Yape que llega con ese monto, o de esa persona, se anota solo.
 */
function anotarPago(cliente) {
  const saldo = saldoDe(cliente);
  const vigila = nativo.estadoVerificador().activo;
  const desde = Date.now();
  let monto = saldo;
  let guardando = false;

  const guardar = async (hacer, avisarListo) => {
    if (guardando) return;
    guardando = true;
    await cerrarHoja();
    const pago = await hacer();
    if (pago) avisarListo(pago, () => anularMovimiento(pago.id));
  };
  const aMano = (metodo) =>
    guardar(
      () => abonar(cliente.id, monto, metodo),
      (_pago, deshacer) => aviso(`${cliente.nombre} pagó ${formatearSoles(monto)}`, { deshacer }),
    );
  const conYape = (evento) =>
    guardar(
      () => yapePagoFiado(evento.id, cliente.id),
      (_pago, deshacer) =>
        mostrarListo({
          titulo: `${cliente.nombre} pagó`,
          monto: evento.monto,
          tono: 'yape',
          contenido: `<p class="listo-quien">${escapar(evento.nombre || 'Sin nombre')}</p>${evento.codigo ? codigoHTML(evento.codigo) : ''}`,
          deshacer,
          seVaSolo: true,
        }),
    );

  const llegados = () => (vigila ? yapesDelFiado(estado.yapes, { saldo, ahora: Date.now() }).slice(0, 2) : []);
  const yapesHTML = () => {
    const lista = llegados();
    if (!lista.length) return `<p class="pista-yape">${ICONOS.yape}<span>Si te yapea, se anota solo</span></p>`;
    return `<div class="yapes-llegados"><p>¿Ya te yapeó? Toca su Yape</p>${lista
      .map(
        (e) => `<button type="button" data-accion="es-este-yape" data-id="${escapar(e.id)}"><span>${escapar(e.nombre || 'Sin nombre')}</span><strong>${formatearSoles(e.monto)}</strong></button>`,
      )
      .join('')}</div>`;
  };

  const dejarDeMirar = alCambiar(() => {
    if (guardando || hojaAbierta() !== hoja) return;
    const evento = vigila && yapeDelFiado(estado.yapes, { monto, saldo, nombreYape: cliente.nombreYape, desde });
    if (evento) conYape(evento);
    else refrescarHoja();
  });
  const hoja = pedirMonto({
    titulo: `¿Cuánto te pagó ${cliente.nombre}?`,
    pregunta: `Debe ${formatearSoles(saldo)}`,
    inicial: saldo,
    extraHTML(m) {
      monto = m;
      if (m > saldo) return `<p class="linea-alerta">${escapar(validarAbono(saldo, m))}</p>`;
      return vigila ? yapesHTML() : '';
    },
    botones: (m) => [
      { id: 'efectivo', texto: vigila ? 'Pagó en efectivo' : 'Efectivo', tono: 'efectivo', icono: ICONOS.efectivo, activo: m <= saldo },
      ...(vigila ? [] : [{ id: 'yape', texto: 'Yape', tono: 'yape', icono: ICONOS.yape, activo: m <= saldo }]),
    ],
    pieHTML: vigila ? '<button type="button" class="boton-texto" data-accion="sin-aviso">Me yapeó y no salió aquí</button>' : '',
    acciones: {
      'es-este-yape'(el) {
        const evento = llegados().find((e) => e.id === el.dataset.id);
        if (evento) return conYape(evento);
      },
      'sin-aviso': () => (monto > 0 && monto <= saldo ? aMano('yape') : undefined),
    },
    alCerrar: dejarDeMirar,
    alElegir: (metodo) => aMano(metodo),
  });
}

function pedirCelular(cliente) {
  abrirHoja({
    estado: { celular: '', error: '', listo: false },
    render: (s) =>
      s.listo
        ? `<h2 class="hoja-titulo">Listo</h2><p class="hoja-pregunta">El mensaje ya va escrito, solo tienes que enviarlo.</p>
           <a class="boton-color tono-efectivo" href="${escapar(enlaceRecordar(cliente))}" target="_blank" rel="noopener">${ICONOS.whatsapp}<span>Abrir WhatsApp</span></a>`
        : `<h2 class="hoja-titulo">¿Cuál es su celular?</h2>
           <form class="formulario" data-enviar="guardar-celular" novalidate>
             <input id="celular-nuevo" class="entrada entrada-grande" data-entrada="celular" value="${escapar(s.celular)}" inputmode="tel" maxlength="15" placeholder="987 654 321" aria-label="Celular" autocomplete="off" enterkeyhint="done">
             <p class="campo-error" role="alert">${escapar(s.error)}</p>
             <button type="submit" class="boton-color tono-tinta"><span>Seguir</span></button>
           </form>`,
    entradas: {
      celular(el, _ev, hoja) {
        hoja.estado.celular = el.value;
      },
    },
    acciones: {
      async 'guardar-celular'(_el, _ev, hoja) {
        const s = hoja.estado;
        if (!normalizarCelular(s.celular)) {
          s.error = 'Son 9 números y empieza con 9.';
          refrescarHoja();
          return;
        }
        await guardarCliente({ id: cliente.id, celular: s.celular.trim() });
        s.listo = true;
        refrescarHoja();
      },
    },
  });
  enfocar('#celular-nuevo');
}

function verMovimiento(id) {
  const m = estado.movimientos.find((x) => x.id === id);
  if (!m || m.anulado) return;
  const esFiado = m.tipo === 'fiado';
  confirmar({
    titulo: `${esFiado ? 'Fiado' : 'Pago'} de ${formatearSoles(m.monto)}`,
    texto: [m.nota, cuando(m.at)].filter(Boolean).join(', '),
    si: 'Me equivoqué, borrarlo',
    peligro: true,
    alConfirmar: async () => {
      await cerrarHoja();
      if (m.ventaId) await anularVenta(m.ventaId);
      else await anularMovimiento(m.id);
      aviso(esFiado ? 'Fiado borrado' : 'Pago borrado');
    },
  });
}

const conCliente = (fn) => () => {
  const cliente = clienteActual();
  if (cliente) fn(cliente);
};

export default {
  id: 'cliente',
  titulo: (id) => estado.clientes.find((c) => c.id === id)?.nombre ?? 'Fiados',
  render,
  acciones: {
    fiar: conCliente(fiarMas),
    pago: conCliente(anotarPago),
    'pedir-celular': conCliente(pedirCelular),
    'editar-cliente': conCliente((c) => formularioCliente(c)),
    'ver-movimiento': (el) => verMovimiento(el.dataset.id),
  },
};
