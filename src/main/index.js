/**
 * Punto de entrada del proceso principal.
 *
 * Orden del arranque:
 *   1. Se abre el splash (instantáneo, es HTML plano).
 *   2. Se migra la base de datos.
 *   3. Se registran los canales IPC.
 *   4. Se arma la ventana principal escondida.
 *   5. Cuando la principal terminó de dibujar, se cierra el splash y se muestra.
 */

import { app, BrowserWindow } from 'electron'
import { migrar } from './db/migrator.js'
import { cerrarDb } from './db/connection.js'
import { registrarIpc } from './ipc/index.js'
import { crearVentanaPrincipal } from './windows/mainWindow.js'
import { crearSplash } from './windows/splashWindow.js'
import { hacerBackup } from './services/backup.js'
import * as config from './db/repos/config.js'

// ms — que no parpadee en una PC rápida, y que la animación del logo llegue
// a terminar. Los tiempos de esa animación están en el :root de
// resources/splash.html: hoy cierran a los 1850 ms. Si acortás esto, el
// splash se cierra con el logo a medio girar.
const DURACION_MINIMA_SPLASH = 2000

/**
 * Locale de Chromium. NO es cosmético: los <input type="date"> se dibujan con
 * el formato del locale, así que en una PC en inglés el campo de fecha del
 * presupuesto pide mm/dd/aaaa. Fijándolo acá siempre se escribe dd/mm/aaaa,
 * igual que en el PDF, el Excel y la pantalla.
 *
 * Tiene que ir antes de app.whenReady(): una vez que Chromium arrancó, el
 * switch ya no se lee.
 */
app.commandLine.appendSwitch('lang', 'es-UY')

// Una sola instancia: dos ventanas escribiendo la misma base es problema seguro.
if (!app.requestSingleInstanceLock()) {
  app.quit()
}

let ventanaPrincipal = null

app.whenReady().then(async () => {
  migrar()
  registrarIpc()

  const ajustes = config.leerTodo()
  const splashActivo = ajustes.splash_activo === '1'
  const inicio = Date.now()

  const splash = splashActivo ? crearSplash() : null

  ventanaPrincipal = crearVentanaPrincipal()

  ventanaPrincipal.once('ready-to-show', () => {
    const restante = Math.max(0, DURACION_MINIMA_SPLASH - (Date.now() - inicio))
    setTimeout(() => {
      splash?.destroy()
      ventanaPrincipal.show()
    }, splashActivo ? restante : 0)
  })

  // Backup diario al abrir. Si falla, la app arranca igual.
  if (ajustes.backup_activo === '1') {
    hacerBackup().catch((e) => console.error('[backup] falló:', e))
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      ventanaPrincipal = crearVentanaPrincipal()
      ventanaPrincipal.once('ready-to-show', () => ventanaPrincipal.show())
    }
  })
})

app.on('second-instance', () => {
  if (ventanaPrincipal) {
    if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore()
    ventanaPrincipal.focus()
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', cerrarDb)
