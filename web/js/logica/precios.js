// Precios: búsqueda sin tildes y calculadora de granel.

/** Minúsculas, sin tildes y sin espacios de más. */
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

/** ¿Están todas las palabras buscadas, en cualquier orden? «leche azul» calza con «Leche Gloria azul». */
export function calzaBusqueda(texto, consulta) {
  const donde = normalizarTexto(texto);
  return normalizarTexto(consulta).split(' ').every((palabra) => donde.includes(palabra));
}

/** Primero los que empiezan con lo buscado, luego los que lo contienen. "otros(p)": otras formas de llamarlo. */
export function buscarProductos(productos, consulta, otros = () => '') {
  const q = normalizarTexto(consulta);
  if (!q) return [...productos].sort(porNombre);
  const empiezan = [];
  const contienen = [];
  for (const producto of productos) {
    if (normalizarTexto(producto.nombre).startsWith(q)) empiezan.push(producto);
    else if (calzaBusqueda(`${producto.nombre} ${otros(producto)}`, q)) contienen.push(producto);
  }
  return [...empiezan.sort(porNombre), ...contienen.sort(porNombre)];
}

const POR_ESTRELLA = 5; // los que tenían estrella en la versión 1 empiezan con ventaja

/** Los productos que más se venden, para tocarlos rápido en Vender. */
export function masVendidos(productos, cuantos) {
  const peso = (p) => (p.usos ?? 0) + (p.favorito ? POR_ESTRELLA : 0);
  return [...productos].sort((a, b) => peso(b) - peso(a) || porNombre(a, b)).slice(0, cuantos);
}

/** Gramos que corresponden a cierta plata ("un sol de azúcar"). */
export function gramosPorMonto(precioKilo, monto) {
  return Math.floor((monto * 1000) / precioKilo);
}

/** 238 → "238 g"; 1250 → "1 kg 250 g". */
export function textoGramos(gramos) {
  if (gramos < 1000) return `${gramos} g`;
  const kilos = Math.floor(gramos / 1000);
  const resto = gramos % 1000;
  return resto ? `${kilos} kg ${resto} g` : `${kilos} kg`;
}

/** Precio de cierta cantidad de gramos, redondeado a los 10 céntimos más cercanos. */
export function precioPorGramos(precioKilo, gramos) {
  return Math.floor((precioKilo * gramos + 5000) / 10000) * 10;
}

/**
 * Qué se suma a la cuenta: { nombre, monto, veces }. cuanto: { cantidad } o { gramos } o { monto }.
 * null: falta preguntar (un kilo sin peso, o el peso de algo que se vende por unidad).
 */
export function cobroDe(producto, { cantidad = 1, gramos = 0, monto = 0 } = {}) {
  const { nombre, precio } = producto;
  if (producto.unidad !== 'kilo') return gramos ? null : { nombre, monto: monto || precio, veces: monto ? 1 : cantidad };
  if (gramos) return { nombre: `${nombre} ${textoGramos(gramos)}`, monto: precioPorGramos(precio, gramos), veces: 1 };
  return monto ? { nombre: `${nombre} ${textoGramos(gramosPorMonto(precio, monto))}`, monto, veces: 1 } : null;
}
