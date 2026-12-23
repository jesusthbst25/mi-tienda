#!/usr/bin/env bash
# Corre las pruebas de la lógica Java del verificador de Yape.
# Sin descargas: usa el Java que ya está en la PC y un mini JUnit propio.
#   bash android/probar.sh
set -euo pipefail
cd "$(dirname "$0")"

JDK="${JDK:-/c/Program Files/Android/openjdk/jdk-21.0.8}"
if [ ! -e "$JDK/bin/javac" ] && [ ! -e "$JDK/bin/javac.exe" ]; then
  JDK="${JAVA_HOME:-}"
fi
if [ -z "$JDK" ] || { [ ! -e "$JDK/bin/javac" ] && [ ! -e "$JDK/bin/javac.exe" ]; }; then
  echo "No encuentro Java (javac). Indica dónde está así: JDK=/ruta/al/jdk bash android/probar.sh" >&2
  exit 1
fi

SALIDA="build/pruebas"
rm -rf "$SALIDA"
mkdir -p "$SALIDA"

# Solo las clases puras (sin android.*): se prueban en la PC, sin celular.
PUROS="app/src/main/java/pe/mitienda/vendedor"
"$JDK/bin/javac" -encoding UTF-8 --release 8 -Xlint:-options -d "$SALIDA" \
  herramientas/junit-mini/org/junit/*.java \
  herramientas/junit-mini/CorrerPruebas.java \
  "$PUROS/YapeParser.java" "$PUROS/YapeVoz.java" "$PUROS/EventoYape.java" "$PUROS/ListaEventos.java" \
  "$PUROS/AvisoYape.java" \
  app/src/test/java/pe/mitienda/vendedor/*.java

CLASES=$(cd app/src/test/java && find . -name '*Test.java' | sed 's#^\./##; s#\.java$##; s#/#.#g' | sort)
# shellcheck disable=SC2086
"$JDK/bin/java" -Dstdout.encoding=UTF-8 -cp "$SALIDA" CorrerPruebas $CLASES
