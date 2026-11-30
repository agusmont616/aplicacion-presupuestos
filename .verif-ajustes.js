import { app, BrowserWindow } from 'electron'
import { mkdtempSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const log = (...a) => console.log('PASO:', ...a)
app.setPath('userData', mkdtempSync(join(tmpdir(), 'presupuestos-ajustes-')))
app.commandLine.appendSwitch('lang', 'es-UY')
log('userData listo')

const { migrar } = await import('./src/main/db/migrator.js')
const { registrarIpc } = await import('./src/main/ipc/index.js')
log('imports ok')

app.whenReady().then(async () => {
  log('ready')
  migrar(); log('migrado')
  registrarIpc(); log('ipc')

  const v = new BrowserWindow({
    show: false, width: 1000, height: 900,
    webPreferences: {
      preload: join(app.getAppPath(), 'out', 'preload', 'index.mjs'),
      sandbox: false, contextIsolation: true, nodeIntegration: false
    }
  })
  v.webContents.on('preload-error', (_e, r, err) => log('PRELOAD-ERROR', err.message))
  await v.loadFile(join(app.getAppPath(), 'out', 'renderer', 'index.html'))
  log('renderer cargado')
  await new Promise((r) => setTimeout(r, 1500))

  const nav = await v.webContents.executeJavaScript(`
    (async () => {
      const b = [...document.querySelectorAll('nav button')].find(x => x.textContent.trim() === 'Ajustes')
      if (!b) return 'NO ENCONTRE LA PESTANA. body=' + document.body.innerHTML.slice(0,200)
      b.click()
      await new Promise(r => setTimeout(r, 800))
      return 'ok, campos=' + document.querySelectorAll('input, textarea').length
    })()
  `)
  log('NAVEGACION:', nav)

  writeFileSync(process.env.SALIDA, (await v.webContents.capturePage()).toPNG())
  log('captura ok')

  const g = await v.webContents.executeJavaScript(`
    (async () => {
      try {
        const antes = await window.api.ajustes.leer()
        await window.api.ajustes.guardar({ empresa_nombre: 'PROBADO SA', iva_pct: '22' })
        const d = await window.api.ajustes.leer()
        return JSON.stringify({
          nombre: antes.empresa_nombre + ' -> ' + d.empresa_nombre,
          iva: antes.iva_pct + ' -> ' + d.iva_pct,
          monedaIntacta: antes.moneda === d.moneda && antes.tipo_cambio === d.tipo_cambio
        })
      } catch (e) { return 'FALLO ' + e.message }
    })()
  `)
  log('GUARDADO:', g)
  app.exit(0)
})
