// Dibujos de productos (64 × 64, todos apoyados en y = 60 para que se paren en el estante).
import { dibujoDe } from '../logica/dibujo.js';
import { escapar } from './escapar.js';

const T = '#12312e';
const SOMBRA = 'rgba(18,49,46,.16)';
const BRILLO = 'rgba(255,255,255,.45)';

const saco = (color, dentro) => `<path d="M17 10h30l-2 6 5 41a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3l5-41z" fill="${color}"/>
  <path d="M42 10h5l-2 6 5 41a3 3 0 0 1-3 3h-7z" fill="${SOMBRA}"/><path d="M19 16h26" stroke="${T}" stroke-width="2" opacity=".35"/>${dentro}`;

const botella = (color, tapa, dentro) => `<path d="M27 9h10v8c0 4 8 7 8 15v25a3 3 0 0 1-3 3H22a3 3 0 0 1-3-3V32c0-8 8-11 8-15z" fill="${color}"/>
  <path d="M35 9h2v8c0 4 8 7 8 15v25a3 3 0 0 1-3 3h-4V32c0-7-3-10-3-15z" fill="${SOMBRA}"/><rect x="26" y="4" width="12" height="7" rx="2" fill="${tapa}"/>${dentro}`;

const lata = (color, dentro) => `<path d="M16 14v42c0 5 32 5 32 0V14z" fill="${color}"/><path d="M41 14v44c4-.5 7-1 7-2V14z" fill="${SOMBRA}"/>
  <ellipse cx="32" cy="14" rx="16" ry="5" fill="#dfe8e6"/><ellipse cx="32" cy="14" rx="11" ry="3" fill="#b9c8c5"/>${dentro}`;

const caja = (color, dentro) => `<rect x="13" y="16" width="38" height="44" rx="2" fill="${color}"/><path d="M44 16h5a2 2 0 0 1 2 2v40a2 2 0 0 1-2 2h-5z" fill="${SOMBRA}"/>${dentro}`;

const paquete = (color, dentro) => `<path d="M12 14l3 3 3-3 3 3 3-3 3 3 3-3 2 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3v44l-3-3-3 3-3-3-3 3-3-3-3 3-2-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3z" fill="${color}"/>
  <path d="M44 15l3 2 3-3 3 0v44l-3-3-3 3-3-3z" fill="${SOMBRA}"/>${dentro}`;

const frasco = (color, tapa, dentro) => `<rect x="17" y="20" width="30" height="40" rx="6" fill="${color}"/><path d="M40 20h1a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6h-1z" fill="${SOMBRA}"/>
  <rect x="20" y="10" width="24" height="11" rx="3" fill="${tapa}"/>${dentro}`;

