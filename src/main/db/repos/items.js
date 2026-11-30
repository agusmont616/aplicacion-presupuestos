/**
 * Catálogo de equipos.
 *
 * Un "repo" es el único lugar que escribe SQL para una tabla. La interfaz
 * nunca ve una consulta: pide `window.api.catalogo.listar()` y recibe objetos.
 */

import { getDb, ahora, nuevoId } from '../connection.js'

/** Traduce una fila de SQLite al objeto que usa la interfaz. */
function aObjeto(fila) {
  if (!fila) return null
  return {
    id: fila.id,
    nombre: fila.nombre,
    categoria: fila.categoria,
    precioCentavos: fila.precio_centavos,
    unidad: fila.unidad,
    stock: fila.stock,
    notas: fila.notas
  }
}

export function listar() {
  return getDb()
    .prepare('SELECT * FROM items WHERE deleted_at IS NULL ORDER BY categoria, nombre')
    .all()
    .map(aObjeto)
}

export function obtener(id) {
  return aObjeto(getDb().prepare('SELECT * FROM items WHERE id = ?').get(id))
}

export function crear(datos) {
  const id = nuevoId()
  const t = ahora()
  getDb()
    .prepare(
      `INSERT INTO items (id, nombre, categoria, precio_centavos, unidad, stock, notas, created_at, updated_at)
       VALUES (@id, @nombre, @categoria, @precio, @unidad, @stock, @notas, @t, @t)`
    )
    .run({
      id,
      nombre: datos.nombre,
      categoria: datos.categoria,
      precio: datos.precioCentavos ?? 0,
      unidad: datos.unidad ?? 'por día',
      stock: datos.stock ?? 0,
      notas: datos.notas ?? '',
      t
    })
  return obtener(id)
}

export function actualizar(id, datos) {
  getDb()
    .prepare(
      `UPDATE items SET
         nombre = @nombre, categoria = @categoria, precio_centavos = @precio,
         unidad = @unidad, stock = @stock, notas = @notas, updated_at = @t
       WHERE id = @id`
    )
    .run({
      id,
      nombre: datos.nombre,
      categoria: datos.categoria,
      precio: datos.precioCentavos ?? 0,
      unidad: datos.unidad ?? 'por día',
      stock: datos.stock ?? 0,
      notas: datos.notas ?? '',
      t: ahora()
    })
  return obtener(id)
}

/**
 * Borrado lógico. El ítem desaparece del catálogo pero sigue existiendo para
 * los presupuestos viejos y para la futura sincronización entre PCs.
 */
export function borrar(id) {
  getDb().prepare('UPDATE items SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
    ahora(),
    ahora(),
    id
  )
  return { ok: true }
}
