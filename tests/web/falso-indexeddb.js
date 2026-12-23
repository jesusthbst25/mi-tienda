// IndexedDB de mentira, lo justo para probar web/js/datos/ con Node (en memoria, con transacciones que se deshacen).
const copiar = (x) => (x === undefined ? undefined : structuredClone(x));

function pedido(tx, trabajo) {
  const p = {};
  tx.pendientes += 1;
  queueMicrotask(() => {
    if (tx.muerta) return;
    try {
      p.result = trabajo();
      p.onsuccess?.();
    } catch (error) {
      p.error = error;
      p.onerror?.();
      tx.error = error;
      tx.abort();
      return;
    }
    tx.pendientes -= 1;
    queueMicrotask(() => tx.revisarFin());
  });
  return p;
}

class Transaccion {
  constructor(almacenes, nombres) {
    this.almacenes = almacenes;
    this.antes = new Map(nombres.map((n) => [n, new Map(almacenes.get(n).datos)]));
    this.pendientes = 0;
    this.muerta = false;
    this.error = null;
  }

  objectStore(nombre) {
    const a = this.almacenes.get(nombre);
    const tx = this;
    const todos = () => [...a.datos.values()].map(copiar);
    return {
      getAll: () => pedido(tx, todos),
      get: (clave) => pedido(tx, () => copiar(a.datos.get(clave))),
      put(objeto) {
        const clave = objeto?.[a.clave];
        // Igual que el de verdad: sin clave válida falla en el acto, no después.
        if (typeof clave !== 'string' && typeof clave !== 'number') throw new Error('DataError');
        const guardar = copiar(objeto);
        return pedido(tx, () => {
          a.datos.set(clave, guardar);
          return clave;
        });
      },
      delete: (clave) => pedido(tx, () => void a.datos.delete(clave)),
      clear: () => pedido(tx, () => a.datos.clear()),
      createIndex() {},
      index: (campo) => ({
        getAll: (filtro) =>
          pedido(tx, () => todos().filter((x) => (filtro?.minimo !== undefined ? x[campo] >= filtro.minimo : x[campo] === filtro))),
      }),
    };
  }

  revisarFin() {
    if (this.muerta || this.pendientes > 0) return;
    this.muerta = true;
    this.oncomplete?.();
  }

  abort() {
    if (this.muerta) return;
    this.muerta = true;
    for (const [nombre, datos] of this.antes) this.almacenes.get(nombre).datos = datos;
    queueMicrotask(() => this.onabort?.());
  }
}

export function instalar() {
  const almacenes = new Map();
  const base = {
    objectStoreNames: { contains: (n) => almacenes.has(n) },
    createObjectStore(nombre, { keyPath }) {
      almacenes.set(nombre, { clave: keyPath, datos: new Map() });
      return { createIndex() {} };
    },
    transaction: (nombres) => new Transaccion(almacenes, [nombres].flat()),
  };
  globalThis.IDBKeyRange = { lowerBound: (minimo) => ({ minimo }) };
  globalThis.indexedDB = {
    open() {
      const p = { result: base };
      queueMicrotask(() => {
        p.onupgradeneeded?.();
        p.onsuccess?.();
      });
      return p;
    },
  };
  return { vaciar: () => almacenes.forEach((a) => a.datos.clear()) };
}
