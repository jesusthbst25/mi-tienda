// Fotos seguidas: apuntas, tocas, y pasa solo al siguiente producto.
import { estado, guardarProducto } from '../datos/estado.js';
import { sinFoto } from '../logica/foto.js';
import { escapar } from '../ui/escapar.js';
import { abrirHoja, cerrarHoja, refrescarRegion, aviso, vibrar } from '../ui/componentes.js';
import { encenderCamara, apagarCamara, tomarFoto, fotoDeArchivo, visorHTML, galeriaHTML } from '../ui/camara.js';

export function fotosSeguidas() {
  const lista = sinFoto(estado.productos);
  let i = 0;
  let puestas = 0;
  let ocupado = false;

  const cabezaHTML = () => `<h2 class="hoja-titulo">Foto de ${escapar(lista[i].nombre)}</h2>
    <p class="hoja-pregunta">${lista.length - i === 1 ? 'Es el último' : `Faltan ${lista.length - i}`}</p>`;

  async function siguiente() {
    i += 1;
    if (i < lista.length) {
      refrescarRegion('foto-cabeza', cabezaHTML());
      return;
    }
    await cerrarHoja();
    aviso(puestas === 1 ? 'Guardé 1 foto' : `Guardé ${puestas} fotos`);
  }

  async function guardar(foto) {
    if (!foto || ocupado) return;
    ocupado = true;
    try {
      vibrar();
      await guardarProducto({ id: lista[i].id, foto });
      puestas += 1;
      await siguiente();
    } finally {
      ocupado = false;
    }
  }

  abrirHoja({
    render: () => `<div data-region="foto-cabeza">${cabezaHTML()}</div>
      <div data-region="visor">${visorHTML()}</div>
      ${galeriaHTML()}
      <button type="button" class="boton-borde" data-accion="saltar"><span>Saltar este</span></button>`,
    alDibujar(_s, caja) {
      encenderCamara(caja.querySelector('video')).catch(() => {
        refrescarRegion('visor', '<p class="linea-alerta">No se pudo abrir la cámara. Elige la foto de la galería.</p>');
      });
    },
    alCerrar: apagarCamara,
    acciones: {
      'tomar-foto': () => guardar(tomarFoto()),
      saltar: siguiente,
    },
    entradas: {
      async galeria(el) {
        if (el.files[0]) await guardar(await fotoDeArchivo(el.files[0]));
        el.value = '';
      },
    },
  });
}
