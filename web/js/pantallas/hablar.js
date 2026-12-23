// Vender hablando: «dos panes y una leche». Lo que está claro entra solo; lo dudoso se pregunta con fotos.
import { estado, guardarAjustes } from '../datos/estado.js';
import { entender, mejorDicho } from '../logica/hablar.js';
import { masVendidos, textoGramos } from '../logica/precios.js';
import { formatearSoles } from '../logica/dinero.js';
import * as nativo from '../nativo.js';
import { ICONOS } from '../ui/iconos.js';
import { abrirHoja, cerrarHoja, hojaAbierta, pedirMonto, aviso } from '../ui/componentes.js';
import { imagenProducto } from '../ui/estante.js';
import { elegirProducto } from './elegir-producto.js';
import { calculadoraGranel } from './granel.js';

/** En Android sale la ventanita de Google; en otros equipos, esta. */
async function oir() {
  const nombres = masVendidos(estado.productos, 80).map((p) => p.nombre);
  if (nativo.esAndroid()) return nativo.escuchar(nombres);
  const hoja = abrirHoja({
    render: () => `<h2 class="hoja-titulo">Te escucho…</h2><p class="hoja-pregunta">Di, por ejemplo: «dos panes y una leche».</p><div class="oyendo">${ICONOS.microfono}</div>`,
  });
  try {
    return await nativo.escuchar(nombres);
  } finally {
    if (hojaAbierta() === hoja) await cerrarHoja();
  }
}

function enTexto({ producto, cantidad, gramos, monto }) {
  if (gramos) return `${textoGramos(gramos)} de ${producto.nombre}`;
  // Espacio pegado: que la cantidad no quede sola al final del renglón.
  return `${monto ? `${formatearSoles(monto)} de` : cantidad}\u00a0${producto.nombre}`;
}

/** agregar(producto, cuanto) → función para deshacer, o null si falta preguntar cuánto. */
export async function venderHablando({ agregar }) {
  const versiones = await oir();
  if (!versiones) {
    aviso('No se pudo escuchar. Revisa que haya internet.');
    return;
  }
  if (!versiones.length) return; // se arrepintió
  const antes = { ...estado.ajustes.dichos };
  const oido = mejorDicho(versiones, estado.productos, antes);
  const lineas = entender(oido, estado.productos, antes);
  if (!lineas.length) {
    aviso(`No entendí «${oido}»`);
    return;
  }
  const hechos = [];
  const dudas = [];
  const sumar = (linea) => {
    const deshacer = agregar(linea.producto, linea);
    if (deshacer) hechos.push({ linea, deshacer });
    return Boolean(deshacer);
  };
  for (const linea of lineas) if (!linea.producto || !sumar(linea)) dudas.push(linea);

  async function seguir() {
    const duda = dudas.shift();
    if (!duda) {
      if (hojaAbierta()) await cerrarHoja();
      if (!hechos.length) return;
      aviso(hechos.map((h) => enTexto(h.linea)).join(', '), {
        async deshacer() {
          for (const h of [...hechos].reverse()) h.deshacer();
          // Si se equivocó con lo aprendido, la próxima vez vuelve a preguntar.
          const usados = new Set(hechos.map((h) => h.linea.dicho));
          await guardarAjustes({ dichos: Object.fromEntries(Object.entries(estado.ajustes.dichos ?? {}).filter(([d]) => !usados.has(d))) });
        },
      });
      return;
    }
    if (duda.producto) preguntarCuanto(duda);
    else preguntarCual(duda);
  }

  /** Lo que va por kilo sin decir cuánto, o por peso algo que se vende por unidad. */
  function preguntarCuanto(linea) {
    if (linea.producto.unidad === 'kilo') {
      calculadoraGranel(linea.producto, {
        async alElegir(monto) {
          sumar({ ...linea, monto, gramos: 0 });
          await seguir();
        },
      });
      return;
    }
    pedirMonto({
      imagen: imagenProducto(linea.producto),
      titulo: linea.producto.nombre,
      pregunta: `¿Cuánto cobras por ${textoGramos(linea.gramos)}?`,
      botones: () => [{ id: 'si', texto: 'Agregar', tono: 'tinta', icono: ICONOS.mas }],
      async alElegir(_id, monto) {
        sumar({ ...linea, monto, gramos: 0 });
        await seguir();
      },
    });
  }

  const preguntarCual = (linea) =>
    elegirProducto({
      titulo: linea.opciones ? `¿Cuál ${linea.dicho}?` : `¿Qué es «${linea.dicho}»?`,
      pregunta: `Dijiste «${oido}»`,
      busqueda: linea.opciones ? '' : linea.dicho,
      opciones: linea.opciones,
      async alElegir(producto) {
        await guardarAjustes({ dichos: { ...estado.ajustes.dichos, [linea.dicho]: producto.id } });
        const clara = { ...linea, producto };
        if (!sumar(clara)) dudas.unshift(clara);
        await seguir();
      },
    });

  await seguir();
}
