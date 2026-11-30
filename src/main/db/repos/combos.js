/** Combos: agrupaciones de ítems para cargar un presupuesto de una sola vez. */

import { getDb, ahora, nuevoId, enTransaccion } from '../connection.js'

function aObjeto(fila, items) {
  if (!fila) return null
  return {
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    color: fila.color,
    items
  }
}

export function listar() {
  const db = getDb()
  const combos = db
    .prepare('SELECT * FROM combos WHERE deleted_at IS NULL ORDER BY nombre')
    .all()

  const lineas = db
    .prepare('SELECT combo_id, item_id, cantidad FROM combo_items')
    .all()

  return combos.map((c) =>
    aObjeto(
      c,
      lineas
        .filter((l) => l.combo_id === c.id)
        .map((l) => ({ itemId: l.item_id, cantidad: l.cantidad }))
    )
  )
}

export function obtener(id) {
  return listar().find((c) => c.id === id) ?? null
}

export function crear(datos) {
  const id = nuevoId()
  const t = ahora()
  enTransaccion(() => {
    const db = getDb()
    db.prepare(
      `INSERT INTO combos (id, nombre, descripcion, color, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, datos.nombre, datos.descripcion ?? '', datos.color ?? '#FF7A1A', t, t)

    const ins = db.prepare(
      'INSERT INTO combo_items (combo_id, item_id, cantidad) VALUES (?, ?, ?)'
    )
    for (const it of datos.items ?? []) ins.run(id, it.itemId, it.cantidad ?? 1)
  })
  return obtener(id)
}

export function actualizar(id, datos) {
  enTransaccion(() => {
    const db = getDb()
    db.prepare(
      'UPDATE combos SET nombre = ?, descripcion = ?, color = ?, updated_at = ? WHERE id = ?'
    ).run(datos.nombre, datos.descripcion ?? '', datos.color ?? '#FF7A1A', ahora(), id)

    // Se reemplaza la lista entera: es más simple y más difícil de romper
    // que ir comparando qué ítem se agregó o se sacó.
    db.prepare('DELETE FROM combo_items WHERE combo_id = ?').run(id)
    const ins = db.prepare(
      'INSERT INTO combo_items (combo_id, item_id, cantidad) VALUES (?, ?, ?)'
    )
    for (const it of datos.items ?? []) ins.run(id, it.itemId, it.cantidad ?? 1)
  })
  return obtener(id)
}

export function duplicar(id) {
  const original = obtener(id)
  if (!original) return null
  return crear({ ...original, nombre: `${original.nombre} (copia)` })
}

export function borrar(id) {
  getDb().prepare('UPDATE combos SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
    ahora(),
    ahora(),
    id
  )
  return { ok: true }
}
