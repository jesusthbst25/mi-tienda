// Los controles que están fuera del celular: el botón «Que llegue un Yape» y el permiso para hablar.
const elemento = (id) => document.getElementById(id);

/** Enciende la app de demostración dentro de su marco y conecta el botón apenas está lista. */
export function encenderCelular() {
  const demo = elemento('demo');
  const boton = elemento('yape');
  if (demo.src) return;
  demo.addEventListener('load', async () => {
    const demostracion = await demo.contentWindow.demostracion;
    if (!demostracion) return;
    boton.disabled = false;
    boton.onclick = () => demostracion.yape({ voz: elemento('voz').checked });
  });
  demo.src = 'demo/';
}
