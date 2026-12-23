// Enciende la demostración: la app de verdad, sin cambiarle nada, con una tienda inventada y un celular de mentira.
// herramientas/armar-sitio.js copia esta carpeta junto a la app: por eso los módulos de la app están en ../js/.
import * as db from '../js/datos/db.js';
import { delCatalogo } from '../js/datos/catalogo.js';
import { resumenTurno, resultadoCuadre } from '../js/logica/caja.js';
import { tiendaDeEjemplo } from './datos.js';
import { ponerTelefono } from './telefono.js';

const UN_DIA = 24 * 60 * 60_000;
const BASE = 'mi-tienda-demo-';

// Quienes yapean cuando hay una cuenta escrita, y cuando no hay. La señora Carmen debe: la app pregunta si es su fiado.
const PAGAN = [['Rosa Per*', '471'], ['Luis Ram*', '208'], ['Marta Hua*', '790']];
const SUELTOS = [[800, 'Jorge Sal*', '935'], [1500, 'Carmen Que*', '342'], [450, 'Ana Tor*', '057']];

/** Cada visita usa su propia base de datos: ni toca la tienda de verdad de esta misma página, ni ve la de otra visita. */
async function baseAparte() {
  const abrir = indexedDB.open.bind(indexedDB);
  const nombre = `${BASE}${Date.now()}`;
  indexedDB.open = (_nombre, version) => abrir(nombre, version);
  addEventListener('pagehide', () => indexedDB.deleteDatabase(nombre));
  const todas = (await indexedDB.databases?.().catch(() => [])) ?? [];
  for (const { name } of todas) {
    if (name.startsWith(BASE) && Date.now() - Number(name.slice(BASE.length)) > UN_DIA) indexedDB.deleteDatabase(name);
  }
}

async function encender() {
  await baseAparte();
  const telefono = ponerTelefono();
  await db.abrir();
  await db.importar(tiendaDeEjemplo(Date.now(), { delCatalogo, resumenTurno, resultadoCuadre }));
  location.replace('#/vender');
  await import('../js/app.js');
  const { cuenta, agregarAlTotal } = await import('../js/pantallas/vender.js');
  const { redibujar } = await import('../js/ui/componentes.js');

  // Empieza con una cuenta a medio armar, para que el primer Yape ya tenga qué pagar.
  agregarAlTotal(450, 'Leche Gloria azul', 'p-gloria-azul');
  for (let i = 0; i < 6; i += 1) agregarAlTotal(30, 'Pan', 'p-pan');
  redibujar();

  let van = 0;
  let sueltos = 0;
  const yape = ({ voz = false } = {}) => {
    const { total } = cuenta();
    if (total) {
      const [nombre, codigo] = PAGAN[van++ % PAGAN.length];
      telefono.llegaYape({ monto: total, nombre, codigo, voz });
    } else {
      const [monto, nombre, codigo] = SUELTOS[sueltos++ % SUELTOS.length];
      telefono.llegaYape({ monto, nombre, codigo, voz });
    }
  };
  return { yape };
}

// Los controles («Que llegue un Yape») están en la página de afuera. Quien llega aquí directo, va a esa página.
if (window.self === window.top) location.replace('../probar.html');
else {
  window.demostracion = encender().catch((error) => {
    console.error(error);
    window.reintentar(); // está en la portada de la app
  });
}
