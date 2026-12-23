// Primera vez: solo el nombre de la tienda, que se pinta en el letrero mientras se escribe.
import { guardarAjustes } from '../datos/estado.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { refrescarPantalla, redibujar, enfocar, ir, botonGrande } from '../ui/componentes.js';
import { cuando } from '../ui/formato.js';
import * as nativo from '../nativo.js';
import { ofrecerVerificador } from './ajustes.js';
import { copiaEncontrada, recuperar, recuperarArchivo } from './copia.js';

const borrador = { tienda: '', error: '' };
let encontrada; // undefined = todavía no se busca

const letrero = (nombre) => escapar(nombre.trim() || 'Tu tienda');

const fachada = (nombre) => `
  <div class="fachada" aria-hidden="true">
    <div class="fachada-letrero"><span data-region="letrero">${letrero(nombre)}</span></div>
    <div class="flecos"></div>
    <div class="fachada-pared"><span class="fachada-ventana"></span><span class="fachada-puerta"></span></div>
  </div>`;

function render() {
  if (encontrada === undefined) encontrada = copiaEncontrada();
  if (encontrada) {
    return `<section class="inicio">${fachada(encontrada.tienda)}
      <h1>Encontré tu tienda</h1>
      <p>Con tus ventas, fiados y precios, como estaban ${cuando(encontrada.exportadoEn)}</p>
      ${botonGrande({ accion: 'recuperar', texto: 'Recuperar mi tienda', tono: 'tinta', icono: ICONOS.listo })}
      <button type="button" class="boton-texto" data-accion="empezar-cero">Empezar de cero</button></section>`;
  }
  return `
    <section class="inicio">${fachada(borrador.tienda)}
      <form class="formulario" data-enviar="empezar" novalidate>
        <label class="campo"><span class="inicio-pregunta">¿Cómo se llama tu tienda?</span>
          <input id="inicio-tienda" class="entrada entrada-grande" data-entrada="tienda" value="${escapar(borrador.tienda)}" placeholder="Bodega Juanita" maxlength="40" autocomplete="off" autocapitalize="words" enterkeyhint="done"></label>
        <p class="campo-error" role="alert">${escapar(borrador.error)}</p>
        <button type="submit" class="boton-color tono-tinta"><span>Abrir mi tienda</span></button>
      </form>
      <label class="boton-texto">Ya la tenía en otro celular<input class="oculto" type="file" accept="application/json,.json" data-cambio="archivo"></label>
    </section>`;
}

export default {
  id: 'inicio',
  render,
  entradas: {
    tienda(el) {
      borrador.tienda = el.value;
      refrescarPantalla('letrero', letrero(el.value));
    },
    async archivo(el) {
      const archivo = el.files?.[0];
      el.value = '';
      if (archivo) await recuperarArchivo(archivo);
    },
  },
  acciones: {
    recuperar: () => recuperar(encontrada.texto),
    'empezar-cero'() {
      encontrada = null;
      redibujar();
    },
    async empezar() {
      const tienda = borrador.tienda.trim();
      if (!tienda) {
        borrador.error = 'Escribe el nombre de tu tienda.';
        redibujar();
        enfocar('#inicio-tienda');
        return;
      }
      await guardarAjustes({ configurado: true, tienda });
      ir('#/vender');
      if (nativo.esAndroid() && !nativo.estadoVerificador().activo) ofrecerVerificador();
    },
  },
};
