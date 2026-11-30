import { app, BrowserWindow } from 'electron'
import { mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

app.setPath('userData', mkdtempSync(join(tmpdir(), 'presupuestos-e2e-')))

const { migrar } = await import('./src/main/db/migrator.js')
const { registrarIpc } = await import('./src/main/ipc/index.js')

app.whenReady().then(async () => {
  migrar()
  registrarIpc()

  const v = new BrowserWindow({
    show: false,
    webPreferences: {
      preload: join(app.getAppPath(), 'out', 'preload', 'index.mjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  v.webContents.on('preload-error', (_e, r, err) => console.log('PRELOAD-ERROR', err.message))
  await v.loadFile(join(app.getAppPath(), 'out', 'renderer', 'index.html'))

  // Exactamente lo que hace guardar() en CatalogoPanel.
  const r = await v.webContents.executeJavaScript(`
    (async () => {
      try {
        const antes = (await window.api.catalogo.listar()).length
        const nuevo = await window.api.catalogo.crear({
          nombre: 'Bafle de prueba E2E', categoria: 'audio',
          precioCentavos: 4500, unidad: 'por día'
        })
        const despues = (await window.api.catalogo.listar()).length
        return 'OK  ' + antes + ' -> ' + despues + '  creado: ' + nuevo.nombre
      } catch (e) { return 'FALLO  ' + e.message }
    })()
  `)
  console.log('RESULTADO-E2E:', r)
  app.exit(0)
})
