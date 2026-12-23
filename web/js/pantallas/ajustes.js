// Ajustes: lo poco que hace falta tocar. La copia y la caja se manejan solas.
import { estado, guardarAjustes, vendedorActual } from '../datos/estado.js';
import { normalizarCelular, celularLegible } from '../logica/fiados.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, aviso, enfocar, botonGrande } from '../ui/componentes.js';
import { cuando } from '../ui/formato.js';
import * as nativo from '../nativo.js';
import { enviarCopia, recuperarArchivo } from './copia.js';

let nuevaPersona = '';

const AYUDA_RESTRINGIDA = `
  <details class="plegado">
    <summary>¿Tu celular no te deja?</summary>
    <p>Si sale «Configuración restringida», haz esto una sola vez:</p>
    <ol class="pasos">
      <li>Abre los Ajustes del celular y entra a Aplicaciones.</li>
      <li>Busca Mi Tienda y tócala.</li>
      <li>Toca los tres puntos de arriba y elige «Permitir configuración restringida».</li>
      <li>Vuelve aquí y actívalo otra vez.</li>
    </ol>
  </details>`;

function yapeHTML() {
  const v = nativo.estadoVerificador();
  if (!v.disponible) return '<p>En este celular la app no puede leer los avisos de Yape. Al cobrar, míralo en tu Yape.</p>';
  if (!v.activo) {
    return `<p>Activa el aviso y la app te dice en voz alta quién te yapeó y cuánto.</p>
      ${botonGrande({ accion: 'activar-verificador', texto: 'Activar', tono: 'yape', icono: ICONOS.yape })}${AYUDA_RESTRINGIDA}`;
  }
  return `<p class="estado-bien">${ICONOS.listo}<span>Encendido. Cuando te yapean, se cobra solo.</span></p>
    <label class="interruptor"><span>Decirlo en voz alta</span><input type="checkbox" role="switch" data-cambio="voz" ${estado.ajustes.voz ? 'checked' : ''}></label>
    <button type="button" class="boton-texto" data-accion="ver-avisos">Ver los últimos avisos</button>`;
}

function copiaHTML() {
  const r = nativo.estadoRespaldo();
  let texto = 'Se guarda sola en este celular.';
  if (nativo.esAndroid()) {
    texto = r.google
      ? `Se guarda sola. Tu cuenta de Google la tiene desde ${cuando(r.google)}`
      : 'Se guarda sola en este celular y, de noche mientras carga, en tu cuenta de Google.';
  }
  return `<p class="estado-bien">${ICONOS.listo}<span>${texto}</span></p>
    <details class="plegado"><summary>Voy a cambiar de celular</summary>
      <p>Si usas la misma cuenta de Google, al instalar Mi Tienda en el celular nuevo tu tienda aparece sola. Para ir a la segura, mándate una copia por WhatsApp y ábrela en el nuevo.</p>
      <button type="button" class="boton-borde" data-accion="enviar-copia">${ICONOS.whatsapp}<span>Mandarme una copia</span></button>
      <label class="boton-borde"><span>Traer una copia</span><input class="oculto" type="file" accept="application/json,.json" data-cambio="recuperar"></label>
    </details>`;
}

function personasHTML() {
  const { vendedores } = estado.ajustes;
  const actual = vendedorActual();
  return `<p class="hoja-nota">Solo si atienden dos o más. Arriba sale un círculo: tócalo para cambiar de persona.</p>
    ${vendedores.length ? `<ul class="personas">${vendedores.map((n, i) => `<li><span>${escapar(n)}${n === actual && vendedores.length > 1 ? ' <span class="tinta-suave">atiende ahora</span>' : ''}</span><button type="button" class="boton-texto peligro" data-accion="quitar-persona" data-indice="${i}">Quitar</button></li>`).join('')}</ul>` : ''}
    <form class="fila-agregar" data-enviar="agregar-persona" novalidate>
      <input id="nueva-persona" class="entrada" data-entrada="persona" value="${escapar(nuevaPersona)}" placeholder="Nombre" maxlength="20" aria-label="Nombre de quien atiende" autocomplete="off" autocapitalize="words">
      <button type="submit" class="boton-borde"><span>Agregar</span></button></form>`;
}

