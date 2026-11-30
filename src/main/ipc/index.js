/**
 * Registro de todos los canales IPC.
 *
 * IPC es el teléfono entre la interfaz y el proceso principal. La interfaz
 * NUNCA toca la base de datos: manda un mensaje por acá y recibe la respuesta.
 * Cada canal registrado acá tiene que estar además expuesto en preload/index.js,
 * si no la interfaz no lo puede llamar.
 */

import { ipcMain } from 'electron'
import * as items from '../db/repos/items.js'
import * as combos from '../db/repos/combos.js'
import * as clientes from '../db/repos/clientes.js'
import * as presupuestos from '../db/repos/presupuestos.js'
import * as config from '../db/repos/config.js'
import { registrarExportacion } from './exportacion.js'

/**
 * Envuelve un handler para que un error en la base no tumbe la app:
 * la interfaz recibe { ok: false, error } y puede mostrar un aviso.
 */
function manejar(canal, fn) {
  ipcMain.handle(canal, async (_evento, ...args) => {
    try {
      return { ok: true, datos: await fn(...args) }
    } catch (error) {
      console.error(`[ipc] error en ${canal}:`, error)
      return { ok: false, error: error.message }
    }
  })
}

export function registrarIpc() {
  // Catálogo
  manejar('catalogo:listar', () => items.listar())
  manejar('catalogo:crear', (d) => items.crear(d))
  manejar('catalogo:actualizar', (id, d) => items.actualizar(id, d))
  manejar('catalogo:borrar', (id) => items.borrar(id))

  // Combos
  manejar('combos:listar', () => combos.listar())
  manejar('combos:crear', (d) => combos.crear(d))
  manejar('combos:actualizar', (id, d) => combos.actualizar(id, d))
  manejar('combos:duplicar', (id) => combos.duplicar(id))
  manejar('combos:borrar', (id) => combos.borrar(id))

  // Clientes
  manejar('clientes:listar', () => clientes.listar())
  manejar('clientes:crear', (d) => clientes.crear(d))
  manejar('clientes:actualizar', (id, d) => clientes.actualizar(id, d))
  manejar('clientes:borrar', (id) => clientes.borrar(id))

  // Presupuestos
  manejar('presupuestos:listar', (filtros) => presupuestos.listar(filtros))
  manejar('presupuestos:obtener', (id) => presupuestos.obtener(id))
  manejar('presupuestos:crear', (d) => presupuestos.crear(d))
  manejar('presupuestos:actualizar', (id, d) => presupuestos.actualizar(id, d))
  manejar('presupuestos:duplicar', (id) => presupuestos.duplicar(id))
  manejar('presupuestos:cambiarEstado', (id, estado) => presupuestos.cambiarEstado(id, estado))
  manejar('presupuestos:borrar', (id) => presupuestos.borrar(id))

  // Ajustes
  manejar('ajustes:leer', () => config.leerTodo())
  manejar('ajustes:guardar', (cambios) => config.guardar(cambios))

  // Exportación y backups (viven aparte porque abren diálogos de archivo)
  registrarExportacion(manejar)
}
