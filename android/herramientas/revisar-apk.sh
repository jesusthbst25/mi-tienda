#!/usr/bin/env bash
# Revisa la lista de archivos de un APK (la salida de «aapt list», por la entrada estándar).
#   uso: aapt list MiTienda.apk | bash revisar-apk.sh <cuántos archivos tiene web/>
# Sale con error si falta algo o si alguna ruta quedó con «\» (en el celular no se encontraría).
set -euo pipefail

ESPERADOS="${1:?Falta cuántos archivos tiene web/}"
LISTA="$(tr -d '\r')"

case "$LISTA" in
  *\\*)
    echo "Error: hay rutas con «\\» dentro del APK; en el celular no se encontrarían." >&2
    exit 1
    ;;
esac

for necesario in classes.dex resources.arsc AndroidManifest.xml assets/index.html assets/js/app.js assets/css/app.css; do
  if ! grep -qxF "$necesario" <<< "$LISTA"; then
    echo "Error: falta $necesario en el APK." >&2
    exit 1
  fi
done

EN_APK=$(grep -c '^assets/' <<< "$LISTA" || true)
if [ "$EN_APK" -ne "$ESPERADOS" ]; then
  echo "Error: web/ tiene $ESPERADOS archivos y el APK lleva $EN_APK." >&2
  exit 1
fi
echo "   Contenido completo: $EN_APK archivos de pantallas, más el código y los recursos."
