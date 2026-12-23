# Cómo funciona por dentro

Para quien quiera leer el código. Cada parte cuenta qué problema había, cómo se resolvió y en qué archivo está.

1. [Que cada Yape cuente una sola vez](#1-que-cada-yape-cuente-una-sola-vez)
2. [Saber qué paga cada Yape](#2-saber-qué-paga-cada-yape)
3. [Entender el aviso](#3-entender-el-aviso)
4. [Leer códigos de barras](#4-leer-códigos-de-barras)
5. [Entender lo que se dice](#5-entender-lo-que-se-dice)
6. [La plata y la caja](#6-la-plata-y-la-caja)
7. [Funcionar sin internet](#7-funcionar-sin-internet)
8. [La copia que se guarda sola](#8-la-copia-que-se-guarda-sola)
9. [Que quepa en cualquier celular](#9-que-quepa-en-cualquier-celular)
10. [Armar el APK sin Gradle](#10-armar-el-apk-sin-gradle)

La app es una web sin framework ([web/](../web)) dentro de un cascarón de Android ([android/](../android)). Así las mismas pantallas y las mismas reglas sirven en Android, en iPhone y en la computadora. En Java va solo lo que una web no puede hacer: leer avisos, hablar con la app cerrada y guardar la copia.

Las reglas están separadas de las pantallas, en [web/js/logica/](../web/js/logica). Son funciones que reciben datos y devuelven datos, y por eso se prueban sin abrir un navegador.

## 1. Que cada Yape cuente una sola vez

Un Yape entra como un aviso del celular. Eso trae tres problemas: Android puede entregar el mismo aviso varias veces, la app puede estar cerrada, y el celular puede apagarse a medio guardar.

```mermaid
sequenceDiagram
  participant Y as App Yape
  participant A as Android (Java)
  participant W as Pantallas (JavaScript)
  participant D as IndexedDB
  Y->>A: Aviso de pago
  A->>A: Calcula su huella y, si ya la tiene, lo ignora
  A->>A: Lo guarda como «sin entregar» y lo dice en voz alta
  A-->>W: Hay Yapes nuevos
  W->>A: Dame los que faltan
  A-->>W: Los pendientes
  W->>D: Guarda la venta y el Yape
  W->>A: Estos ya los guardé
  A->>A: Los marca como entregados
```

La huella es un SHA-256 de la clave del aviso, su hora y su texto.

| Si pasa esto | Resultado |
|---|---|
| Android entrega el mismo aviso otra vez | Tiene la misma huella y se ignora. |
| La app está cerrada | El Yape espera en el celular. Al abrir la app entra en el día en que llegó, no en el de hoy. |
| El celular se apaga antes de confirmar | Android lo entrega de nuevo y la web ve que ya lo tiene. |
| Se apaga entre guardar la venta y guardar el Yape | Al recibirlo otra vez, encuentra la venta con esa huella y solo las une. |
| Un aviso junta varios pagos | Cada línea con monto es un pago, con su propia huella. |

Queda un caso sin cubrir: si Yape publicara otra vez el mismo pago con otra hora, la huella sería distinta y contaría dos veces. No se ha visto que lo haga.

Está en [YapeListenerService.java](../android/app/src/main/java/pe/mitienda/vendedor/YapeListenerService.java), [AvisoYape.java](../android/app/src/main/java/pe/mitienda/vendedor/AvisoYape.java), [ListaEventos.java](../android/app/src/main/java/pe/mitienda/vendedor/ListaEventos.java) y `recibirYape()` en [estado.js](../web/js/datos/estado.js). Se prueba en [AvisoYapeTest.java](../android/app/src/test/java/pe/mitienda/vendedor/AvisoYapeTest.java), [ListaEventosTest.java](../android/app/src/test/java/pe/mitienda/vendedor/ListaEventosTest.java) y [estado.test.js](../tests/web/estado.test.js).

## 2. Saber qué paga cada Yape

Que llegue plata no dice qué se está pagando. La app cobra sola únicamente cuando no hay duda. Si la hay, pregunta.

| Situación | Qué hace la app |
|---|---|
| Llega el monto exacto de la cuenta, después de empezar a escribirla | Cobra la cuenta |
| Es el monto exacto, pero llegó hasta 5 minutos antes | Pregunta, porque puede ser de otro cliente |
| Llega otro monto con la cuenta escrita | Pregunta, porque el cliente pudo redondear |
| No hay ninguna cuenta escrita | Lo anota como venta y lo muestra en una franja |
| Se está anotando el pago de un fiado y coincide el monto o la persona | Lo anota como pago de ese fiado |

Antes de cobrar espera 1.5 segundos sin toques en el teclado. Sin esa espera, el «1» de camino a «15» parecería una cuenta de un sol.

Todo Yape que llega se anota primero como venta. Si después cobra una cuenta, se usa esa misma venta en vez de crear otra. Si era el pago de un fiado, la venta se anula y queda solo el pago. Así la misma plata no entra dos veces, tampoco al deshacer.

Está en [yape.js](../web/js/logica/yape.js) y se prueba en [yape.test.js](../tests/web/yape.test.js).

## 3. Entender el aviso

La app solo mira los avisos de la app Yape; los de otras apps se descartan sin leerlos. De cada uno saca el monto, el nombre y el código, y decide entre tres respuestas:

- **No es un pago recibido.** Habla de una solicitud, de plata que salió o de una promoción, o no trae un monto en soles. Se ignora.
- **Es un pago recibido.** Además del monto, dice «te envió», «te yapeó», «recibiste» o algo parecido.
- **No está claro.** Trae un monto y nada más. Se guarda y se le pide al vendedor que lo revise, pero nunca se cobra con él.

Las palabras se buscan desde donde empiezan: «Puente envió» no es «te envió».

Está en [YapeParser.java](../android/app/src/main/java/pe/mitienda/vendedor/YapeParser.java), que no usa nada de Android y por eso se prueba en la computadora: [YapeParserTest.java](../android/app/src/test/java/pe/mitienda/vendedor/YapeParserTest.java).

## 4. Leer códigos de barras

Algunos celulares traen un lector para la web y otros no. El propio está para que siempre funcione, y si el celular trae el suyo, se turnan. Lee EAN-13, EAN-8 y UPC-A.

1. Pasa 26 líneas por la imagen, 13 a lo ancho y 13 a lo alto. Cada una promedia 5 filas, y así se borra el grano de la cámara.
2. En cada línea busca dónde cambia de claro a oscuro. El límite entre los dos se calcula por tramos, para aguantar sombras, y el punto exacto del cambio se estima entre un píxel y el siguiente.
3. Un número son cuatro franjas que juntas miden 7 unidades. Compara esas cuatro medidas con las de cada número y acepta una solo si se parece bastante y le gana con ventaja a la segunda.
4. Si las barras están tan juntas o borrosas que no se pueden medir, cambia de método. Calcula cómo se vería cada número así de borroso y busca cuál se parece más.
5. Para darlo por bueno tiene que cuadrar el último número, que se calcula con los demás. También tienen que coincidir dos líneas de la misma imagen y dos imágenes seguidas.

El paso 5 importa más que los otros: un código mal leído cobra el producto equivocado, y eso es peor que no leer nada. Por eso una de las pruebas revisa que no invente códigos donde no los hay.

Está en [barras.js](../web/js/logica/barras.js) y se prueba en [barras.test.js](../tests/web/barras.test.js).

## 5. Entender lo que se dice

El dictado del celular convierte la voz en texto. La app hace el resto: pasar de «dos panes, medio kilo de arroz y un sol de ajo» a tres productos con su cantidad.

- **Separa los pedidos** aunque se digan de corrido, sin pausas ni «y».
- **Entiende tres formas de pedir:** por unidad, por peso y por plata.
- **Compara por cómo suena.** «Inka cola» e «Inca Kola» quedan iguales al pasar cada palabra a su sonido en español. También perdona una letra de diferencia en palabras de cinco o más.
- **Lo exacto gana.** «Pan» es Pan, aunque la tienda también venda Pan Bimbo.
- **Si duda, pregunta.** Con tres leches en el estante, «una leche» muestra las tres. La respuesta se recuerda para la próxima.

El dictado suele dar varias versiones de lo que oyó, y la app se queda con la que mejor calza con los productos de la tienda.

La app no pide permiso de micrófono, porque quien escucha es el dictado del celular. Está en [hablar.js](../web/js/logica/hablar.js) y se prueba en [hablar.test.js](../tests/web/hablar.test.js).

## 6. La plata y la caja

Los montos se guardan en céntimos enteros. Con decimales, 0.10 + 0.20 da 0.30000000000000004, y en una caja eso termina siendo un céntimo que no cuadra.

La plata que debe haber es lo que quedó de ayer, más lo vendido en efectivo, más los fiados pagados en efectivo, menos lo que se sacó.

- **El día cambia a las 4 de la mañana,** no a medianoche. La venta de la 1 a. m. es de la noche anterior.
- **No hay que abrir la caja.** El día empieza con la primera venta y con lo que quedó de ayer.
- **Si nadie cierra,** el día se cierra solo y queda marcado como «Sin contar».
- **Ninguna venta se borra.** Si se deshace, queda marcada como anulada y deja de sumar.

Está en [dinero.js](../web/js/logica/dinero.js), [caja.js](../web/js/logica/caja.js) y [estado.js](../web/js/datos/estado.js).

## 7. Funcionar sin internet

En Android, las pantallas van dentro del APK y se muestran desde ahí. La app no pide el permiso de internet, así que no puede mandar nada aunque quisiera. Lo único que sale es lo que el vendedor comparte con un toque, por ejemplo un recordatorio por WhatsApp, y la copia que Android guarda en la cuenta de Google de esa persona.

En un navegador, un service worker guarda la app la primera vez que se abre. Con internet trae lo último; si tarda más de 3 segundos o el servidor contesta con un error, usa lo guardado. Las fotos de los productos se guardan la primera vez que se ven; mientras tanto, sin internet, sale su dibujo. Está en [sw.js](../web/sw.js) y se prueba en [sw.test.js](../tests/web/sw.test.js).

La primera visita todavía no tiene nada guardado, y los módulos son todo o nada: si falta uno, la app no arranca. Por eso [index.html](../web/index.html) lleva un guion corto que nota el archivo que faltó, vuelve a cargar durante 10 segundos y, si no hay forma, lo dice y ofrece un botón. Va escrito en la misma página, para que no pueda faltar él también. Se prueba en [arranque.test.js](../tests/web/arranque.test.js).

## 8. La copia que se guarda sola

Pedirle al vendedor que guarde una copia no funciona: se olvida. La app la guarda en tres lados sin preguntar.

| Dónde | Cuándo | Para qué |
|---|---|---|
| En la app | Cada 5 minutos si hubo cambios, y al salir | De aquí sale la copia de Google |
| En Descargas | Una vez al día, desde Android 10 | Queda aunque se borre la app |
| En su cuenta de Google | De noche, si el celular tiene encendida la copia de Google | Pasa sola a un celular nuevo |

Al recuperarla, primero se revisa que el archivo esté sano y después se reemplaza todo en una sola operación. Si algo falla a la mitad, queda lo que había.

Está en [Respaldo.java](../android/app/src/main/java/pe/mitienda/vendedor/Respaldo.java), [respaldo.js](../web/js/logica/respaldo.js) e `importar()` en [db.js](../web/js/datos/db.js).

## 9. Que quepa en cualquier celular

La pantalla de vender tiene que mostrar a la vez la cuenta, los productos, el teclado y los botones de cobrar. No puede desplazarse, porque un botón de cobrar escondido es un cliente esperando.

El espacio libre depende del celular, pero también de si está la franja morada de un Yape. Por eso el diseño no mira el alto de la pantalla, sino el alto que le queda a esa parte, con [container queries](https://developer.mozilla.org/es/docs/Web/CSS/CSS_containment/Container_queries) de CSS. Está en [app.css](../web/css/app.css).

## 10. Armar el APK sin Gradle

La app no usa ninguna librería, así que Gradle solo sumaría descargas y espera. [build-apk.sh](../android/build-apk.sh) llama directo a las herramientas del SDK:

1. Corre las pruebas de Java. Si una falla, no sigue.
2. `aapt2` prepara los recursos, y `aapt` mete las pantallas.
3. `javac` compila y `d8` lo convierte al formato de Android.
4. `zipalign` alinea y `apksigner` firma.
5. Revisa la firma y que estén todos los archivos, con sus rutas bien escritas.

El último paso existe porque, en Windows, `aapt2` guardaba `js\app.js` en vez de `js/app.js`. El APK se armaba sin errores, pero en el celular la app habría abierto en blanco.

Las pruebas de Java corren con un [JUnit mínimo](../android/herramientas/junit-mini) propio, por la misma razón: no descargar nada.
