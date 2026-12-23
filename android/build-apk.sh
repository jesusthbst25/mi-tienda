#!/usr/bin/env bash
# Arma MiTienda.apk (en la carpeta del proyecto) sin descargar nada:
# usa el SDK de Android y el Java que ya están en la PC.
#   bash android/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"

SDK="${ANDROID_SDK:-/c/Program Files (x86)/Android/android-sdk}"
JDK="${JDK:-/c/Program Files/Android/openjdk/jdk-21.0.8}"
BT="$SDK/build-tools/36.0.0"
PLATAFORMA="$SDK/platforms/android-36/android.jar"

falta() {
  echo "No encuentro $1. Revisa la ruta al principio de android/build-apk.sh." >&2
  exit 1
}
[ -e "$BT/aapt2.exe" ] || [ -e "$BT/aapt2" ] || falta "las build-tools 36.0.0 del SDK de Android"
[ -e "$PLATAFORMA" ] || falta "la plataforma android-36 del SDK"
[ -e "$JDK/bin/javac.exe" ] || [ -e "$JDK/bin/javac" ] || falta "Java (JDK)"

SALIDA="build/apk"
LLAVE="llave/mitienda.keystore"
CLAVE="llave/clave.txt"
rm -rf "$SALIDA"
mkdir -p "$SALIDA/flat" "$SALIDA/clases" "$SALIDA/dex"

echo "1/6 Pruebas de la lógica de Yape"
bash probar.sh > "$SALIDA/pruebas.txt" || { cat "$SALIDA/pruebas.txt"; exit 1; }
tail -1 "$SALIDA/pruebas.txt"

echo "2/6 Recursos y pantallas (web/)"
# En Windows, aapt2 solo reconoce la carpeta del recurso (drawable, values...) si la ruta va con «\».
ruta_local() { cygpath -w "$1" 2>/dev/null || printf '%s' "$1"; }
find app/src/main/res -type f | sort | while IFS= read -r recurso; do
  "$BT/aapt2" compile -o "$SALIDA/flat" "$(ruta_local "$recurso")"
done
"$BT/aapt2" link -o "$SALIDA/base.apk" -I "$PLATAFORMA" \
  --manifest app/src/main/AndroidManifest.xml \
  --min-sdk-version 24 --target-sdk-version 36 \
  "$SALIDA"/flat/*.flat
# Las pantallas van como «assets». No se usa «aapt2 link -A»: en Windows guarda «js\app.js»
# en vez de «js/app.js», y en el celular no se encontrarían.
mkdir -p "$SALIDA/activos"
cp -r ../web "$SALIDA/activos/assets"
(
  cd "$SALIDA/activos"
  mapfile -t ACTIVOS < <(find assets -type f ! -name '.*' | sort)
  "$BT/aapt" add ../base.apk "${ACTIVOS[@]}" > /dev/null
)

echo "3/6 Código Java"
find app/src/main/java -name '*.java' | sort > "$SALIDA/fuentes.txt"
"$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -Xlint:deprecation \
  -bootclasspath "$PLATAFORMA" -d "$SALIDA/clases" @"$SALIDA/fuentes.txt"
"$JDK/bin/jar" cf "$SALIDA/clases.jar" -C "$SALIDA/clases" .
"$JDK/bin/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 24 \
  --lib "$PLATAFORMA" --output "$SALIDA/dex" "$SALIDA/clases.jar"
(cd "$SALIDA/dex" && "$BT/aapt" add ../base.apk classes.dex > /dev/null)

echo "4/6 Alinear"
"$BT/zipalign" -p -f 4 "$SALIDA/base.apk" "$SALIDA/alineado.apk"

echo "5/6 Firmar"
if [ ! -e "$LLAVE" ]; then
  mkdir -p llave
  od -An -tx1 -N18 /dev/urandom | tr -d ' \n' > "$CLAVE"
  "$JDK/bin/keytool" -genkeypair -keystore "$LLAVE" -storetype PKCS12 -alias mitienda \
    -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Mi Tienda, C=PE" \
    -storepass:file "$CLAVE" -keypass:file "$CLAVE" -noprompt
  echo "   Llave nueva en android/llave/. Guarda una copia de esa carpeta: sin ella no se puede actualizar la app."
fi
"$JDK/bin/java" -jar "$BT/lib/apksigner.jar" sign --ks "$LLAVE" --ks-key-alias mitienda \
  --ks-pass "file:$CLAVE" --v4-signing-enabled false --out "$SALIDA/MiTienda.apk" "$SALIDA/alineado.apk"

echo "6/6 Revisar la firma y el contenido"
"$JDK/bin/java" -jar "$BT/lib/apksigner.jar" verify "$SALIDA/MiTienda.apk"
"$BT/zipalign" -c -p 4 "$SALIDA/MiTienda.apk"
EN_WEB=$(find ../web -type f ! -name '.*' | wc -l)
"$BT/aapt" list "$SALIDA/MiTienda.apk" | bash herramientas/revisar-apk.sh "$EN_WEB"
# Solo un APK que pasó todo llega a la carpeta del proyecto.
cp "$SALIDA/MiTienda.apk" ../MiTienda.apk
echo "Listo: MiTienda.apk ($(du -k ../MiTienda.apk | cut -f1) KB)"
