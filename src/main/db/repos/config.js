/** Configuración de la app: datos de la empresa, moneda, IVA, condiciones. */

import { getDb, ahora } from '../connection.js'

export function leerTodo() {
  const filas = getDb().prepare('SELECT clave, valor FROM config').all()
  return Object.fromEntries(filas.map((f) => [f.clave, f.valor]))
}

export function leer(clave) {
  const fila = getDb().prepare('SELECT valor FROM config WHERE clave = ?').get(clave)
  return fila?.valor ?? null
}

export function guardar(cambios) {
  const db = getDb()
  const stmt = db.prepare(
    `INSERT INTO config (clave, valor, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at`
  )
  db.transaction(() => {
    for (const [clave, valor] of Object.entries(cambios)) {
      stmt.run(clave, String(valor), ahora())
    }
  })()
  return leerTodo()
}
