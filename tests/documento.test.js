/**
 * Tests del modelo del documento.
 *
 * Este módulo es el que decide qué dice un presupuesto impreso, y lo consumen
 * el Excel y el PDF por igual. Un error acá sale en los dos archivos a la vez,
 * así que es el lugar donde más rinde testear: cubre los dos formatos sin
 * tener que generar ninguno.
 *
 * No importa nada de Electron, corre con `npm test`.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { armarDocumento } from '../src/main/services/documento.js'
import { calcularTotales } from '../src/shared/calculos.js'

const linea = (extra = {}) => ({
  nombre: 'Bafle JBL PRX',
  categoria: 'audio',
  unidad: 'por día',
  precioCentavos: 180000,
  cantidad: 1,
  dias: 1,
  ...extra
})

/** Arma el documento de un presupuesto, calculando sus totales como la app. */
function doc(presupuesto = {}, config = {}) {
  const p = { numero: 'P-2026-0001', moneda: 'UYU', validezDias: 15, lineas: [], ...presupuesto }
  p.totales = calcularTotales(p)
  return armarDocumento(p, config)
}

/** Busca una fila por su etiqueta en cualquiera de los bloques. */
const buscar = (filas, etiqueta) => filas.find((f) => f.etiqueta === etiqueta)

test('el bloque del cliente sale de la ficha, no del presupuesto', () => {
  const d = doc({
    clienteNombre: 'Cliente Ejemplo S.A.',
    cliente: { documento: '21-1234567-001', contacto: 'Ana', telefono: '099', email: 'a@b.uy' }
  })

  assert.equal(buscar(d.cliente, 'Cliente').valor, 'Cliente Ejemplo S.A.')
  assert.equal(buscar(d.cliente, 'RUT').valor, '21-1234567-001')
  assert.equal(buscar(d.cliente, 'Contacto').valor, 'Ana')
  assert.equal(buscar(d.cliente, 'Teléfono').valor, '099')
  assert.equal(buscar(d.cliente, 'Email').valor, 'a@b.uy')
})

test('sin ficha de cliente los campos quedan con guion, no con "undefined"', () => {
  const d = doc({ clienteNombre: '' })
  assert.deepEqual(
    d.cliente.map((f) => f.valor),
    ['—', '—', '—', '—', '—', '—']
  )
})

test('el evento junta nombre y fecha, y aguanta que falte cualquiera', () => {
  assert.equal(
    buscar(doc({ eventoNombre: 'Misa', eventoFecha: '2026-09-12' }).cliente, 'Evento').valor,
    'Misa — 12/09/2026'
  )
  assert.equal(buscar(doc({ eventoNombre: 'Misa' }).cliente, 'Evento').valor, 'Misa')
  assert.equal(buscar(doc({ eventoFecha: '2026-09-12' }).cliente, 'Evento').valor, '12/09/2026')
})

test('"válido hasta" son los días de validez contados desde la emisión', () => {
  const d = doc({ validezDias: 30, createdAt: '2026-08-07T12:00:00.000Z' })

  const emision = buscar(d.empresa, 'Fecha de cotización:')
  const vence = buscar(d.empresa, 'Válido hasta:')
  assert.equal(emision.valor, '07/08/2026')
  assert.equal(vence.valor, '06/09/2026')
  // El Excel escribe la fecha real; el PDF, el texto. Los dos tienen que estar.
  assert.ok(emision.fecha instanceof Date)
  assert.equal(Math.round((vence.fecha - emision.fecha) / 86400000), 30)
})

test('el precio unitario incluye los días, para que cantidad × unitario cierre', () => {
  const [item] = doc({ lineas: [linea({ cantidad: 2, dias: 3 })] }).items

  assert.equal(item.cantidad, 2)
  assert.equal(item.unitarioCentavos, 540000) // 1800 × 3 días
  assert.equal(item.totalCentavos, 1080000)
  assert.equal(item.cantidad * item.unitarioCentavos, item.totalCentavos)
})

test('el detalle de la línea dice combo, rubro y el precio por día', () => {
  const [conDias] = doc({ lineas: [linea({ dias: 3, comboNombre: 'Audio base' })] }).items
  assert.equal(conDias.detalle, 'Combo: Audio base  ·  Audio  ·  3 días × $ 1.800,00 por día')

  const [unDia] = doc({ lineas: [linea()] }).items
  assert.equal(unDia.detalle, 'Audio  ·  por día')
})

