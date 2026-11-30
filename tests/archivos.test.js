/**
 * Tests del nombre de archivo de los exports.
 *
 * Son el nombre que ve el cliente cuando le llega el adjunto, así que el
 * formato no puede cambiar de un presupuesto a otro. Y un caracter prohibido
 * acá no da un nombre feo: en Windows hace fallar el guardado entero.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { nombreArchivo } from '../src/main/services/archivos.js'

test('el formato es {nombre_evento}-{fecha}-presupuesto', () => {
  assert.equal(
    nombreArchivo({ eventoNombre: 'Misa de Pascua', eventoFecha: '2026-09-12' }),
    'Misa-de-Pascua-2026-09-12-presupuesto'
  )
})

test('sin fecha de evento el tramo desaparece, no queda un hueco', () => {
  assert.equal(
    nombreArchivo({ eventoNombre: 'Fiesta de fin de año', eventoFecha: '' }),
    'Fiesta-de-fin-de-año-presupuesto'
  )
})

test('sin nombre de evento se cae al del cliente', () => {
  assert.equal(
    nombreArchivo({ eventoNombre: '', clienteNombre: 'Cliente Ejemplo S.A.', eventoFecha: '2026-09-12' }),
    'Cliente-Ejemplo-S.A-2026-09-12-presupuesto'
  )
})

test('un presupuesto sin nada todavía tiene nombre', () => {
  assert.equal(nombreArchivo({}), 'presupuesto')
  assert.equal(nombreArchivo(), 'presupuesto')
})

test('saca los caracteres que Windows rechaza', () => {
  // La barra es la peor: sin sacarla, el diálogo la lee como una subcarpeta.
  assert.equal(
    nombreArchivo({ eventoNombre: 'Show 12/9 <en vivo>: "La Sala"', eventoFecha: '2026-09-12' }),
    'Show-129-en-vivo-La-Sala-2026-09-12-presupuesto'
  )
})

test('conserva acentos, eñes y paréntesis, que son válidos', () => {
  assert.equal(
    nombreArchivo({ eventoNombre: 'Casamiento (2° turno) — Muñoz' }),
    'Casamiento-(2°-turno)-—-Muñoz-presupuesto'
  )
})

test('no deja guiones duplicados ni sueltos en las puntas', () => {
  assert.equal(nombreArchivo({ eventoNombre: '  Evento   raro  ' }), 'Evento-raro-presupuesto')
  assert.equal(nombreArchivo({ eventoNombre: '--Evento--' }), 'Evento-presupuesto')
})

test('un punto al final rompe en Windows, así que se saca', () => {
  assert.equal(nombreArchivo({ eventoNombre: 'Evento S.A.' }), 'Evento-S.A-presupuesto')
})

test('una fecha que no es aaaa-mm-dd se ignora en vez de ensuciar el nombre', () => {
  assert.equal(
    nombreArchivo({ eventoNombre: 'Evento', eventoFecha: '12/09/2026' }),
    'Evento-presupuesto'
  )
})

test('un nombre larguísimo se corta para no romper la ruta en Windows', () => {
  const largo = 'Festival '.repeat(30)
  const nombre = nombreArchivo({ eventoNombre: largo, eventoFecha: '2026-09-12' })

  assert.ok(nombre.length < 110, `quedó de ${nombre.length}`)
  assert.ok(nombre.endsWith('-2026-09-12-presupuesto'))
})
