# Presupuestos de Eventos

Aplicación de escritorio para armar presupuestos de producción técnica de eventos.
Electron + React + SQLite. Funciona sin conexión a internet.

Cómo se usa la app: [`docs/MANUAL.md`](docs/MANUAL.md).
Por qué está armada así: [`docs/DECISIONES.md`](docs/DECISIONES.md).

---

## Arrancar por primera vez

Necesitás **Node.js 20 o superior** ([nodejs.org](https://nodejs.org), versión LTS).

```bash
npm install     # la primera vez tarda: descarga Electron y compila SQLite para tu sistema
npm run dev     # abre la app con recarga automática al guardar archivos
```

### Si algo falla

**`npm install` falla al compilar `better-sqlite3`:** te falta el compilador de C++.

- **Windows** — instalá "Desktop development with C++" desde el instalador de
  Visual Studio (la edición Community es gratis).
- **macOS** — `xcode-select --install`
- **Linux** — `sudo apt install build-essential python3`

**`npm run dev` dice `Error: Electron uninstall`:** la descarga de Electron no
terminó durante el `npm install` (pasa si se corta la conexión). Se completa con:

```bash
node node_modules/electron/install.js
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo, con recarga en vivo |
| `npm start` | Abre la versión compilada de `out/`, sin recarga (para probar antes de empaquetar) |
| `npm test` | Corre los tests: cálculos, stock, fechas, documento, Excel y nombres de archivo. No necesitan Electron |
| `npm run build` | Compila a `out/` |
| `npm run build:win` | Genera el instalador `.exe` en `dist/` |
| `npm run build:mac` | Genera el `.dmg` en `dist/` |
| `npm run build:linux` | Genera el `.AppImage` en `dist/` |
| `npm run splash` | Abre solo la pantalla de bienvenida en loop, para ajustar la animación |

## Los tres procesos de Electron

Esto es lo único que hay que entender bien para trabajar en el proyecto:

```
  src/main/          Node completo. SQLite, disco, Excel, PDF, backups, ventanas.
       ↕  IPC
  src/preload/       El puente. Expone window.api con una lista cerrada de funciones.
       ↕
  src/renderer/      React. NO tiene acceso a Node ni a la base de datos.

  src/shared/        Lógica pura que usan main y renderer: cálculos, stock, fechas.
                     No importa nada de Electron, por eso se puede testear sola.
```

La interfaz nunca escribe SQL. Pide `window.api.catalogo.listar()` y recibe objetos.
Es una decisión de seguridad, no de estilo: si una dependencia de npm viniera
comprometida, no tendría manera de leer el disco.

**Para agregar una función nueva hay que tocar tres archivos, en este orden:**

1. `src/main/db/repos/<tabla>.js` — la consulta
2. `src/main/ipc/index.js` — registrar el canal (los de exportar y backup están
   en `src/main/ipc/exportacion.js`)
3. `src/preload/index.js` — exponerla en `window.api`

Si te olvidás del paso 3, la interfaz no la ve.

## Dónde quedan los datos

| Qué | Windows | macOS |
|---|---|---|
| Base de datos | `%APPDATA%\presupuestos-eventos\datos\` | `~/Library/Application Support/presupuestos-eventos/datos/` |
| Backups | `%APPDATA%\presupuestos-eventos\backups\` | `~/Library/Application Support/presupuestos-eventos/backups/` |

Al abrir la app se hace una copia de seguridad, una por día: si se abre varias
veces el mismo día, se pisa la de ese día. Se conservan las últimas 30. La copia
automática se puede apagar en **Ajustes → Aplicación**, donde también están
**Hacer copia ahora** y **Abrir carpeta de copias**.

⚠️ **Nunca pongas el archivo `.db` en Drive, Dropbox o una carpeta de red
compartida para que dos PCs escriban.** SQLite bloquea a nivel de archivo y esos
servicios sincronizan copiando: corrompe la base. Para compartir entre PCs, ver
`docs/DECISIONES.md`.

## Estado del proyecto

| Módulo | Base de datos | Interfaz |
|---|---|---|
| Catálogo | listo | listo |
| Combos | listo | listo |
| Clientes | listo | listo |
| Presupuestos (armar y guardados) | listo | listo |
| Stock (aviso de faltantes) | listo | listo |
| Ajustes | listo | listo |
| Export Excel | listo | listo |
| Export PDF | listo | listo |
| Backups | listo | listo |

Para sumar una sección nueva, `src/renderer/src/features/catalogo/CatalogoPanel.jsx`
sirve de molde: las demás secciones son el mismo patrón con otros campos.
`features/combos/CombosPanel.jsx` es el mismo patrón con un editor de dos
columnas, por si la sección nueva necesita elegir de una lista.
