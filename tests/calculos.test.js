/**
 * Tests de la matemática de plata.
 *
 * Estas son las únicas funciones donde un error se le nota al cliente en la
 * cara, así que se testean. Corren con `npm test` y NO necesitan Electron:
 * calculos.js no importa nada, por eso se puede testear solo.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  subtotalLinea,
  calcularTotales,
  aCentavos,
  formatearCentavos
} from '../src/shared/calculos.js'

test('subtotal de una línea multiplica precio, cantidad y días', () => {
  assert.equal(subtotalLinea({ precioCentavos: 4500, cantidad: 2, dias: 3 }), 27000)
})

test('cantidad y días nunca bajan de 1', () => {
  assert.equal(subtotalLinea({ precioCentavos: 4500, cantidad: 0, dias: -5 }), 4500)
})

test('el descuento se aplica solo al equipamiento, no a operadores ni flete', () => {
  const r = calcularTotales({
    lineas: [{ precioCentavos: 10000, cantidad: 1, dias: 1 }],
    descuentoPct: 10,
    operadoresCentavos: 5000,
    fleteCentavos: 2000
  })
  assert.equal(r.subtotal, 10000)
  assert.equal(r.descuento, 1000)
  assert.equal(r.total, 16000) // 10000 - 1000 + 5000 + 2000
})

test('el IVA se calcula sobre el total ya descontado y con extras', () => {
  const r = calcularTotales({
    lineas: [{ precioCentavos: 10000, cantidad: 1, dias: 1 }],
    ivaPct: 22
  })
  assert.equal(r.iva, 2200)
  assert.equal(r.total, 12200)
})

test('un descuento del 100% deja solo los extras', () => {
  const r = calcularTotales({
    lineas: [{ precioCentavos: 50000, cantidad: 1, dias: 1 }],
    descuentoPct: 100,
    fleteCentavos: 3000
  })
  assert.equal(r.total, 3000)
})

test('presupuesto vacío da cero, no NaN', () => {
  assert.equal(calcularTotales({ lineas: [] }).total, 0)
})

test('aCentavos entiende los formatos que escribe una persona', () => {
  assert.equal(aCentavos('45'), 4500)
  assert.equal(aCentavos('45,50'), 4550)
  assert.equal(aCentavos('1.234,50'), 123450)
  assert.equal(aCentavos('US$ 45'), 4500)
  assert.equal(aCentavos(''), 0)
  assert.equal(aCentavos('cualquier cosa'), 0)
})

test('no se acumulan errores de redondeo con muchas líneas', () => {
  // El caso clásico que rompe cuando se usan decimales: 0.1 + 0.2 !== 0.3
  const lineas = Array.from({ length: 300 }, () => ({
    precioCentavos: 10,
    cantidad: 1,
    dias: 1
  }))
  assert.equal(calcularTotales({ lineas }).total, 3000)
})

test('formatearCentavos usa el formato uruguayo', () => {
  assert.equal(formatearCentavos(123450), '1.234,50')
})
