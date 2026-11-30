/** Clientes reutilizables entre presupuestos. */

import { getDb, ahora, nuevoId } from '../connection.js'

const CAMPOS = ['nombre', 'contacto', 'email', 'telefono', 'documento', 'notas']

function aObjeto(fila) {
  if (!fila) return null
  const obj = { id: fila.id }
  for (const c of CAMPOS) obj[c] = fila[c]
  return obj
}

export function listar() {
  return getDb()
    .prepare('SELECT * FROM clientes WHERE deleted_at IS NULL ORDER BY nombre')
    .all()
    .map(aObjeto)
}

export function obtener(id) {
  return aObjeto(getDb().prepare('SELECT * FROM clientes WHERE id = ?').get(id))
}

export function crear(datos) {
  const id = nuevoId()
  const t = ahora()
  getDb()
    .prepare(
      `INSERT INTO clientes (id, nombre, contacto, email, telefono, documento, notas, created_at, updated_at)
       VALUES (@id, @nombre, @contacto, @email, @telefono, @documento, @notas, @t, @t)`
    )
    .run({
      id,
      t,
      nombre: datos.nombre,
      contacto: datos.contacto ?? '',
      email: datos.email ?? '',
      telefono: datos.telefono ?? '',
      documento: datos.documento ?? '',
      notas: datos.notas ?? ''
    })
  return obtener(id)
}

export function actualizar(id, datos) {
  getDb()
    .prepare(
      `UPDATE clientes SET nombre=@nombre, contacto=@contacto, email=@email,
        telefono=@telefono, documento=@documento, notas=@notas, updated_at=@t
       WHERE id=@id`
    )
    .run({
      id,
      t: ahora(),
      nombre: datos.nombre,
      contacto: datos.contacto ?? '',
      email: datos.email ?? '',
      telefono: datos.telefono ?? '',
      documento: datos.documento ?? '',
      notas: datos.notas ?? ''
    })
  return obtener(id)
}

export function borrar(id) {
  getDb().prepare('UPDATE clientes SET deleted_at = ?, updated_at = ? WHERE id = ?').run(
    ahora(),
    ahora(),
    id
  )
  return { ok: true }
}
