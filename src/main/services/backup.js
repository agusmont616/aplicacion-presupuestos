/**
 * Copia de seguridad automática.
 *
 * Usa la API .backup() de SQLite, que es la forma correcta: copia una base
 * consistente incluso si la app está escribiendo en ese momento. Copiar el
 * archivo .db a mano mientras la app corre puede dar un backup corrupto.
 *
 * Se conservan los últimos 30 días y se borran los más viejos.
 */

import { join } from 'path'
import { mkdirSync, readdirSync, unlinkSync, statSync } from 'fs'
import { app } from 'electron'
import { getDb } from '../db/connection.js'

const MAX_BACKUPS = 30

export function carpetaBackups() {
  const dir = join(app.getPath('userData'), 'backups')
  mkdirSync(dir, { recursive: true })
  return dir
}

export async function hacerBackup() {
  const fecha = new Date().toISOString().slice(0, 10)
  const destino = join(carpetaBackups(), `presupuestos-${fecha}.db`)

  await getDb().backup(destino)
  limpiarViejos()

  console.log(`[backup] ${destino}`)
  return destino
}

function limpiarViejos() {
  const dir = carpetaBackups()
  const archivos = readdirSync(dir)
    .filter((f) => f.endsWith('.db'))
    .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)

  for (const { f } of archivos.slice(MAX_BACKUPS)) {
    unlinkSync(join(dir, f))
  }
}
