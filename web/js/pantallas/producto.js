// Agregar o cambiar un producto: su foto, nombre, precio y si va por unidad o por kilo.
import { estado, guardarProducto, borrarProducto } from '../datos/estado.js';
import { normalizarTexto } from '../logica/precios.js';
import { formatearSoles, parsearMonto } from '../logica/dinero.js';
import { textoTeclado } from '../logica/teclado.js';
import { escapar } from '../ui/escapar.js';
import { ICONOS } from '../ui/iconos.js';
import { imagenProducto } from '../ui/estante.js';
import { hayCamara, encenderCamara, apagarCamara, tomarFoto, fotoDeArchivo, visorHTML, galeriaHTML } from '../ui/camara.js';
import { abrirHoja, refrescarHoja, refrescarRegion, cerrarHoja, aviso, confirmar, vibrar } from '../ui/componentes.js';

/** codigos: los de barras que se le guardan. alGuardar(producto): qué sigue después (si no, sale un aviso). */
export function formularioProducto(producto = null, nombreInicial = '', { codigos = [], alGuardar = null } = {}) {
  /** Tocar la imagen abre la cámara ahí mismo, sin salir de lo que se está escribiendo. */
  const imagen = (s) => {
    if (s.camara) return visorHTML() + galeriaHTML();
    const vista = imagenProducto({ nombre: s.nombre.trim() || 'bolsa', foto: s.foto, catalogo: producto?.catalogo });
    if (!hayCamara()) return vista;
    return `<button type="button" class="poner-foto" data-accion="abrir-camara">${vista}<span class="poner-foto-texto">${ICONOS.camara}${vista.startsWith('<img') ? 'Cambiar foto' : 'Tomar foto'}</span></button>
      ${s.errorFoto ? `<p class="linea-alerta">${escapar(s.errorFoto)}</p>${galeriaHTML()}` : ''}`;
  };
  const cerrarVisor = (s, cambios) => {
    apagarCamara();
    Object.assign(s, { camara: false, errorFoto: '' }, cambios);
    refrescarHoja();
  };
  abrirHoja({
    estado: {
      nombre: producto?.nombre ?? nombreInicial,
      precio: producto ? textoTeclado(producto.precio) : '',
      unidad: producto?.unidad ?? 'unidad',
      foto: producto?.foto ?? null,
      camara: false,
      errorFoto: '',
      error: '',
    },
    alDibujar(s, caja) {
      if (!s.camara) return;
      encenderCamara(caja.querySelector('video')).catch(() => cerrarVisor(s, { errorFoto: 'No se pudo abrir la cámara.' }));
    },
    alCerrar: apagarCamara,
    render: (s) => `
      <h2 class="hoja-titulo">${producto ? 'Cambiar producto' : 'Nuevo producto'}</h2>
      <form class="formulario" data-enviar="guardar-producto" novalidate>
        <div class="producto-dibujo" data-region="dibujo">${imagen(s)}</div>
        <label class="campo"><span class="campo-etiqueta">Nombre</span>
          <input id="producto-nombre" class="entrada" data-entrada="nombre" value="${escapar(s.nombre)}" maxlength="50" autocomplete="off" placeholder="Arroz" enterkeyhint="next"></label>
        <div class="segmentos" role="radiogroup" aria-label="Se vende por">
          <label class="segmento"><input type="radio" name="unidad" value="unidad" data-cambio="unidad" ${s.unidad === 'unidad' ? 'checked' : ''}><span>Por unidad</span></label>
          <label class="segmento"><input type="radio" name="unidad" value="kilo" data-cambio="unidad" ${s.unidad === 'kilo' ? 'checked' : ''}><span>Por kilo</span></label>
        </div>
        <label class="campo"><span class="campo-etiqueta">${s.unidad === 'kilo' ? '¿Cuánto cuesta el kilo?' : '¿Cuánto cuesta?'}</span>
          <span class="campo-soles"><span aria-hidden="true">S/</span><input id="producto-precio" class="entrada" data-entrada="precio" value="${escapar(s.precio)}" inputmode="decimal" placeholder="0.00" autocomplete="off" enterkeyhint="done"></span></label>
        <p class="campo-error" role="alert">${escapar(s.error)}</p>
        <button type="submit" class="boton-color tono-tinta"><span>Guardar</span></button>
      </form>
      ${producto ? '<button type="button" class="boton-texto peligro" data-accion="borrar-producto">Borrar producto</button>' : ''}`,
    entradas: {
      nombre(el, _ev, hoja) {
        hoja.estado.nombre = el.value;
        if (!hoja.estado.camara && !hoja.estado.foto) refrescarRegion('dibujo', imagen(hoja.estado));
      },
      precio(el, _ev, hoja) {
        hoja.estado.precio = el.value;
      },
      unidad(el, _ev, hoja) {
        hoja.estado.unidad = el.value;
        refrescarHoja();
      },
      async galeria(el, _ev, hoja) {
        if (el.files[0]) cerrarVisor(hoja.estado, { foto: await fotoDeArchivo(el.files[0]) });
      },
    },
    acciones: {
      'abrir-camara'(_el, _ev, hoja) {
        hoja.estado.camara = true;
        refrescarHoja();
      },
      'tomar-foto'(_el, _ev, hoja) {
        const foto = tomarFoto();
        if (!foto) return;
        vibrar();
        cerrarVisor(hoja.estado, { foto });
      },
      async 'guardar-producto'(_el, _ev, hoja) {
        const s = hoja.estado;
        const nombre = s.nombre.trim();
        const precio = parsearMonto(s.precio);
        const repetido = estado.productos.find((p) => p.id !== producto?.id && normalizarTexto(p.nombre) === normalizarTexto(nombre));
        s.error = '';
        if (!nombre) s.error = 'Falta el nombre.';
        else if (repetido) s.error = `Ya tienes «${repetido.nombre}».`;
        else if (!precio) s.error = 'Falta el precio, por ejemplo 3.50.';
        if (s.error) {
          refrescarHoja();
          return;
        }
        const datos = { nombre, precio, unidad: s.unidad, ...(s.foto ? { foto: s.foto } : {}) };
        if (producto) datos.id = producto.id;
        if (codigos.length) datos.codigos = codigos;
        const guardado = await guardarProducto(datos);
        await cerrarHoja();
        if (alGuardar) await alGuardar(guardado);
        else aviso(`${nombre}: ${formatearSoles(precio)}`);
      },
      'borrar-producto'() {
        confirmar({
          titulo: `¿Borrar ${producto.nombre}?`,
          texto: 'Las ventas que ya hiciste no cambian.',
          si: 'Sí, borrar',
          peligro: true,
          alConfirmar: async () => {
            await cerrarHoja();
            await borrarProducto(producto.id);
            aviso(`${producto.nombre} borrado`);
          },
        });
      },
    },
  });
}
