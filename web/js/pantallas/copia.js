// La copia se guarda sola: el vendedor no tiene que acordarse de nada.
import { estado, exportarCopia, importarCopia } from '../datos/estado.js';
import { tocaRespaldar, leerCopia } from '../logica/respaldo.js';
import * as nativo from '../nativo.js';
import { aviso, confirmar, cerrarHoja, ir } from '../ui/componentes.js';
import { cuando } from '../ui/formato.js';

let pendiente = false;
let ultimo = 0;
let trabajando = false;

export function hayCambios() {
  pendiente = true;
}

/** Se llama a cada rato y al salir de la app; decide si toca. */
export async function respaldar({ alSalir = false } = {}) {
  if (!nativo.esAndroid() || trabajando || !estado.ajustes.configurado) return;
  if (!tocaRespaldar({ pendiente, ultimo, ahora: Date.now(), alSalir })) return;
  trabajando = true;
  try {
    pendiente = false;
    nativo.guardarRespaldo(await exportarCopia());
    ultimo = Date.now();
  } catch (error) {
    pendiente = true;
    console.error(error);
  } finally {
    trabajando = false;
  }
}

/** Celular nuevo o app reinstalada: { texto, tienda, exportadoEn } de la copia que volvió sola, o null. */
export function copiaEncontrada() {
  const texto = nativo.respaldoGuardado();
  if (!texto) return null;
  try {
    return { texto, ...leerCopia(texto) };
  } catch {
    return null;
  }
}

export async function recuperar(texto) {
  await importarCopia(texto);
  ir('#/vender');
  aviso('Tu tienda está de vuelta');
}

/** Con un archivo elegido a mano. Si ya hay datos, avisa que se reemplazan. */
export async function recuperarArchivo(archivo) {
  const texto = await archivo.text();
  const copia = leerCopia(texto);
  if (!estado.ajustes.configurado) {
    await recuperar(texto);
    return;
  }
  confirmar({
    titulo: `¿Traer la copia de ${copia.tienda}?`,
    texto: `Lo que hay ahora en este celular se cambia por esa copia, de ${cuando(copia.exportadoEn)}`,
    si: 'Sí, traerla',
    peligro: true,
    alConfirmar: async () => {
      await cerrarHoja();
      await recuperar(texto);
    },
  });
}

export const enviarCopia = async () => nativo.enviarCopia('mi-tienda-copia.json', await exportarCopia());
