/**
 * Previsualizador del splash. `npm run splash`
 *
 * Abre resources/splash.html en una ventana igual a la de verdad (transparente
 * y sin marco) y repite la animación en loop, para poder ajustar los tiempos
 * del :root sin tener que levantar la app entera cada vez.
 *
 * Recarga sola cada REPETIR_CADA ms. Se cierra con Escape.
 * Es una herramienta de desarrollo: no entra en el build ni en el instalador.
 */

import { app, BrowserWindow } from 'electron'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const REPETIR_CADA = 3000

// Con `electron scripts/ver-splash.js`, getAppPath() apunta a scripts/, no a
// la raíz del proyecto. Por eso la ruta se arma desde este mismo archivo.
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')

app.whenReady().then(() => {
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

  ventana.loadFile(join(RAIZ, 'resources', 'splash.html'))
  ventana.once('ready-to-show', () => ventana.show())

  // Sin marco no hay botón de cerrar: Escape es la única salida.
  ventana.webContents.on('before-input-event', (_e, entrada) => {
    if (entrada.key === 'Escape') app.quit()
  })

  const bucle = setInterval(() => ventana.reload(), REPETIR_CADA)
  ventana.on('closed', () => clearInterval(bucle))

  console.log(`splash en loop cada ${REPETIR_CADA} ms — Escape para salir`)
})

app.on('window-all-closed', () => app.quit())
