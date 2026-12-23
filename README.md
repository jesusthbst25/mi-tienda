<p align="center">
  <a href="https://jesusthbst25.github.io/mi-tienda/"><img src="sitio/portada.jpg" alt="Mi Tienda. Cobra, apunta los fiados y te avisa en voz alta cuando te yapean." width="820"></a>
</p>

# Mi Tienda

[![Pruebas](https://github.com/jesusthbst25/mi-tienda/actions/workflows/pruebas.yml/badge.svg)](https://github.com/jesusthbst25/mi-tienda/actions/workflows/pruebas.yml)
[![Read it in English](https://img.shields.io/badge/README-English-1b5e55)](README.en.md)

App para el vendedor de una bodega peruana. Cobra, apunta los fiados, lleva la caja y se da cuenta sola cuando un cliente paga por Yape. Es para Android, funciona sin internet y está instalada en el celular de una bodega de verdad.

**[Pruébala en el navegador](https://jesusthbst25.github.io/mi-tienda/probar.html)**, con una tienda inventada, o **[descárgala para Android](https://jesusthbst25.github.io/mi-tienda/)**.

<p align="center"><img src="docs/imagenes/demo.gif" alt="La app cobra sola cuando llega un Yape, entiende «tres panes, una leche y dos Inca Kola», lee códigos de barras y muestra la caja del día." width="320"></p>

## El problema

En una bodega se cobra en efectivo, por Yape y al fiado, a veces en el mismo minuto y con las manos ocupadas. Con Yape hay que dejar todo para mirar si la plata llegó de verdad. Los fiados viven en un cuaderno. Y al cerrar, nadie sabe con seguridad cuánta plata debería haber en la caja.

Mi Tienda junta todo eso en un solo celular con una regla: escribes el número, tocas un botón, listo. Y si te equivocas, «Deshacer».

## Qué hace

| Vender | Yape | Caja | Fiados |
|:---:|:---:|:---:|:---:|
| <img src="sitio/capturas/vender.webp" alt="La cuenta con leche y pan, los productos y el teclado" width="190"> | <img src="sitio/capturas/pagado.webp" alt="¡Pagado!, con el nombre y el código del Yape" width="190"> | <img src="sitio/capturas/caja.webp" alt="Lo vendido hoy y la plata que debe haber en la caja" width="190"> | <img src="sitio/capturas/fiados.webp" alt="Los clientes y cuánto debe cada uno" width="190"> |

- **Vender.** Escribes cuánto es, tocas los productos, lees su código de barras o lo dices: «dos panes y una leche».
- **Yape.** No hay botón. La app lee el aviso, dice en voz alta quién pagó y cuánto, y cobra la cuenta de ese monto.
- **Caja.** Cuánto se vendió y cuánta plata debe haber. Al cerrar el día dice si cuadra, si falta o si sobra.
- **Fiados.** El cuaderno de quién debe cuánto, con recordatorio por WhatsApp.
- **Precios.** Trae 623 productos de bodega, 614 con foto, y reconoce 3,356 códigos de barras. El vendedor solo pone sus precios.

## Lo más interesante del código

- **Cada Yape cuenta una sola vez.** El aviso puede llegar repetido, llegar con la app cerrada, o el celular puede apagarse a medio guardar. Cada pago tiene una huella propia, y Android no lo da por entregado hasta que la pantalla confirma que lo guardó. [YapeListenerService.java](android/app/src/main/java/pe/mitienda/vendedor/YapeListenerService.java), [estado.js](web/js/datos/estado.js)
- **Un lector de códigos de barras hecho desde cero.** Mide las barras con más detalle que un píxel. Si están borrosas y se juntan, compara la forma de cada número con la que tendría vista así. [barras.js](web/js/logica/barras.js)
- **Entiende pedidos hablados.** «Medio kilo de arroz y un sol de ajo» son dos productos, uno por peso y otro por plata. Compara las palabras por cómo suenan y, si duda, pregunta una vez y se acuerda. [hablar.js](web/js/logica/hablar.js)
- **No pide permiso de internet.** Las ventas de la tienda no tienen por dónde salir de la app. [AndroidManifest.xml](android/app/src/main/AndroidManifest.xml)
- **Cero dependencias.** Ni framework, ni librerías, ni Gradle. El APK se arma con las herramientas del SDK de Android y un solo script. [build-apk.sh](android/build-apk.sh)
- **La plata va en céntimos enteros,** nunca en decimales, para que las sumas den exacto. [dinero.js](web/js/logica/dinero.js)

El porqué de cada decisión está en [Cómo funciona por dentro](docs/como-funciona.md).

## Cómo está armada

En verde, lo que hace Android con Java. En amarillo, la app web con JavaScript.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 28, "rankSpacing": 34}}}%%
flowchart TB
  aviso([Llega un aviso de Yape]) --> lector[Lee y entiende el aviso]
  lector --> espera[(Yapes por entregar)]
  lector --> voz[Lo dice en voz alta]
  espera -->|entrega| reglas[Reglas de la tienda]
  reglas -->|confirma| espera
  reglas <--> datos[(Datos, en IndexedDB)]
  reglas --> pantallas[Pantallas]
  datos --> copia[(Copia de seguridad)]

  classDef android fill:#1b6b60,stroke:#0f4a42,color:#ffffff
  classDef web fill:#ffc928,stroke:#c98f00,color:#12312e
  class aviso,lector,espera,voz,copia android
  class reglas,datos,pantallas web
```

| Carpeta | Qué hay |
|---|---|
| [web/](web) | La app: pantallas, reglas y datos. En un navegador funciona sola. |
| [android/](android) | La parte de Android: lee los avisos, habla, guarda la copia y muestra `web/`. |
| [tests/web/](tests/web) y [android/app/src/test/](android/app/src/test/java/pe/mitienda/vendedor) | Las pruebas. |
| [sitio/](sitio) | La página de descarga y la demostración. |
| [herramientas/](herramientas) | Servidor local, armado de la página, logo y capturas. |
| [docs/](docs) | La guía de uso y las explicaciones. |

## Pruebas

Son más de 180 y cuidan lo que no puede fallar: que las cuentas cuadren, que un Yape no se cuente dos veces, que los fiados sumen bien, que una copia dañada no borre nada. Corren solas en cada cambio, junto con el armado del APK.

```bash
npm test                  # las reglas de la tienda (JavaScript)
bash android/probar.sh    # la lectura de los avisos de Yape (Java)
```

## Correrla en tu computadora

Necesitas Node 22 o más nuevo. No hay nada que instalar.

```bash
npm run web               # la app, en http://localhost:5173
```

Para armar `MiTienda.apk` hacen falta Java 21 y el SDK de Android 36, en Linux o en Windows con Git Bash:

```bash
ANDROID_SDK=/ruta/al/sdk JDK=/ruta/al/jdk bash android/build-apk.sh
```

La primera vez crea una llave para firmar en `android/llave/`. Guárdala bien: sin ella no se puede actualizar una app ya instalada.

## Lo que no hace

- **No junta dos celulares.** No hay servidor: cada celular lleva su propia cuenta.
- **En iPhone no detecta los Yapes.** iOS no deja que una app lea los avisos de otra. Lo demás funciona desde el navegador.
- **No adivina.** Si un aviso trae un monto pero no queda claro que sea un pago, no lo anota: pide revisarlo.
- **Se probó en un solo modelo,** un Galaxy S24 Ultra. Está hecha para Android 7 o más nuevo, pero en otros celulares falta comprobarla.

## Cómo se hizo

El código se escribió con [Claude Code](https://claude.com/claude-code), un asistente de programación con IA. El problema, qué hace la app y qué no, la regla de que sea fácil y las pruebas en el celular de la tienda son de quien la hizo.

## Licencia y créditos

El código es libre, con [licencia MIT](LICENSE). Lo demás tiene la suya:

- **Fotos de productos:** Open Food Facts, Wikimedia Commons y la propia tienda. [De dónde sale cada una](docs/fotos-libres.md).
- **Códigos de barras:** Open Food Facts, Open Beauty Facts y Open Products Facts, con licencia [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- **Letras:** [Erica One](web/fuentes/EricaOne-OFL.txt) y [National Park](web/fuentes/NationalPark-OFL.txt), con licencia OFL.

Es un proyecto independiente. No tiene relación con Yape, con el BCP ni con las marcas que salen en las fotos.
