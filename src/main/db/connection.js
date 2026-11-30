/**
 * EL ÚNICO ARCHIVO QUE SABE DÓNDE VIVE LA BASE DE DATOS.
 *
 * Todo el resto de la app llama funciones de los repos y no tiene idea de si
 * los datos están en un archivo local o en un servidor. Por eso el día que
 * quieras que dos PCs compartan la base, se cambia solo este archivo:
 * se reemplaza better-sqlite3 por el cliente de Turso (@libsql/client), que
 * mantiene una copia local sincronizada, y nada más se entera.
 */

import { app } from 'electron'
import { join } from 'path'
import { mkdirSync } from 'fs'
import Database from 'better-sqlite3'

let db = null

/** Carpeta de datos del usuario (AppData en Windows, ~/Library en Mac). */
export function carpetaDatos() {
  const dir = join(app.getPath('userData'), 'datos')
  mkdirSync(dir, { recursive: true })
  return dir
}

export function rutaBase() {
  return join(carpetaDatos(), 'presupuestos.db')
}

/** Devuelve la conexión, abriéndola la primera vez. */
export function getDb() {
  if (db) return db

  db = new Database(rutaBase())

  // WAL: permite leer mientras se escribe y es mucho más resistente a cortes de luz.
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  return db
}

export function cerrarDb() {
  if (db) {
    db.close()
    db = null
  }
}

/** Envuelve varias escrituras en una transacción. Si algo falla, no queda nada a medias. */
export function enTransaccion(fn) {
  return getDb().transaction(fn)()
}

/** Fecha en formato ISO, que es como se guardan todos los timestamps. */
export function ahora() {
  return new Date().toISOString()
}

/** Genera un id único. UUID para que dos PCs nunca choquen. */
export function nuevoId() {
  return crypto.randomUUID()
}
