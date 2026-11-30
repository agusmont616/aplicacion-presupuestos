#!/usr/bin/env bash
#
# Hace que el icono de la app aparezca en el dock corriendo la app en desarrollo,
# en Linux con GNOME. Solo hace falta acá: en Windows el icono sale de la
# opción `icon` del BrowserWindow, y empaquetado lo resuelve electron-builder.
#
# El problema: GNOME no usa el icono que declara la ventana. Busca un archivo
# .desktop cuyo StartupWMClass coincida con el WM_CLASS de la ventana y saca
# el icono de ahí. Sin ese archivo cae al engranaje genérico.
#
# El WM_CLASS que usa Electron sale del "name" de package.json.
#
#   Instalar:   ./scripts/icono-dev-linux.sh
#   Desinstalar: ./scripts/icono-dev-linux.sh --quitar
#
# Esto escribe FUERA del repo, en ~/.local/share/applications/. Es config de
# tu escritorio, no del proyecto: no afecta a nadie que clone el repo.

set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLASE="$(node -p "require('$RAIZ/package.json').name")"
DESTINO="$HOME/.local/share/applications/${CLASE}-dev.desktop"

if [[ "${1:-}" == "--quitar" ]]; then
  rm -f "$DESTINO"
  update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
  echo "borrado: $DESTINO"
  exit 0
fi

ICONO="$RAIZ/resources/icon.png"
[[ -f "$ICONO" ]] || { echo "falta $ICONO"; exit 1; }

mkdir -p "$(dirname "$DESTINO")"
cat > "$DESTINO" <<EOF
[Desktop Entry]
Type=Application
Name=Presupuestos de Eventos (dev)
Comment=Generador de presupuestos para producción técnica de eventos
Exec=$RAIZ/node_modules/electron/dist/electron $RAIZ
Path=$RAIZ
Icon=$ICONO
Terminal=false
Categories=Office;Finance;
StartupWMClass=$CLASE
EOF

update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true

echo "instalado: $DESTINO"
echo "  StartupWMClass = $CLASE"
echo "  Icon           = $ICONO"