function render() {
  const a = estado.ajustes;
  return `
    <section class="ajustes">
      <div class="tarjeta"><h2>Aviso de Yape</h2>${yapeHTML()}</div>
      <div class="tarjeta"><h2>Tu información</h2>${copiaHTML()}</div>
      <div class="tarjeta"><h2>Tu tienda</h2>
        <label class="campo"><span class="campo-etiqueta">Nombre</span>
          <input id="ajuste-tienda" class="entrada" data-cambio="tienda" value="${escapar(a.tienda)}" maxlength="40" autocomplete="off"></label>
        <label class="campo"><span class="campo-etiqueta">Tu número de Yape, para los recordatorios de fiados</span>
          <input id="ajuste-yape" class="entrada" data-cambio="yape" value="${escapar(celularLegible(a.yape))}" inputmode="tel" maxlength="15" placeholder="987 654 321" autocomplete="off"></label>
      </div>
      <div class="tarjeta"><h2>Quién atiende</h2>${personasHTML()}</div>
      <p class="version">Mi Tienda 2.4.2<br>Fotos y códigos de productos: Open Food Facts y Wikimedia Commons</p>
    </section>`;
}

/** Al empezar, en Android: invita a activar el aviso de Yape. */
export function ofrecerVerificador() {
  abrirHoja({
    render: () => `
      <div class="listo tono-yape"><span class="listo-marca">${ICONOS.yape}</span>
        <h2 class="listo-titulo">¿Te aviso cuando te yapeen?</h2>
        <p>Te digo en voz alta quién pagó y cuánto, y lo anoto solo. Así nadie te engaña con una captura.</p></div>
      ${botonGrande({ accion: 'activar-verificador', texto: 'Sí, avísame', tono: 'yape' })}
      <p class="hoja-nota centro">En la lista que se abre, enciende Mi Tienda.</p>
      ${AYUDA_RESTRINGIDA}`,
    acciones: {
      async 'activar-verificador'() {
        await cerrarHoja();
        nativo.activarVerificador();
      },
    },
  });
}

function verAvisos() {
  const avisos = nativo.diagnostico();
  const RESULTADO = { ok: 'Anotado', dudoso: 'No se entiende', ignorado: 'No es un pago' };
  abrirHoja({
    render: () => `
      <h2 class="hoja-titulo">Últimos avisos de Yape</h2>
      <ul class="lista">${
        avisos
          .map(
            (x) => `<li><div class="fila"><span class="fila-principal">
              <span class="fila-titulo">${escapar(RESULTADO[x.resultado] ?? x.resultado)}${x.monto ? `: ${formatearSoles(Number(x.monto) || 0)}` : ''}</span>
              <span class="fila-detalle fila-larga">${cuando(x.at)} ${escapar(x.titulo || '')} ${escapar(x.texto || '')}</span></span></div></li>`,
          )
          .join('') || '<li class="lista-vacia">Todavía no llega ninguno.</li>'
      }</ul>`,
  });
}

export default {
  id: 'ajustes',
  titulo: () => 'Ajustes',
  render,
  acciones: {
    'activar-verificador': () => nativo.activarVerificador(),
    'ver-avisos': verAvisos,
    'enviar-copia': enviarCopia,
    async 'quitar-persona'(el) {
      const quitado = estado.ajustes.vendedores[Number(el.dataset.indice)];
      const vendedores = estado.ajustes.vendedores.filter((n) => n !== quitado);
      await guardarAjustes({ vendedores, vendedor: vendedores.includes(estado.ajustes.vendedor) ? estado.ajustes.vendedor : (vendedores[0] ?? '') });
    },
    async 'agregar-persona'() {
      const nombre = nuevaPersona.trim();
      const { vendedores, vendedor } = estado.ajustes;
      if (!nombre || vendedores.some((n) => n.toLowerCase() === nombre.toLowerCase())) {
        enfocar('#nueva-persona');
        return;
      }
      nuevaPersona = '';
      await guardarAjustes({ vendedores: [...vendedores, nombre], vendedor: vendedor || nombre });
    },
  },
  entradas: {
    persona(el) {
      nuevaPersona = el.value;
    },
    async tienda(el) {
      const nombre = el.value.trim();
      if (nombre) await guardarAjustes({ tienda: nombre });
      else el.value = estado.ajustes.tienda;
    },
    async yape(el) {
      const texto = el.value.trim();
      const numero = texto ? normalizarCelular(texto) : '';
      if (numero === null) {
        aviso('Son 9 números y empieza con 9');
        return;
      }
      await guardarAjustes({ yape: numero });
      if (numero) aviso('Número guardado');
    },
    async voz(el) {
      await guardarAjustes({ voz: el.checked });
      nativo.vozActiva(el.checked);
    },
    async recuperar(el) {
      const archivo = el.files?.[0];
      el.value = '';
      if (archivo) await recuperarArchivo(archivo);
    },
  },
};
