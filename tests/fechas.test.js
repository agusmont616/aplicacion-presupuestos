import test from 'node:test'
import assert from 'node:assert/strict'
import { fecha } from '../src/shared/fechas.js'

test('la fecha ISO de la base se muestra dd/mm/aaaa', () => {
  assert.equal(fecha('2026-08-15'), '15/08/2026')
  assert.equal(fecha('2026-01-01'), '01/01/2026')
})

test('conserva los ceros a la izquierda que ya trae el ISO', () => {
  assert.equal(fecha('2026-03-07'), '07/03/2026')
})

test('sin fecha devuelve el guion, no "undefined"', () => {
  assert.equal(fecha(''), '—')
  assert.equal(fecha(null), '—')
  assert.equal(fecha(undefined), '—')
})

test('el texto de vacío se puede cambiar (el PDF usa "A confirmar")', () => {
  assert.equal(fecha('', 'A confirmar'), 'A confirmar')
  assert.equal(fecha('2026-08-15', 'A confirmar'), '15/08/2026')
})

test('una fecha mal formada no arma un "undefined/undefined/algo"', () => {
  assert.equal(fecha('15/08/2026'), '—')
  assert.equal(fecha('cualquier cosa'), '—')
})
