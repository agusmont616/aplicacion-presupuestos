/**
 * Tests de disponibilidad.
 *
 * Acá el error caro es el silencioso: prometerle al cliente seis bafles
 * cuando hay cuatro se descubre el día del evento. Por eso se testea el
 * borde de "sin definir", que es el que decide si la alerta aparece o no.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seControla, restante, faltante, usoPorItem, textoDisponible } from '../src/shared/stock.js'

test('stock 0 significa sin definir: no se controla y no falta nada', () => {
  const item = { stock: 0 }
  assert.equal(seControla(item), false)
  assert.equal(restante(item, 10), null)
  assert.equal(faltante(item, 10), 0)
})

test('restante descuenta lo ya comprometido', () => {
  assert.equal(restante({ stock: 6 }, 2), 4)
  assert.equal(restante({ stock: 6 }, 6), 0)
})

test('faltante dice cuántas unidades se prometieron de más', () => {
  assert.equal(faltante({ stock: 4 }, 6), 2)
  assert.equal(faltante({ stock: 4 }, 4), 0)
})

test('los días no consumen unidades: solo cuenta la cantidad', () => {
  const uso = usoPorItem([{ itemId: 'a', cantidad: 2, dias: 7 }])
  assert.equal(uso.get('a'), 2)
})

test('dos líneas del mismo equipo suman contra el mismo stock', () => {
  const uso = usoPorItem([
    { itemId: 'a', cantidad: 2 },
    { itemId: 'b', cantidad: 1 },
    { itemId: 'a', cantidad: 3 }
  ])
  assert.equal(uso.get('a'), 5)
  assert.equal(uso.get('b'), 1)
})

test('el texto cambia cuando ya hay unidades pedidas', () => {
  assert.equal(textoDisponible({ stock: 0 }), 'sin definir')
  assert.equal(textoDisponible({ stock: 1 }), '1 disponible')
  assert.equal(textoDisponible({ stock: 6 }), '6 disponibles')
  assert.equal(textoDisponible({ stock: 6 }, 2), '4 de 6 libres')
})

test('pasado el stock, el texto dice cuántas faltan en vez de un negativo', () => {
  assert.equal(textoDisponible({ stock: 6 }, 8), 'faltan 2 de 8')
})
