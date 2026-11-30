/**
 * Numeración correlativa de presupuestos: P-2026-0001, P-2026-0002...
 * Se reinicia cada año. El contador vive en la base, no en un archivo suelto,
 * para que no se pierda ni se duplique.
 */

import { getDb } from '../db/connection.js'

export function siguienteNumero() {
  const db = getDb()
  const anio = new Date().getFullYear()

  db.prepare('INSERT OR IGNORE INTO numeracion (anio, ultimo) VALUES (?, 0)').run(anio)
  db.prepare('UPDATE numeracion SET ultimo = ultimo + 1 WHERE anio = ?').run(anio)

  const { ultimo } = db.prepare('SELECT ultimo FROM numeracion WHERE anio = ?').get(anio)
  return `P-${anio}-${String(ultimo).padStart(4, '0')}`
}
