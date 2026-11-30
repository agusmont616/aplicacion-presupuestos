/** Ventana principal: la que contiene la aplicación React. */

import { BrowserWindow, shell, app } from 'electron'
import { join } from 'path'

/**
 * Icono de la ventana (barra de tareas y alt-tab).
 *
 * Esto NO lo cubre electron-builder: el icon.ico/.icns del .yml se aplica
 * recién al empaquetar. Corriendo con npm start o npm run dev, si la ventana
 * no trae `icon` propio se ve el átomo de Electron.
 */
function rutaIcono() {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.png')
    : join(app.getAppPath(), 'resources', 'icon.png')
}

export function crearVentanaPrincipal() {
  const ventana = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 680,
    show: false, // se muestra recién cuando terminó de dibujar: sin pantallazo blanco
    backgroundColor: '#121316',
    title: 'Presupuestos de Eventos',
    icon: rutaIcono(),
    autoHideMenuBar: true,
    webPreferences: {
      // .mjs, no .js: package.json declara "type": "module", así que
      // electron-vite emite el preload con esa extensión. Si el nombre no
      // coincide, Electron no lo carga y `window.api` queda undefined:
      // la interfaz se ve bien pero ninguna acción guarda nada.
      preload: join(app.getAppPath(), 'out', 'preload', 'index.mjs'),
      sandbox: false, // el preload es ESM, y eso requiere el sandbox apagado
      contextIsolation: true, // la interfaz no puede tocar Node por su cuenta
      nodeIntegration: false
    }
  })

  // Los links externos se abren en el navegador, nunca dentro de la app.
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    ventana.loadURL(process.env.ELECTRON_RENDERER_URL) // desarrollo, con recarga en vivo
  } else {
    ventana.loadFile(join(app.getAppPath(), 'out', 'renderer', 'index.html'))
  }

  return ventana
}
