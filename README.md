# Presupuestos de Eventos

Aplicación de escritorio para armar presupuestos de producción técnica de eventos.
Electron + React + SQLite. Funciona sin conexión a internet.

---

## Arrancar por primera vez

Necesitás **Node.js 20 o superior** ([nodejs.org](https://nodejs.org), versión LTS).

```bash
npm install     # la primera vez tarda: compila SQLite para tu sistema
npm run dev     # abre la app con recarga automática al guardar archivos
```

Si `npm install` falla al compilar `better-sqlite3`, te falta el compilador de C++:

- **Windows** — instalá "Desktop development with C++" desde el instalador de
  Visual Studio (la edición Community es gratis).
- **macOS** — `xcode-select --install`
- **Linux** — `sudo apt install build-essential python3`

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo, con recarga en vivo |
| `npm test` | Corre los tests de cálculo (no necesita Electron) |
| `npm run build` | Compila a `out/` |
| `npm run build:win` | Genera el instalador `.exe` en `dist/` |
| `npm run build:mac` | Genera el `.dmg` |
| `npm run build:linux` | Genera el `.AppImage` |

## Los tres procesos de Electron

Esto es lo único que hay que entender bien para trabajar en el proyecto:

```
  src/main/          Node completo. SQLite, disco, PDF, ventanas.
       ↕  IPC
  src/preload/       El puente. Expone window.api con una lista cerrada de funciones.
       ↕
  src/renderer/      React. NO tiene acceso a Node ni a la base de datos.
```

La interfaz nunca escribe SQL. Pide `window.api.catalogo.listar()` y recibe objetos.
Es una decisión de seguridad, no de estilo: si una dependencia de npm viniera
comprometida, no tendría manera de leer el disco.

**Para agregar una función nueva hay que tocar tres archivos, en este orden:**

1. `src/main/db/repos/<tabla>.js` — la consulta
2. `src/main/ipc/index.js` — registrar el canal
3. `src/preload/index.js` — exponerla en `window.api`

Si te olvidás del paso 3, la interfaz no la ve.

## Dónde quedan los datos

| Qué | Windows | macOS |
|---|---|---|
| Base de datos | `%APPDATA%\presupuestos-eventos\datos\` | `~/Library/Application Support/presupuestos-eventos/datos/` |
| Backups | `...\presupuestos-eventos\backups\` | `.../presupuestos-eventos/backups/` |

Se hace un backup automático al abrir la app y se conservan los últimos 30.

⚠️ **Nunca pongas el archivo `.db` en Drive, Dropbox o una carpeta de red
compartida para que dos PCs escriban.** SQLite bloquea a nivel de archivo y esos
servicios sincronizan copiando: corrompe la base. Para compartir entre PCs, ver
`docs/DECISIONES.md`.

## Estado del proyecto

| Módulo | Base de datos | Interfaz |
|---|---|---|
| Catálogo | listo | listo |
| Combos | listo | listo |
| Clientes | listo | pendiente |
| Presupuestos | listo | parcial |
| Historial | listo | pendiente |
| Ajustes | listo | pendiente |
| Export Excel | listo | falta conectar el botón |
| Export PDF | listo | falta conectar el botón |
| Backups | listo | falta conectar el botón |

Toda la capa de datos funciona. Lo que falta son pantallas.
`src/renderer/src/features/catalogo/CatalogoPanel.jsx` está resuelto entero y
sirve de molde: las demás secciones son el mismo patrón con otros campos.
`features/combos/CombosPanel.jsx` es el mismo patrón con un editor de dos
columnas, por si la sección nueva necesita elegir de una lista.
