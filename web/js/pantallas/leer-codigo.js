// Leer códigos de barras: se apunta y el producto entra a la cuenta. Un código nuevo pregunta una sola vez qué es,
// y si ya se conoce (datos/codigos.js) lo propone: solo falta decir que sí o poner el precio.
import { estado, guardarProducto } from '../datos/estado.js';
import { conocido } from '../datos/codigos.js';
import { delCatalogo, enCatalogo } from '../datos/catalogo.js';
import { productoDeCodigo, crearVigia } from '../logica/barras.js';
import { formatearSoles } from '../logica/dinero.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { imagenProducto, precioTexto } from '../ui/estante.js';
import { encenderCamara, apagarCamara, buscarCodigo } from '../ui/camara.js';
import { abrirHoja, cerrarHoja, refrescarRegion, botonGrande, vibrar } from '../ui/componentes.js';
import { elegirProducto, esEsteProducto } from './elegir-producto.js';
import { ponerPrecio } from './poner-precio.js';
import { calculadoraGranel } from './granel.js';

const CADA = 90; // milisegundos entre una mirada y otra

/** cuenta: { agregar(producto, cuanto), quitar(producto), cuantos(producto), total() }, de Vender. */
export function leerCodigos(cuenta, leido = null) {
  let abierta = true;
  let producto = leido?.producto ?? null;
  let codigo = leido?.codigo ?? null;
  const vigia = crearVigia();
  if (codigo) vigia.yaVisto(codigo, Date.now());

  const leidoHTML = () => {
    if (!producto) return '<p class="codigo-ayuda">Acércalo hasta que se vea nítido.</p>';
    const cuantos = cuenta.cuantos(producto);
    return `<div class="leido">${imagenProducto(producto)}
        <p class="leido-texto"><strong>${escapar(producto.nombre)}</strong><span>${precioTexto(producto)}</span></p>
        <div class="cuantos"><button type="button" data-accion="uno-menos" aria-label="Quitar uno" ${cuantos ? '' : 'disabled'}>−</button><output>${cuantos}</output><button type="button" data-accion="uno-mas" aria-label="Uno más">+</button></div></div>
      <button type="button" class="boton-texto" data-accion="no-es">No es ese producto</button>`;
  };
  const pieHTML = () => botonGrande({ accion: 'cerrar-hoja', texto: cuenta.total() ? `Listo, van ${formatearSoles(cuenta.total())}` : 'Listo', tono: 'tinta', icono: ICONOS.listo });
  const pintar = () => {
    refrescarRegion('leido', leidoHTML());
    refrescarRegion('pie', pieHTML());
  };

  /** Un código nuevo: se le guarda al producto que se diga y sigue la lectura. negado: el que ya dijeron que no es. */
  function aprender(nuevo, negado = null) {
    const sabido = conocido(nuevo);
    const item = delCatalogo(sabido?.catalogo);
    const suyo = item && enCatalogo(item, estado.productos);
    const alElegir = async (elegido) => {
      if (!elegido.codigos?.includes(nuevo)) await guardarProducto({ id: elegido.id, codigos: [...(elegido.codigos ?? []), nuevo] });
      sumar(elegido, () => leerCodigos(cuenta, { producto: elegido, codigo: nuevo }));
    };
    const alNegar = () =>
      elegirProducto({
        titulo: '¿Qué producto es?',
        pregunta: 'Es un código nuevo. Solo te lo pregunto esta vez.',
        nombreNuevo: sabido?.nombre,
        codigos: [nuevo],
        alElegir,
      });
    if (!item || (suyo && suyo === negado)) alNegar();
    else if (suyo) esEsteProducto(suyo, { dice: sabido.nombre, alElegir, alNegar });
    else ponerPrecio(item, { codigos: [nuevo], alGuardar: alElegir, alNegar });
  }

  /** Lo que va por kilo pregunta cuánto; lo demás entra solo. */
  function sumar(elegido, despues) {
    if (cuenta.agregar(elegido)) {
      despues();
      return;
    }
    calculadoraGranel(elegido, {
      async alElegir(monto) {
        cuenta.agregar(elegido, { monto });
        despues();
      },
    });
  }

  function alLeer(nuevo) {
    vibrar(40);
    const encontrado = productoDeCodigo(estado.productos, nuevo);
    if (!encontrado) {
      aprender(nuevo);
      return;
    }
    producto = encontrado;
    codigo = nuevo;
    sumar(encontrado, () => (abierta ? pintar() : leerCodigos(cuenta, { producto, codigo })));
    document.querySelector('.visor-codigo')?.animate([{ outlineColor: '#0e7a4b' }, { outlineColor: 'transparent' }], 500);
  }

  async function mirar() {
    if (!abierta) return;
    const visto = vigia(await buscarCodigo().catch(() => null), Date.now());
    if (!abierta) return;
    if (visto) alLeer(visto);
    if (abierta) setTimeout(mirar, CADA);
  }

  abrirHoja({
    render: () => `
      <h2 class="hoja-titulo">Apunta al código de barras</h2>
      <div data-region="visor"><div class="visor visor-codigo"><video autoplay playsinline muted></video><span class="raya" aria-hidden="true"></span></div></div>
      <div data-region="leido" aria-live="polite">${leidoHTML()}</div>
      <div data-region="pie">${pieHTML()}</div>`,
    alDibujar(_s, caja) {
      encenderCamara(caja.querySelector('video'), { nitida: true })
        .then(mirar)
        .catch(() => refrescarRegion('visor', '<p class="linea-alerta">No se pudo abrir la cámara. Dale permiso y prueba otra vez.</p>'));
    },
    alCerrar() {
      abierta = false;
      apagarCamara();
    },
    acciones: {
      'uno-mas'() {
        sumar(producto, () => (abierta ? pintar() : leerCodigos(cuenta, { producto, codigo })));
        vibrar();
      },
      'uno-menos'() {
        cuenta.quitar(producto);
        vibrar();
        pintar();
      },
      async 'no-es'() {
        const malo = codigo;
        if (cuenta.cuantos(producto)) cuenta.quitar(producto);
        await guardarProducto({ id: producto.id, codigos: (producto.codigos ?? []).filter((c) => c !== malo) });
        aprender(malo, producto);
      },
    },
  });
}