export const DIBUJOS = {
  arroz: saco('#ffffff', '<rect x="20" y="25" width="24" height="24" rx="3" fill="#1e63c4"/><path d="M27 41l3-6M32 43l2-7M37 41l-1-7M29 33l2-3M35 31l1-3" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
  azucar: saco('#ffe9ee', '<circle cx="32" cy="37" r="12" fill="#e0457b"/><rect x="26" y="32" width="7" height="7" rx="1" fill="#fff"/><rect x="32" y="36" width="7" height="7" rx="1" fill="#ffd3e0"/>'),
  menestra: saco('#e9c48b', '<ellipse cx="25" cy="33" rx="3.4" ry="2.5" fill="#7a3b22"/><ellipse cx="34" cy="30" rx="3.4" ry="2.5" fill="#a65631"/><ellipse cx="39" cy="38" rx="3.4" ry="2.5" fill="#7a3b22"/><ellipse cx="29" cy="42" rx="3.4" ry="2.5" fill="#a65631"/><ellipse cx="37" cy="48" rx="3.4" ry="2.5" fill="#7a3b22"/><ellipse cx="25" cy="51" rx="3.4" ry="2.5" fill="#7a3b22"/>'),
  aceite: botella('#ffcf33', '#c0302a', '<rect x="19" y="35" width="26" height="15" fill="#fff"/><path d="M32 37c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z" fill="#f2a900"/>'),
  leche: lata('#ffffff', '<path d="M16 26c8 6 24 6 32 0v20c-8 6-24 6-32 0z" fill="#d8322b"/><path d="M26 36a6 6 0 0 1 12 0c0 6-3 9-6 9s-6-3-6-9z" fill="#fff"/><circle cx="29.5" cy="37" r="1.3" fill="#12312e"/><circle cx="34.5" cy="37" r="1.3" fill="#12312e"/>'),
  atun: '<path d="M8 36v18c0 8 48 8 48 0V36z" fill="#1e63c4"/><path d="M46 38v20c6-1 10-2 10-4V36z" fill="rgba(18,49,46,.16)"/><ellipse cx="32" cy="36" rx="24" ry="8" fill="#dfe8e6"/><ellipse cx="32" cy="36" rx="17" ry="5" fill="#b9c8c5"/><path d="M20 50c5-5 13-5 17 0-4 5-12 5-17 0zm16 0l6-4v8z" fill="#fff"/>',
  gaseosa: botella('#5b2a1e', '#58c0a4', '<rect x="19" y="33" width="26" height="16" fill="#58c0a4"/><g fill="#fff"><circle cx="26" cy="44" r="2.500"/><circle cx="32" cy="39" r="3"/><circle cx="38" cy="43.500" r="2"/><circle cx="30" cy="45.500" r="1.300"/></g>'),
  agua: botella('#a9dcf2', '#1e63c4', '<rect x="19" y="33" width="26" height="14" fill="#1e63c4"/><path d="M21 42c3-4 5-4 7.500 0s5 4 7.500 0 4-3 7-1" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>'),
  jugo: caja('#ff9d2e', '<path d="M39 16l5-11 5 1" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="31" cy="39" r="11" fill="#fff"/><circle cx="31" cy="39" r="8.500" fill="#ff7a00"/><path d="M31 31v16M23 39h16M25.500 33.500l11 11M36.500 33.500l-11 11" stroke="#fff" stroke-width="1.500"/>'),
  cerveza: botella('#7a4a12', '#ffc928', '<rect x="19" y="34" width="26" height="15" fill="#ffc928"/><path d="M25 41.500h14" stroke="#7a4a12" stroke-width="4"/>'),
  licor: botella('#5a1236', '#12312e', '<rect x="19" y="34" width="26" height="16" fill="#fff4d6"/><circle cx="29" cy="40" r="2.500" fill="#5a1236"/><circle cx="35" cy="40" r="2.500" fill="#5a1236"/><circle cx="32" cy="44.500" r="2.500" fill="#5a1236"/>'),
  pan: '<ellipse cx="32" cy="45" rx="25" ry="15" fill="#e7a24a"/><path d="M8 48c6 14 42 14 48 0-3 8-12 12-24 12S11 56 8 48z" fill="#b9732a"/><path d="M13 42c9 5 29 5 38 0" stroke="#fbe0b0" stroke-width="5" fill="none" stroke-linecap="round"/>',
  huevo: '<path d="M21 26c7 0 12 11 12 20 0 8-5 13-12 13S9 54 9 46c0-9 5-20 12-20z" fill="#f3c79f"/><path d="M42 21c8 0 13 13 13 23 0 9-5 15-13 15s-13-6-13-15c0-10 5-23 13-23z" fill="#fff"/><path d="M37 30c-2 3-3 7-3 11" stroke="#dfe8e6" stroke-width="3" fill="none" stroke-linecap="round"/>',
  fideo: '<path d="M22 6l-3 26h26L42 6z" fill="#f7cf62"/><path d="M26 7l-2 24M31 6v25M36 6l1 25M40 7l3 24" stroke="#d99a1b" stroke-width="1.800"/><path d="M17 30h30l4 27a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill="#1e63c4"/><rect x="21" y="38" width="22" height="13" rx="2" fill="#fff"/><path d="M25 45c3-4 5 4 8 0s4 3 6 0" stroke="#d99a1b" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  galleta: '<circle cx="32" cy="37" r="23" fill="#d99548"/><circle cx="32" cy="35" r="21" fill="#ebb26a"/><g fill="#5b2a1e"><circle cx="25" cy="27" r="3.200"/><circle cx="39" cy="29" r="3.200"/><circle cx="31" cy="38" r="3.200"/><circle cx="21" cy="42" r="3.200"/><circle cx="42" cy="43" r="3.200"/></g>',
  chocolate: '<rect x="16" y="8" width="32" height="52" rx="3" fill="#5b2a1e"/><path d="M32 10v18M18 19h28" stroke="#7d4331" stroke-width="2.500"/><path d="M16 28l5 4 6-4 5 4 6-4 5 4 5-4v29a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3z" fill="#1e63c4"/><path d="M22 47h20" stroke="#ffc928" stroke-width="6" stroke-linecap="round"/>',
  caramelo: '<path d="M4 28l14 9-14 10zM60 28l-14 9 14 10z" fill="#ff7fb0"/><circle cx="32" cy="38" r="17" fill="#e0457b"/><path d="M32 21c-8 9-8 25 0 34M32 21c8 9 8 25 0 34M15 38c9-6 25-6 34 0" stroke="#fff" stroke-width="3.500" fill="none"/>',
  snack: paquete('#ffc928', '<path d="M22 40c2-9 18-9 20 0 1 7-21 7-20 0z" fill="#f2a24a"/><path d="M25 38c3-3 11-3 14 0" stroke="#fff4d6" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M22 25h20" stroke="#c0302a" stroke-width="6" stroke-linecap="round"/>'),
  helado: '<rect x="28.500" y="44" width="7" height="16" rx="3" fill="#e2b77c"/><path d="M17 23a15 15 0 0 1 30 0v23a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill="#ff7fb0"/><path d="M17 23a15 15 0 0 1 30 0v8c-3 5-6-1-9 3s-6-1-9 2-8 0-12-3z" fill="#7a3b22"/><path d="M24 17v8" stroke="rgba(255,255,255,.45)" stroke-width="4" stroke-linecap="round"/>',
  papa: '<path d="M12 44c0-11 9-19 20-19 13 0 22 8 22 19 0 10-9 16-22 16-12 0-20-6-20-16z" fill="#d5a259"/><path d="M50 34c3 3 4 6 4 10 0 10-9 16-22 16-6 0-11-1.500-14.500-4C36 58 48 50 50 34z" fill="rgba(18,49,46,.16)"/><g fill="#8f6127"><circle cx="24" cy="38" r="1.800"/><circle cx="34" cy="33" r="1.800"/><circle cx="41" cy="43" r="1.800"/><circle cx="29" cy="49" r="1.800"/></g>',
  cebolla: '<path d="M30 16c1-5 0-7-2-11M34 16c0-5 2-8 5-10" stroke="#5e8f3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 14c4 9 21 12 21 28 0 11-9 18-21 18s-21-7-21-18c0-16 17-19 21-28z" fill="#a3316b"/><path d="M32 16c-9 12-10 32 0 44M32 16c9 12 10 32 0 44" stroke="#d57aa8" stroke-width="2.500" fill="none"/>',
  tomate: '<path d="M10 41c0-12 9-18 22-18s22 6 22 18c0 11-9 19-22 19s-22-8-22-19z" fill="#e23b2e"/><path d="M19 33c2-3 4-4 7-5" stroke="rgba(255,255,255,.45)" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M32 26l-11-4 8-2 1-8 5 7 9-1-6 5 3 6z" fill="#3c8a3a"/>',
  zanahoria: '<path d="M32 20C24 12 24 7 25 4M32 20c0-8 1-12 3-16M32 20c7-6 9-9 11-13" stroke="#3c8a3a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 24c4-6 20-6 24 0 2 12-6 32-12 36-6-4-14-24-12-36z" fill="#f47c20"/><path d="M22 32h7M35 38h7M25 46h6" stroke="#c4570b" stroke-width="2.400" stroke-linecap="round"/>',
  limon: '<path d="M8 42c4-14 15-19 24-19s20 5 24 19c-4 13-15 18-24 18S12 55 8 42z" fill="#8cc63f"/><circle cx="32" cy="42" r="14" fill="#f3f9d8"/><path d="M32 28v28M18 42h28M22 32l20 20M42 32L22 52" stroke="#b7d96a" stroke-width="2.500"/><circle cx="32" cy="42" r="14" fill="none" stroke="#5f9422" stroke-width="2.500"/>',
  platano: '<path d="M46 8l5 1c5 20-6 44-34 48-5 1-7-5-3-8C32 42 45 30 46 8z" fill="#ffd23e"/><path d="M51 9c5 20-6 44-34 48-3 .600-5-1-5.500-3C36 53 51 34 51 9z" fill="#e5a90f"/><path d="M45 5h7l-1 6h-5z" fill="#6b4a1a"/>',
  fruta: '<path d="M32 24c0-8 3-13 8-16" stroke="#6b4a1a" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M34 16c5-6 11-6 14-4-2 6-8 8-14 4z" fill="#3c8a3a"/><path d="M32 25c6-5 21-4 21 13 0 12-8 22-14 22-3 0-4-1.500-7-1.500S28 60 25 60c-6 0-14-10-14-22 0-17 15-18 21-13z" fill="#d8322b"/><path d="M18 35c1-3 3-5 6-5" stroke="rgba(255,255,255,.45)" stroke-width="4" stroke-linecap="round" fill="none"/>',
  pollo: '<path d="M41 40l11 12" stroke="#fff4e4" stroke-width="7" stroke-linecap="round"/><circle cx="54" cy="51" r="4.500" fill="#fff4e4"/><circle cx="50" cy="56" r="4.500" fill="#fff4e4"/><path d="M12 22c5-11 22-14 31-3 8 10 6 23-2 26-6 3-12 2-18 0C12 41 8 32 12 22z" fill="#d07a2c"/><path d="M17 25c3-6 10-8 15-6" stroke="#f2b36a" stroke-width="4" stroke-linecap="round" fill="none"/>',
  embutido: '<path d="M10 38c2 14 42 14 44 0" stroke="#c8462f" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M12 36c4 8 36 8 40 0" stroke="#f0937c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M6 30l3 6M58 30l-3 6" stroke="#8f2c1a" stroke-width="4" stroke-linecap="round"/>',
  queso: '<path d="M6 38L46 18c6 4 10 11 12 20z" fill="#ffe08a"/><path d="M6 38h52v22H6z" fill="#ffc928"/><g fill="#e0a312"><circle cx="19" cy="48" r="4"/><circle cx="36" cy="53" r="3.500"/><circle cx="46" cy="45" r="3"/><circle cx="43" cy="30" r="2.600"/></g>',
  yogurt: '<path d="M14 20h36l-4 38a2 2 0 0 1-2 2H20a2 2 0 0 1-2-2z" fill="#fff"/><path d="M42 20h8l-4 38a2 2 0 0 1-2 2h-5z" fill="rgba(18,49,46,.16)"/><rect x="11" y="14" width="42" height="7" rx="2" fill="#e0457b"/><path d="M26 34c3-3 9-3 12 0 1 6-3 12-6 14-3-2-7-8-6-14z" fill="#e0457b"/><path d="M28 32l4 3 4-3" stroke="#3c8a3a" stroke-width="2.500" fill="none"/>',
  cafe: frasco('#5b2a1e', '#c0302a', '<rect x="17" y="30" width="30" height="20" fill="#fff4d6"/><path d="M24 37h13v4a6 6 0 0 1-13 0zM37 38h3a2.500 2.500 0 0 1 0 5h-3" fill="#5b2a1e"/>'),
  sal: frasco('#e8f3ff', '#1e63c4', '<g fill="#fff"><circle cx="27" cy="15" r="1.500"/><circle cx="32" cy="15" r="1.500"/><circle cx="37" cy="15" r="1.500"/></g><rect x="17" y="32" width="30" height="16" fill="#1e63c4"/><path d="M26 40h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  salsa: '<path d="M30 4h4l2 11h-8z" fill="#fff"/><path d="M24 14h16v6c4 2 6 5 6 10v27a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V30c0-5 2-8 6-10z" fill="#d8322b"/><path d="M38 14h2v6c4 2 6 5 6 10v27a3 3 0 0 1-3 3h-4V28z" fill="rgba(18,49,46,.16)"/><circle cx="31" cy="40" r="8" fill="#fff"/><path d="M27 40a4 4 0 0 1 8 0c0 3-2 4-4 4s-4-1-4-4z" fill="#d8322b"/>',
  jabon: '<rect x="8" y="32" width="48" height="28" rx="9" fill="#58c0a4"/><rect x="8" y="30" width="48" height="24" rx="9" fill="#8fe0c9"/><rect x="18" y="36" width="28" height="12" rx="5" fill="none" stroke="#fff" stroke-width="2.500"/><circle cx="20" cy="20" r="5" fill="#fff"/><circle cx="32" cy="13" r="3.500" fill="#fff"/><circle cx="41" cy="22" r="4" fill="#fff"/>',
  detergente: paquete('#1e63c4', '<circle cx="32" cy="37" r="13" fill="#fff"/><path d="M32 27l2.500 6 6.500.500-5 4 1.700 6.500-5.700-3.500-5.700 3.500L28 37.500l-5-4 6.500-.500z" fill="#ff9d2e"/>'),
  lejia: '<path d="M24 12h13v8c8 1 11 6 11 13v24a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V33c0-6 3-9 8-12z" fill="#fff"/><path d="M40 21c6 2 8 6 8 12v24a3 3 0 0 1-3 3h-5z" fill="rgba(18,49,46,.16)"/><rect x="23" y="5" width="15" height="8" rx="2" fill="#1e63c4"/><rect x="16" y="37" width="32" height="15" fill="#1e63c4"/><path d="M23 44.500h18" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  shampoo: '<path d="M32 5v9M32 6h9" stroke="#12312e" stroke-width="4" stroke-linecap="round"/><rect x="25" y="13" width="14" height="7" rx="2" fill="#12312e"/><rect x="17" y="19" width="30" height="41" rx="7" fill="#b98ae6"/><path d="M40 19a7 7 0 0 1 7 7v27a7 7 0 0 1-7 7z" fill="rgba(18,49,46,.16)"/><circle cx="31" cy="41" r="8" fill="#fff"/><path d="M31 36c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#b98ae6"/>',
  papel: '<path d="M14 24h36v30c0 8-36 8-36 0z" fill="#fff"/><path d="M42 26v33c5-1 8-3 8-5V24z" fill="rgba(18,49,46,.16)"/><ellipse cx="32" cy="24" rx="18" ry="7" fill="#f1f6f4"/><ellipse cx="32" cy="24" rx="7" ry="2.800" fill="#c98f52"/><path d="M14 38c6 4 12 4 18 5v17c-8 0-18-1-18-6z" fill="#dcefea"/>',
  cepillo: '<rect x="12" y="30" width="38" height="13" rx="3" fill="#fff"/><path d="M12 30h12v13H12z" fill="#d8322b"/><path d="M50 32h6v9h-6z" fill="#1e63c4"/><path d="M8 57h48" stroke="#1e63c4" stroke-width="6" stroke-linecap="round"/><path d="M40 47v7M45 47v7M50 47v7" stroke="#58c0a4" stroke-width="4"/>',
  vela: '<path d="M32 4c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z" fill="#ff9d2e"/><path d="M32 11c2 3 3 4 3 6a3 3 0 0 1-6 0c0-2 1-3 3-6z" fill="#ffe08a"/><path d="M24 28h16v32H24z" fill="#fff"/><path d="M35 28h5v32h-5z" fill="rgba(18,49,46,.16)"/><path d="M24 28h16v7c-2 3-4-1-6 3s-5-1-6 1-4 0-4-2z" fill="#e8dcc0"/>',
  pila: '<rect x="27" y="8" width="10" height="6" rx="1.500" fill="#b9c8c5"/><rect x="20" y="13" width="24" height="47" rx="4" fill="#12312e"/><path d="M20 17a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v14H20z" fill="#f2a900"/><path d="M34 35l-7 11h5l-2 9 8-12h-5z" fill="#ffc928"/>',
  cigarro: caja('#fff', '<path d="M13 28h38v14H13z" fill="#c0302a"/><path d="M22 16V8h5v8M30 16V5h5v11M38 16V9h5v7" fill="#fff"/><path d="M22 11V8h5v3M30 8V5h5v3M38 12V9h5v3" fill="#e2a14c"/>'),
  bolsa: '<path d="M22 24c0-22 20-22 20 0" stroke="#ff7fb0" stroke-width="4.500" fill="none"/><path d="M12 22h40l3 35a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="#ff7fb0"/><path d="M45 22h7l3 35a3 3 0 0 1-3 3h-6z" fill="rgba(18,49,46,.16)"/><path d="M22 36a10 8 0 0 0 20 0" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/>',
  cuaderno: '<rect x="13" y="10" width="38" height="50" rx="3" fill="#1e63c4"/><path d="M13 13a3 3 0 0 1 3-3h5v50h-5a3 3 0 0 1-3-3z" fill="#12312e"/><rect x="26" y="19" width="20" height="13" rx="2" fill="#fff"/><path d="M29 25.500h14" stroke="#1e63c4" stroke-width="2.500"/>',
  mascota: saco('#f47c20', '<circle cx="32" cy="42" r="6" fill="#fff"/><circle cx="24" cy="35" r="3" fill="#fff"/><circle cx="29.500" cy="31" r="3" fill="#fff"/><circle cx="35.500" cy="31" r="3" fill="#fff"/><circle cx="40.500" cy="35" r="3" fill="#fff"/>'),
};

const COLORES_CAJA = ['#ff9d2e', '#58c0a4', '#e0457b', '#1e63c4', '#8a5bd0'];

/** El dibujo del producto; si no se reconoce, una caja con su inicial (siempre del mismo color). */
export function dibujoProducto(nombre) {
  const clave = dibujoDe(nombre);
  let contenido = clave ? DIBUJOS[clave] : null;
  if (!contenido) {
    const texto = String(nombre ?? '').trim();
    const suma = [...texto].reduce((n, letra) => n + letra.codePointAt(0), 0);
    contenido = caja(
      COLORES_CAJA[suma % COLORES_CAJA.length],
      `<path d="M26 16h11v12l-5.500-4-5.500 4z" fill="${BRILLO}"/><text x="31" y="53" text-anchor="middle" font-size="24" font-weight="700" fill="#fff">${escapar([...texto][0]?.toUpperCase() ?? '?')}</text>`,
    );
  }
  return `<svg class="dibujo" viewBox="0 0 64 64" aria-hidden="true">${contenido}</svg>`;
}
