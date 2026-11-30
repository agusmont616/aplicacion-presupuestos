/**
 * Tests del export a Excel.
 *
 * La planilla es un formulario con posiciones fijas: si alguien mueve una fila
 * el archivo sigue abriendo igual, solo que con los datos en el lugar
 * equivocado. Por eso se testean las anclas (dónde cae la cabecera, dónde
 * arrancan los ítems) y la aritmética que ve el cliente, que es la que no puede
 * fallar: cantidad × precio unitario tiene que dar el total de la línea.
 *
 * excel.js no importa nada de Electron, así que corre con `npm test`.
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ExcelJS from 'exceljs'
import { generarExcel } from '../src/main/services/excel.js'
import { calcularTotales } from '../src/shared/calculos.js'

const CARPETA = mkdtempSync(join(tmpdir(), 'presupuestos-excel-'))
process.on('exit', () => rmSync(CARPETA, { recursive: true, force: true }))

/** Genera un presupuesto y devuelve la hoja ya releída del archivo. */
async function hoja(presupuesto, config = {}) {
  const p = {
    numero: 'P-2026-0001',
    moneda: 'UYU',
    validezDias: 15,
    lineas: [],
    ...presupuesto
  }
  p.totales = calcularTotales({ ...p })

  const ruta = join(CARPETA, `${Math.random().toString(36).slice(2)}.xlsx`)
  await generarExcel(p, config, ruta)

  const wb = new ExcelJS.Workbook()
  await wb.xlsx.readFile(ruta)
  return wb.worksheets[0]
}

const linea = (extra = {}) => ({
  nombre: 'Bafle JBL PRX',
  categoria: 'audio',
  unidad: 'por día',
  precioCentavos: 180000,
  cantidad: 1,
  dias: 1,
  ...extra
})

test('la cabecera de la tabla va en la fila 17 y los ítems arrancan en la 18', async () => {
  const ws = await hoja({ lineas: [linea()] })

  assert.equal(ws.getCell('B17').value, 'ITEM')
  assert.equal(ws.getCell('I17').value, 'TOTAL')
  assert.equal(ws.getCell('B18').value, 1)
  assert.equal(ws.getCell('H18').value, 1800)
})

test('cantidad × precio unitario da el total de la línea aunque haya varios días', async () => {
  // 3 días de un equipo de $1.800 son $5.400 la unidad: si el precio unitario
  // fuera el de un día, el cliente lee la tabla y no le cierra la cuenta.
  const ws = await hoja({ lineas: [linea({ cantidad: 2, dias: 3 })] })

  const cantidad = ws.getCell('G18').value
  const unitario = ws.getCell('H18').value
  assert.equal(cantidad, 2)
  assert.equal(unitario, 5400)
  assert.equal(ws.getCell('I18').value.formula, 'G18*H18')
  assert.equal(cantidad * unitario, 10800)
})

test('el subtotal suma exactamente el rango de las líneas', async () => {
  const ws = await hoja({ lineas: [linea(), linea(), linea()] })

  // 3 líneas (18, 19, 20), una fila de aire, y el subtotal en la 22.
  assert.equal(ws.getCell('H22').value, 'Subtotal')
  assert.equal(ws.getCell('I22').value.formula, 'SUM(I18:I20)')
})

test('solo aparecen los conceptos cargados: sin descuento no hay fila de descuento', async () => {
  const ws = await hoja({ lineas: [linea()], fleteCentavos: 250000 })

  // El bloque de totales arranca en la 20 y termina en la fila del TOTAL; más
  // abajo empiezan los términos comerciales, que también pasan por la columna H.
  const etiquetas = []
  for (let f = 20; f <= 26; f += 1) {
    const v = ws.getCell(`H${f}`).value
    if (typeof v === 'string') etiquetas.push(v)
    if (v === 'TOTAL') break
  }

  assert.deepEqual(etiquetas, ['Subtotal', 'Flete', 'TOTAL'])
})

test('el total de la hoja coincide con el que calcula la app', async () => {
  const p = {
    lineas: [linea({ cantidad: 2, dias: 3 }), linea({ precioCentavos: 95000 })],
    descuentoPct: 10,
    operadoresCentavos: 800000,
    fleteCentavos: 350000,
    ivaPct: 22
  }
  const ws = await hoja(p)

  const esperado = calcularTotales(p).total / 100
  const total = ws
    .getRows(20, 12)
    .find((f) => f.getCell('H').value === 'TOTAL')
    .getCell('I').value

  assert.equal(total.result, esperado)
})

test('un presupuesto sin líneas exporta igual, no revienta', async () => {
  const ws = await hoja({ lineas: [] })

  assert.equal(ws.getCell('B17').value, 'ITEM')
  assert.equal(ws.getCell('H20').value, 'Subtotal')
})

test('los datos del cliente y de la empresa caen cada uno en su columna', async () => {
  const ws = await hoja(
    {
      clienteNombre: 'Cliente Ejemplo S.A.',
      cliente: { documento: '21-1234567-001', contacto: 'Ana', telefono: '099', email: 'a@b.uy' },
      eventoNombre: 'Misa de Pascua',
      eventoFecha: '2026-09-12'
    },
    { empresa_nombre: 'Fulanito de Tal', empresa_telefono: '09912345', empresa_email: 'fulanito@ejemplo.com' }
  )

  assert.equal(ws.getCell('C9').value, 'Cliente Ejemplo S.A.')
  assert.equal(ws.getCell('C10').value, '21-1234567-001')
  assert.equal(ws.getCell('C14').value, 'Misa de Pascua — 12/09/2026')
  assert.equal(ws.getCell('H12').value, 'Fulanito de Tal')
  assert.equal(ws.getCell('H14').value, 'fulanito@ejemplo.com')
})

test('sin ficha de cliente los campos quedan con guion, no con "undefined"', async () => {
  const ws = await hoja({ clienteNombre: '' })

  assert.equal(ws.getCell('C9').value, '—')
  assert.equal(ws.getCell('C13').value, '—')
})

test('la validez sale de los días del presupuesto, no de un valor fijo', async () => {
  const ws = await hoja({ validezDias: 30, createdAt: '2026-08-06T12:00:00.000Z' })

  const emision = ws.getCell('I9').value
  const vence = ws.getCell('I10').value
  assert.equal(Math.round((vence - emision) / 86400000), 30)
})

test('el símbolo de la moneda del presupuesto es el que se formatea', async () => {
  const pesos = await hoja({ moneda: 'UYU', lineas: [linea()] })
  const dolares = await hoja({ moneda: 'USD', lineas: [linea()] })

  assert.equal(pesos.getCell('H18').numFmt, '[$$ ]#,##0.00')
  assert.equal(dolares.getCell('H18').numFmt, '[$US$ ]#,##0.00')
})