test('los ítems vienen numerados desde 1', () => {
  const d = doc({ lineas: [linea(), linea(), linea()] })
  assert.deepEqual(d.items.map((i) => i.orden), [1, 2, 3])
})

test('solo aparecen los conceptos cargados', () => {
  const soloLineas = doc({ lineas: [linea()] })
  assert.deepEqual(soloLineas.totales.map((t) => t.clave), ['subtotal', 'total'])

  const completo = doc({
    lineas: [linea()],
    descuentoPct: 10,
    operadoresCentavos: 800000,
    fleteCentavos: 350000,
    ivaPct: 22
  })
  assert.deepEqual(completo.totales.map((t) => t.clave), [
    'subtotal',
    'descuento',
    'operadores',
    'flete',
    'iva',
    'total'
  ])
})

test('el descuento va en negativo y el TOTAL destacado', () => {
  const d = doc({ lineas: [linea()], descuentoPct: 10 })

  assert.equal(buscar(d.totales, 'Descuento (10%)').centavos, -18000)
  assert.equal(d.totales.at(-1).clave, 'total')
  assert.equal(d.totales.at(-1).destacado, true)
})

test('el porcentaje viaja aparte de la etiqueta, para la fórmula del Excel', () => {
  const d = doc({ lineas: [linea()], descuentoPct: 10, ivaPct: 22 })

  assert.equal(buscar(d.totales, 'Descuento (10%)').pct, 10)
  assert.equal(buscar(d.totales, 'IVA (22%)').pct, 22)
})

test('el total del documento es el que calcula la app', () => {
  const p = {
    lineas: [linea({ cantidad: 2, dias: 3 }), linea({ precioCentavos: 95000 })],
    descuentoPct: 10,
    operadoresCentavos: 800000,
    fleteCentavos: 350000,
    ivaPct: 22
  }
  assert.equal(doc(p).totales.at(-1).centavos, calcularTotales(p).total)
})

test('un término sin valor no ocupa una fila', () => {
  const vacio = doc({ condiciones: '' }, {})
  assert.equal(buscar(vacio.terminos, 'Datos bancarios'), undefined)
  assert.equal(buscar(vacio.terminos, 'Condiciones de servicio'), undefined)

  const cargado = doc({ condiciones: 'Las de siempre.' }, { datos_bancarios: 'Cuenta 123' })
  assert.equal(buscar(cargado.terminos, 'Condiciones de servicio').valor, 'Las de siempre.')
  assert.equal(buscar(cargado.terminos, 'Datos bancarios').valor, 'Cuenta 123')
})

test('las condiciones del presupuesto le ganan a las de Ajustes', () => {
  const d = doc({ condiciones: 'Las de este evento.' }, { condiciones: 'Las de siempre.' })
  assert.equal(buscar(d.terminos, 'Condiciones de servicio').valor, 'Las de este evento.')

  const heredadas = doc({ condiciones: '' }, { condiciones: 'Las de siempre.' })
  assert.equal(buscar(heredadas.terminos, 'Condiciones de servicio').valor, 'Las de siempre.')
})

test('la forma de pago cae en "A definir" si Ajustes no la tiene', () => {
  assert.equal(buscar(doc().terminos, 'Forma de pago').valor, 'A definir')
})

test('el pie saltea los datos de empresa que falten', () => {
  assert.equal(
    doc({}, { empresa_direccion: 'Calle Falsa 123', empresa_telefono: '09912345' }).pie,
    'Calle Falsa 123 - T: 09912345'
  )
  assert.equal(doc({}, {}).pie, '')
})

test('sin número el documento lo deja vacío, no pone "undefined"', () => {
  assert.equal(doc({ numero: '' }).numero, '')
  assert.equal(doc({ numero: undefined }).numero, '')
})

test('el símbolo sale de la moneda del presupuesto', () => {
  assert.equal(doc({ moneda: 'UYU' }).simbolo, '$')
  assert.equal(doc({ moneda: 'USD' }).simbolo, 'US$')
})
