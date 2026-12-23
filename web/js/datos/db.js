// IndexedDB: guarda todo en el celular, sin internet.
const NOMBRE = 'mi-tienda';
const VERSION = 1;
const ALMACENES = {
  ajustes: 'clave',
  productos: 'id',
  clientes: 'id',
  movimientos: 'id',
  ventas: 'id',
  gastos: 'id',
  turnos: 'id',
  yapes: 'id',
};

let base = null;

export function abrir() {
  if (base) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(NOMBRE, VERSION);
    pedido.onupgradeneeded = () => {
      const db = pedido.result;
      for (const [nombre, clave] of Object.entries(ALMACENES)) {
        if (db.objectStoreNames.contains(nombre)) continue;
        const almacen = db.createObjectStore(nombre, { keyPath: clave });
        if (nombre === 'ventas' || nombre === 'gastos') almacen.createIndex('turnoId', 'turnoId');
        if (nombre === 'yapes') almacen.createIndex('at', 'at');
      }
    };
    pedido.onsuccess = () => {
      base = pedido.result;
      resolve();
    };
    pedido.onerror = () => reject(pedido.error);
  });
}

function esperar(pedido) {
  return new Promise((resolve, reject) => {
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function almacen(nombre, modo = 'readonly') {
  return base.transaction(nombre, modo).objectStore(nombre);
}

export const todos = (nombre) => esperar(almacen(nombre).getAll());
export const obtener = (nombre, clave) => esperar(almacen(nombre).get(clave));
export const porIndice = (nombre, indice, valor) => esperar(almacen(nombre).index(indice).getAll(valor));
export const desde = (nombre, indice, minimo) =>
  esperar(almacen(nombre).index(indice).getAll(IDBKeyRange.lowerBound(minimo)));
export const guardar = (nombre, objeto) => esperar(almacen(nombre, 'readwrite').put(objeto));
export const borrar = (nombre, clave) => esperar(almacen(nombre, 'readwrite').delete(clave));

/** Todo el contenido, para la copia de seguridad. */
export async function exportar() {
  const datos = {};
  for (const nombre of Object.keys(ALMACENES)) datos[nombre] = await todos(nombre);
  return datos;
}

/** Reemplaza todo con lo de una copia, en una sola transacción. */
export function importar(datos) {
  return new Promise((resolve, reject) => {
    const nombres = Object.keys(ALMACENES);
    const tx = base.transaction(nombres, 'readwrite');
    let falla = null;
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(falla ?? tx.error);
    try {
      for (const nombre of nombres) {
        const a = tx.objectStore(nombre);
        a.clear();
        for (const objeto of datos[nombre] || []) a.put(objeto);
      }
    } catch (error) {
      // Un registro dañado: se deshace todo y queda lo que había.
      falla = error;
      tx.abort();
    }
  });
}
