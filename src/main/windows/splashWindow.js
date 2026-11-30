/**
 * Ventana de presentación.
 *
 * Es una ventana aparte, sin marco y transparente, que carga un HTML plano
 * (sin React). Por eso aparece en ~50 ms, mientras la ventana principal se
 * arma escondida. Cuando la principal avisa que está lista, el splash se cierra.
 */

import { BrowserWindow, app } from 'electron'
import { join } from 'path'

export function crearSplash() {
  const ventana = new BrowserWindow({
    width: 420,
    height: 420,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true }
  })

  const ruta = app.isPackaged
    ? join(process.resourcesPath, 'splash.html')
    : join(app.getAppPath(), 'resources', 'splash.html')

  ventana.loadFile(ruta)
  ventana.once('ready-to-show', () => ventana.show())

  return ventana
}
