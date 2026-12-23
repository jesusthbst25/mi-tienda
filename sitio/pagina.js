// La página de descarga: enciende la demostración donde hay espacio y acompaña al que está instalando.
import { encenderCelular } from './celular.js';

const elemento = (id) => document.getElementById(id);

// En iPhone no se instala un APK: se ofrece la versión para navegador.
if (/iPhone|iPad|iPod/.test(navigator.userAgent)) document.documentElement.classList.add('es-iphone');

elemento('descargar').addEventListener('click', () => {
  elemento('instalar').classList.add('bajando');
  elemento('ya-baja').textContent = 'Ya se está descargando. Sigue con el paso 2.';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => elemento('instalar').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }), 700);
});

// El celular de la fachada solo está en pantallas anchas (igual que en pagina.css): en las demás no se descarga.
const cabe = matchMedia('(min-width: 1000px)');
const encenderSiCabe = () => cabe.matches && encenderCelular();
cabe.addEventListener('change', encenderSiCabe);
encenderSiCabe();
