// Qué dibujo le toca a un producto según su nombre («Leche evaporada grande» → leche).
import { normalizarTexto } from './precios.js';

const POR_DIBUJO = {
  arroz: 'arroz',
  azucar: 'azucar',
  menestra: 'menestra lenteja frejol frijol garbanzo pallar arveja arvejon quinua trigo maiz mote cancha avena harina kiwicha',
  aceite: 'aceite',
  leche: 'leche',
  atun: 'atun sardina caballa conserva portola grated',
  gaseosa: 'gaseosa cola kola coca inca pepsi fanta sprite guarana kr bebida',
  agua: 'agua',
  jugo: 'jugo nectar frugos pulp refresco chicha',
  cerveza: 'cerveza chela pilsen cristal cusquena',
  licor: 'vino ron pisco licor vodka',
  pan: 'pan biscocho bizcocho paneton tostada torta queque keke empanada',
  huevo: 'huevo',
  fideo: 'fideo tallarin spaghetti pasta macarron',
  galleta: 'galleta wafer soda oreo casino',
  chocolate: 'chocolate sublime triangulo cocoa milo',
  caramelo: 'caramelo dulce chupetin chicle gomita golosina toffee',
  snack: 'papita chizito cuate snack chifle doritos piqueo canchita mani habas',
  helado: 'helado marciano chupete adoquin',
  papa: 'papa camote yuca olluco',
  cebolla: 'cebolla ajo',
  tomate: 'tomate rocoto aji',
  zanahoria: 'zanahoria verdura apio choclo zapallo lechuga culantro',
  limon: 'limon naranja mandarina',
  platano: 'platano',
  fruta: 'manzana fruta pera durazno mango papaya uva palta sandia',
  pollo: 'pollo gallina carne pescado menudencia',
  embutido: 'hotdog salchicha jamonada jamon chorizo mortadela embutido',
  queso: 'queso mantequilla margarina',
  yogurt: 'yogurt yogur gelatina flan mazamorra',
  cafe: 'cafe te manzanilla infusion anis',
  sal: 'sal sillao vinagre sazonador ajinomoto comino pimienta oregano condimento cubito',
  salsa: 'salsa mayonesa ketchup mostaza',
  jabon: 'jabon',
  detergente: 'detergente ace bolivar ariel opal lavavajilla ayudin suavizante',
  lejia: 'lejia clorox desinfectante limpiatodo cera insecticida acido',
  shampoo: 'shampoo champu acondicionador crema colonia desodorante talco',
  papel: 'papel higienico servilleta toalla panal',
  cepillo: 'cepillo dental kolynos colgate dento',
  vela: 'vela fosforo encendedor',
  pila: 'pila bateria foco',
  cigarro: 'cigarro cigarrillo hamilton marlboro',
  bolsa: 'bolsa descartable vaso plato cuchara tecnopor',
  cuaderno: 'cuaderno lapicero lapiz borrador hoja plumon regla goma',
  mascota: 'perro gato croqueta ricocan mimaskot',
};

/** palabra → dibujo */
export const PALABRAS = Object.fromEntries(
  Object.entries(POR_DIBUJO).flatMap(([dibujo, palabras]) => palabras.split(' ').map((p) => [p, dibujo])),
);

/** La primera palabra conocida manda: «Papel higiénico», «Papa amarilla» y «Salsa de tomate» no se confunden. */
export function dibujoDe(nombre) {
  if (/\bpasta dental\b/.test(normalizarTexto(nombre))) return 'cepillo'; // no es un fideo
  for (const palabra of normalizarTexto(nombre).split(/[^a-z0-9]+/)) {
    const clave = [palabra, palabra.replace(/s$/, ''), palabra.replace(/es$/, '')].find((p) => Object.hasOwn(PALABRAS, p));
    if (clave) return PALABRAS[clave];
  }
  return null;
}
