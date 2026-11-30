/** Canales que generan archivos: Excel, PDF y backups. */

import { dialog, shell, app, BrowserWindow } from 'electron'
import { join } from 'path'
import { readFileSync, statSync } from 'fs'
import * as clientes from '../db/repos/clientes.js'
import * as config from '../db/repos/config.js'
import { calcularTotales } from '../../shared/calculos.js'
import { generarExcel } from '../services/excel.js'
import { generarPdf } from '../services/pdf.js'
import { nombreArchivo } from '../services/archivos.js'
import { hacerBackup, carpetaBackups } from '../services/backup.js'

/**
 * Carpeta en la que se abre el diálogo de guardado.
 *
 * Sale de la clave `exportar_ruta` de Ajustes, que se puede escribir a mano.
 * Si no existe o no es una carpeta (se borró, era un pendrive desconectado,
 * quedó un typo) se cae a Documentos: mejor abrir en el lugar equivocado que
 * no dejar exportar.
 */
function carpetaExports() {
  const ruta = config.leer('exportar_ruta')
  try {
    if (ruta && statSync(ruta).isDirectory()) return ruta
  } catch {
    // ruta inexistente o sin permisos
  }
  return app.getPath('documents')
}

/**
 * Abre un diálogo COLGADO de la ventana principal y le devuelve el teclado.
 *
 * Sin el primer argumento, el diálogo es una ventana suelta: al cerrarse, el
 * sistema no siempre le devuelve el foco a la app y los campos de texto quedan
 * mudos hasta hacer clic en la ventana o alt-tab. Colgándolo de la ventana el
 * diálogo es modal de verdad, y el focus() final cubre el caso en que el
 * usuario se fue a otra aplicación mientras tanto.
 *
 * @param {'guardar'|'carpeta'} tipo
 */
async function dialogoConFoco(tipo, opciones) {
  const ventana = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]

  try {
    if (tipo === 'guardar') {
      return ventana
        ? await dialog.showSaveDialog(ventana, opciones)
        : await dialog.showSaveDialog(opciones)
    }
    return ventana
      ? await dialog.showOpenDialog(ventana, opciones)
      : await dialog.showOpenDialog(opciones)
  } finally {
    if (ventana && !ventana.isDestroyed()) {
      ventana.focus()
      ventana.webContents.focus()
    }
  }
}

/**
 * El logo de los documentos: la versión sobre fondo oscuro, que es la que trae
 * la planilla original. Va el mismo en el Excel y en el PDF — desde que
 * los dos dibujan el mismo formulario, tienen que verse hermanos.
 */
const ARCHIVO_LOGO = 'logo-documentos.png'

/** Lee un logo de resources/logo. Devuelve null si falta: el export sigue igual. */
function leerLogo(archivo) {
  try {
    const ruta = app.isPackaged
      ? join(process.resourcesPath, 'logo', archivo)
      : join(app.getAppPath(), 'resources', 'logo', archivo)
    return readFileSync(ruta)
  } catch {
    return null
  }
}

function logoComoDataUrl() {
  const buffer = leerLogo(ARCHIVO_LOGO)
  // sin logo el PDF sale igual, solo con el nombre de la empresa
  return buffer ? `data:image/png;base64,${buffer.toString('base64')}` : ''
}

/**
 * Completa el presupuesto que manda la interfaz con lo que solo sabe este lado.
 *
 * La ficha del cliente, porque el presupuesto solo guarda su id y los
 * documentos imprimen además RUT, contacto, teléfono y email. Y los totales,
 * que se recalculan acá aunque la interfaz ya los tenga: el número que se le
 * factura al cliente sale de una sola función y no de lo que llegó por IPC.
 */
/**
 * Frena lo que no se puede exportar antes de abrir el diálogo de guardado.
 *
 * El presupuesto llega por IPC desde la interfaz, así que acá no se da por
 * sentado que venga bien formado: sin líneas no hay documento que generar, y
 * descubrirlo después de que el usuario eligió carpeta y nombre es peor.
 */
function validado(p) {
  if (!p || !Array.isArray(p.lineas) || p.lineas.length === 0) {
    throw new Error('El presupuesto no tiene ítems')
  }
  return p
}

function paraExportar(p) {
  return {
    ...p,
    cliente: p.clienteId ? clientes.obtener(p.clienteId) : null,
    totales: calcularTotales(p)
  }
}

export function registrarExportacion(manejar) {
  manejar('exportar:excel', async (presupuesto) => {
    const p = paraExportar(validado(presupuesto))

    const { canceled, filePath } = await dialogoConFoco('guardar', {
      title: 'Guardar presupuesto en Excel',
      defaultPath: join(carpetaExports(), `${nombreArchivo(p)}.xlsx`),
      filters: [{ name: 'Excel', extensions: ['xlsx'] }]
    })
    if (canceled) return null

    await generarExcel(p, config.leerTodo(), filePath, leerLogo(ARCHIVO_LOGO))
    shell.showItemInFolder(filePath)
    return filePath
  })

  manejar('exportar:pdf', async (presupuesto) => {
    const p = paraExportar(validado(presupuesto))

    const { canceled, filePath } = await dialogoConFoco('guardar', {
      title: 'Guardar presupuesto en PDF',
      defaultPath: join(carpetaExports(), `${nombreArchivo(p)}.pdf`),
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (canceled) return null

    await generarPdf(p, config.leerTodo(), filePath, logoComoDataUrl())
    shell.openPath(filePath)
    return filePath
  })

  // El "Examinar…" de Ajustes. Devuelve la carpeta elegida o null si se
  // canceló: guardar el ajuste queda del lado del panel, como el resto.
  manejar('exportar:elegirCarpeta', async (actual) => {
    const { canceled, filePaths } = await dialogoConFoco('carpeta', {
      title: 'Carpeta para los archivos exportados',
      defaultPath: actual || carpetaExports(),
      properties: ['openDirectory', 'createDirectory']
    })
    return canceled ? null : filePaths[0]
  })

  manejar('backup:ahora', () => hacerBackup())
  manejar('backup:abrirCarpeta', () => shell.openPath(carpetaBackups()))
}
