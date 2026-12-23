<p align="center">
  <a href="https://jesusthbst25.github.io/mi-tienda/"><img src="sitio/portada.jpg" alt="Mi Tienda, a point of sale app for Peruvian corner shops" width="820"></a>
</p>

# Mi Tienda

[![Tests](https://github.com/jesusthbst25/mi-tienda/actions/workflows/pruebas.yml/badge.svg)](https://github.com/jesusthbst25/mi-tienda/actions/workflows/pruebas.yml)
[![Leer en español](https://img.shields.io/badge/README-Espa%C3%B1ol-1b5e55)](README.md)

An Android app for the person behind the counter of a Peruvian corner shop. It rings up sales, keeps track of store credit, balances the till, and notices by itself when a customer pays with Yape, a mobile wallet used across Peru. It works offline and is installed on the phone of a real shop.

**[Try it in your browser](https://jesusthbst25.github.io/mi-tienda/probar.html)** with a made-up shop, or **[download it for Android](https://jesusthbst25.github.io/mi-tienda/)**. The app itself is in Spanish.

<p align="center"><img src="docs/imagenes/demo.gif" alt="The app closes a sale when a Yape payment arrives, understands a spoken order, scans barcodes and shows the day's till." width="320"></p>

## The problem

A corner shop takes cash, Yape and store credit, sometimes within the same minute and with busy hands. For every Yape payment, the seller has to stop and check that the money really arrived. Store credit lives in a notebook. At closing time, nobody knows for sure how much cash should be in the till.

Mi Tienda puts all of that on one phone, with one rule: type the number, tap a button, done. And if you slip, there is an Undo.

## What it does

| Selling | Yape | Till | Store credit |
|:---:|:---:|:---:|:---:|
| <img src="sitio/capturas/vender.webp" alt="A bill with milk and bread, the products and the keypad" width="190"> | <img src="sitio/capturas/pagado.webp" alt="Paid, with the name and code of the Yape payment" width="190"> | <img src="sitio/capturas/caja.webp" alt="Today's sales and the cash that should be in the till" width="190"> | <img src="sitio/capturas/fiados.webp" alt="Customers and how much each one owes" width="190"> |

- **Selling.** Type the amount, tap the products, scan a barcode, or just say it: "two breads and a milk".
- **Yape.** There is no button. The app reads the notification, says out loud who paid and how much, and closes the bill for that amount.
- **Till.** How much was sold and how much cash there should be. At closing time it says whether the till balances, is short or is over.
- **Store credit.** Who owes what, with a WhatsApp reminder.
- **Prices.** It ships with 623 products, 614 with a photo, and knows 3,356 barcodes. The seller only fills in prices.

## Interesting parts of the code

- **Each Yape payment counts exactly once.** The notification may be delivered twice, arrive while the app is closed, or the phone may die halfway through saving it. Each payment has its own fingerprint, and the Android side does not mark it as delivered until the web side confirms it was stored. [YapeListenerService.java](android/app/src/main/java/pe/mitienda/vendedor/YapeListenerService.java), [estado.js](web/js/datos/estado.js)
- **A barcode reader written from scratch.** It measures the bars with sub-pixel precision. When they are blurred together, it compares the shape of each digit with what it would look like under that blur. [barras.js](web/js/logica/barras.js)
- **It understands spoken orders.** "Half a kilo of rice and one sol of garlic" is two products, one by weight and one by price. Words are compared by how they sound in Spanish; when in doubt, the app asks once and remembers. [hablar.js](web/js/logica/hablar.js)
- **No internet permission.** The shop's sales have no way out of the app. [AndroidManifest.xml](android/app/src/main/AndroidManifest.xml)
- **Zero dependencies.** No framework, no libraries, no Gradle. The APK is built with the Android SDK tools and a single script. [build-apk.sh](android/build-apk.sh)
- **Money is stored as whole cents,** never as decimals, so sums are always exact. [dinero.js](web/js/logica/dinero.js)

The reasoning behind each decision is in [How it works](docs/como-funciona.md) (in Spanish).

## How it fits together

In green, what Android does in Java. In yellow, the web app in JavaScript.

```mermaid
%%{init: {"flowchart": {"nodeSpacing": 28, "rankSpacing": 34}}}%%
flowchart TB
  notice([A Yape notification arrives]) --> reader[Reads and parses it]
  reader --> queue[(Payments to deliver)]
  reader --> voice[Says it out loud]
  queue -->|delivers| rules[Shop rules]
  rules -->|confirms| queue
  rules <--> data[(Data, in IndexedDB)]
  rules --> screens[Screens]
  data --> backup[(Backup)]

  classDef android fill:#1b6b60,stroke:#0f4a42,color:#ffffff
  classDef web fill:#ffc928,stroke:#c98f00,color:#12312e
  class notice,reader,queue,voice,backup android
  class rules,data,screens web
```

| Folder | Contents |
|---|---|
| [web/](web) | The app: screens, rules and data. It also runs on its own in a browser. |
| [android/](android) | The Android side: reads notifications, speaks, keeps the backup and hosts `web/`. |
| [tests/web/](tests/web) and [android/app/src/test/](android/app/src/test/java/pe/mitienda/vendedor) | The tests. |
| [sitio/](sitio) | The download page and the live demo. |
| [herramientas/](herramientas) | Local server, page builder, logo and screenshots. |
| [docs/](docs) | User guide and explanations, in Spanish. |

## Tests

There are more than 180, and they guard what must not fail: the till adds up, a payment is never counted twice, debts are summed correctly, a damaged backup never wipes the data. They run on every change, along with a full APK build.

```bash
npm test                  # shop rules (JavaScript)
bash android/probar.sh    # notification parsing (Java)
```

## Running it

You need Node 22 or newer. There is nothing to install.

```bash
npm run web               # the app, at http://localhost:5173
```

Building `MiTienda.apk` takes Java 21 and the Android 36 SDK, on Linux or on Windows with Git Bash:

```bash
ANDROID_SDK=/path/to/sdk JDK=/path/to/jdk bash android/build-apk.sh
```

The first build creates a signing key in `android/llave/`. Keep it safe: without it, an installed app cannot be updated.

## What it does not do

- **It does not sync two phones.** There is no server: each phone keeps its own books.
- **On iPhone it cannot detect Yape payments.** iOS does not let an app read another app's notifications. Everything else works from the browser.
- **It does not guess.** If a notification has an amount but is not clearly a payment, the app does not record it and asks the seller to check.
- **It has been tested on one model,** a Galaxy S24 Ultra. It targets Android 7 and newer, but other phones still need checking.

## How it was made

The code was written with [Claude Code](https://claude.com/claude-code), an AI coding assistant. The problem, what the app does and does not do, the rule that it must be easy, and the testing on the shop's phone came from the person who made it.

## License and credits

The code is free under the [MIT license](LICENSE). Everything else has its own:

- **Product photos:** Open Food Facts, Wikimedia Commons and the shop itself. [Where each one comes from](docs/fotos-libres.md).
- **Barcodes:** Open Food Facts, Open Beauty Facts and Open Products Facts, under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- **Typefaces:** [Erica One](web/fuentes/EricaOne-OFL.txt) and [National Park](web/fuentes/NationalPark-OFL.txt), under the OFL.

This is an independent project. It is not affiliated with Yape, with BCP or with any brand shown in the photos.
