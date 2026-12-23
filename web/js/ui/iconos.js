// Íconos de línea (24×24) dibujados para la app.
const svg = (contenido) =>
  `<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenido}</svg>`;

export const ICONOS = {
  // Pestañas
  vender: svg('<path d="M5 8h14l1.2 11.2a1.6 1.6 0 0 1-1.6 1.800H5.400a1.600 1.600 0 0 1-1.600-1.800z"/><path d="M8.500 11V7a3.500 3.500 0 0 1 7 0v4"/>'),
  caja: svg('<rect x="3" y="13" width="18" height="8" rx="2"/><path d="M5 13l1.500-6h11L19 13M9 7V3.500h6V7M10 17h4"/>'),
  fiados: svg('<path d="M7 3h11a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 18 21H7z"/><path d="M4 7h4M4 12h4M4 17h4M11.500 8.500h4.500M11.500 12.500h4.500"/>'),
  precios: svg('<path d="M3 11h18M3 21h18M5 11V5.500h4V11M12.500 11V3.500H17V11M6.500 21v-5h5v5M15 21v-6h3v6"/>'),
  // Formas de pago
  efectivo: svg('<rect x="2.500" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.800"/><path d="M6 9.500v5M18 9.500v5"/>'),
  yape: svg('<rect x="6" y="2.500" width="12" height="19" rx="2.500"/><path d="m9 12 2.200 2.200L15.200 10M11 18.500h2"/>'),
  fiado: svg('<path d="M4 20h16M6 16.500V13L15.500 3.500l3.500 3.500L9.500 16.500z"/>'),
  // Lo demás
  ajustes: svg('<path d="M4 7h9M17.500 7H20M4 17h2.500M11 17h9"/><circle cx="15.200" cy="7" r="2.300"/><circle cx="8.800" cy="17" r="2.300"/>'),
  camara: svg('<path d="M4 8h3l1.800-3h6.400L17 8h3a1.500 1.500 0 0 1 1.500 1.500v9A1.500 1.500 0 0 1 20 20H4a1.500 1.500 0 0 1-1.500-1.500v-9A1.500 1.500 0 0 1 4 8z"/><circle cx="12" cy="13.500" r="3.600"/>'),
  codigo: svg('<path d="M3 8V5h3M21 8V5h-3M3 16v3h3M21 16v3h-3M7 9v6M10 9v6M12.5 9v6M15 9v6M17.5 9v6"/>'),
  microfono: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M9 21h6"/>'),
  compras: svg('<path d="M3 4h2.500l2.300 11h10l2.200-8H6.300"/><circle cx="9" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/>'),
  atras: svg('<path d="m15 18-6-6 6-6"/>'),
  cerrar: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  mas: svg('<path d="M12 5v14M5 12h14"/>'),
  listo: svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>'),
  ojo: svg('<path d="M12 8v5M12 16.500v.01"/><circle cx="12" cy="12" r="9"/>'),
  sale: svg('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>'),
  luna: svg('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'),
  whatsapp: svg('<path d="M20 11.500a8 8 0 0 1-11.800 7L4 20l1.500-4.100A8 8 0 1 1 20 11.500z"/><path d="M9 9.500c.3 2 1.600 3.400 3.600 4.200l1-1.100 1.900.8c-.2 1.100-1.200 1.800-2.300 1.600-2.900-.6-5-2.800-5.400-5.600-.1-1 .6-2 1.600-2.200l.9 1.800z"/>'),
};
