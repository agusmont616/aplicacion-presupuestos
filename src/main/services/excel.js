/**
 * Dibuja un presupuesto como .xlsx, imitando la planilla que se venía usando
 * a mano (resources/budget example/Presupuesto_ejemplo.xlsx).
 *
 * QUÉ dice el documento lo decide documento.js, compartido con el PDF. Acá
 * queda solo el CÓMO se dibuja en una planilla: posiciones, anchos, colores,
 * bordes y fórmulas.
 *
 * La planilla original es un formulario, no una tabla: el ancho de cada columna
 * y el bloque en el que cae cada dato son parte del diseño. Por eso acá no se
 * usa `addRow` en cascada sino posiciones fijas, con las filas de ítems como
 * único tramo que crece.
 *
 * Mapa de la hoja (columnas A..J, el resto queda fuera del área imprimible):
 *
 *   fila 2-7    logo (B2:C7) + "COTIZACIÓN: <número>" (H2, I2)
 *   fila 9-14   datos del cliente (B:E) y de la empresa (G:I)
 *   fila 17     cabecera de la tabla
 *   fila 18+    una fila por línea del presupuesto
 *   luego       totales (H:I), términos comerciales (B:I) y pie de página (A:J)
 *
 * Los importes van como fórmulas, no como números calculados: el Excel es el
 * archivo de trabajo interno y así se puede tocar una cantidad y ver el total
 * moverse. Al cliente se le manda el PDF.
 */

import ExcelJS from 'exceljs'
import { armarDocumento } from './documento.js'

// Paleta de la planilla original: violeta para los títulos y el pie, lavanda
// para el fondo de las cabeceras. Cambiar estos dos valores es todo lo que hace
// falta para pasar el documento al naranja de la marca.
const VIOLETA = 'FF674EA7'
const LAVANDA = 'FFD9D2E9'
const NEGRO = 'FF000000'

const FUENTE = 'Arial'
const FINO = { style: 'thin', color: { argb: NEGRO } }

// Columnas con nombre, para no contar letras al leer el resto del archivo.
const ITEM = 2 // B
const DESC = 3 // C  (se extiende hasta F)
const DESC_FIN = 6 // F
const CANT = 7 // G
const PRECIO = 8 // H
const TOTAL = 9 // I

const FILA_CABECERA = 17
const FILA_ITEM_1 = 18

/** Ancho útil (en caracteres) de C:F y de D:I, para estimar alturas. */
const ANCHO_DESC = 68
const ANCHO_TERMINO = 92

export async function generarExcel(presupuesto, config, rutaDestino, logoBuffer = null) {
  const doc = armarDocumento(presupuesto, config)

  const wb = new ExcelJS.Workbook()
  wb.creator = config.empresa_nombre || 'Presupuestos de Eventos'
  wb.created = new Date()

  const ws = wb.addWorksheet('Presupuesto', {
    views: [{ showGridLines: false }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'portrait',
      horizontalCentered: true,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0, // a lo largo puede ocupar las páginas que necesite
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0, footer: 0 },
      printTitlesRow: `${FILA_CABECERA}:${FILA_CABECERA}`
    }
  })

  ws.columns = [
    { width: 9.56 }, // A  margen / pie
    { width: 11.22 }, // B  etiquetas y nº de ítem
    { width: 10.44 }, // C ┐
    { width: 10.78 }, // D │ descripción
    { width: 23.67 }, // E │
    { width: 27.33 }, // F ┘
    { width: 7.22 }, // G  cantidad
    { width: 14.67 }, // H  precio unitario
    { width: 13.44 }, // I  total
    { width: 10 } // J  margen derecho del pie
  ]

  const moneda = `[$${doc.simbolo} ]#,##0.00`

  encabezado(ws, doc, logoBuffer, wb)
  const filasItems = tablaItems(ws, doc, moneda)
  const filaFin = totales(ws, doc, filasItems, moneda)
  const filaTerminos = terminos(ws, doc, filaFin + 2)
  pie(ws, doc, filaTerminos + 3)

  await wb.xlsx.writeFile(rutaDestino)
  return rutaDestino
}

// ---------------------------------------------------------------------------
// Encabezado: logo, número de cotización y las dos columnas de datos
// ---------------------------------------------------------------------------

function encabezado(ws, doc, logoBuffer, wb) {
  const alturas = { 1: 15.75, 2: 15.75, 3: 15.75, 4: 16.5, 5: 16.5, 6: 16.5, 7: 16.5, 8: 24 }
  for (const [fila, alto] of Object.entries(alturas)) ws.getRow(Number(fila)).height = alto

  ws.mergeCells('B2:C7')
  if (logoBuffer) {
    const id = wb.addImage({ buffer: logoBuffer, extension: 'png' })
    // El PNG es 16:9. 155x87 px entra justo en B2:C7 (≈162x130 px) con aire.
    ws.addImage(id, { tl: { col: 1.06, row: 1.35 }, ext: { width: 155, height: 87 } })
  }

  for (const dir of ['H2', 'I2']) {
    const celda = ws.getCell(dir)
    celda.font = { name: FUENTE, size: 16, bold: true, color: { argb: VIOLETA } }
    celda.alignment = { horizontal: 'center' }
  }
  // Un presupuesto exportado sin guardar no tiene número asignado. En ese caso
  // no va tampoco la etiqueta: "COTIZACIÓN:" seguido de nada queda huérfano.
  if (doc.numero) {
    ws.getCell('H2').value = 'COTIZACIÓN:'
    ws.getCell('I2').value = doc.numero
  }

  // Izquierda: a quién se le cotiza. B = etiqueta, C:E = valor.
  doc.cliente.forEach(({ etiqueta, valor }, i) => {
    const fila = 9 + i
    ws.getRow(fila).height = 15.75

    const et = ws.getCell(fila, ITEM)
    et.value = etiqueta
    et.font = { name: FUENTE, size: 12, bold: true, color: { argb: NEGRO } }
    et.alignment = { vertical: 'middle' }
    et.border = { top: FINO, bottom: FINO, left: FINO, right: FINO }

    ws.mergeCells(fila, 3, fila, 5)
    const val = ws.getCell(fila, 3)
    val.value = valor
    val.font = { name: FUENTE, size: 12, color: { argb: NEGRO } }
    // shrinkToFit porque una celda combinada recorta lo que se pasa de ancho, y
    // un email a medias es peor que un email chico.
    val.alignment = { horizontal: 'center', vertical: 'middle', shrinkToFit: true }
    marco(ws, fila, 3, 5)
  })

  // Derecha: quién cotiza. Se saltea la fila 11, como en la planilla original:
  // las dos primeras filas son las fechas y las tres últimas el contacto.
  const filasEmpresa = [9, 10, 12, 13, 14]
  doc.empresa.forEach(({ etiqueta, valor, fecha }, i) => {
    const fila = filasEmpresa[i]

    // Las dos de fecha llevan la etiqueta ancha (G:H) y el valor en I; las tres
    // de contacto al revés: etiqueta en G y valor ancho en H:I.
    const etiquetaAncha = Boolean(fecha)
    const colEtiquetaFin = etiquetaAncha ? 8 : 7
    const colValor = etiquetaAncha ? 9 : 8

    if (etiquetaAncha) ws.mergeCells(fila, 7, fila, 8)
    else ws.mergeCells(fila, 8, fila, 9)

    const et = ws.getCell(fila, 7)
    et.value = etiqueta
    et.font = { name: FUENTE, size: 12, bold: true, color: { argb: NEGRO } }
    et.alignment = { vertical: 'middle' }
    marco(ws, fila, 7, colEtiquetaFin, { right: false })

    const val = ws.getCell(fila, colValor)
    // Una fecha de verdad y no el texto: en la planilla se puede ordenar y
    // reformatear. El PDF, que no tiene eso, usa el texto ya armado.
    val.value = fecha ?? valor
    if (fecha) val.numFmt = 'd/MM/yyyy'
    val.font = { name: FUENTE, size: 12, color: { argb: NEGRO } }
    val.alignment = { horizontal: 'right', vertical: 'middle', shrinkToFit: !fecha }
    marco(ws, fila, colValor, 9, { left: false })
  })

  ws.getRow(15).height = 16.5
  ws.getRow(16).height = 16.5
}

// ---------------------------------------------------------------------------
// Tabla de ítems
// ---------------------------------------------------------------------------

function tablaItems(ws, doc, moneda) {
  const cabecera = ws.getRow(FILA_CABECERA)
  cabecera.height = 22

  const titulos = [
    [ITEM, ITEM, 'ITEM'],
    [DESC, DESC_FIN, 'DESCRIPCIÓN'],
    [CANT, CANT, 'CANT'],
    [PRECIO, PRECIO, 'PRECIO UNIT'],
    [TOTAL, TOTAL, 'TOTAL']
  ]

  for (const [desde, hasta, texto] of titulos) {
    if (hasta > desde) ws.mergeCells(FILA_CABECERA, desde, FILA_CABECERA, hasta)
    const celda = ws.getCell(FILA_CABECERA, desde)
    celda.value = texto
    celda.font = { name: FUENTE, size: 11, bold: true, color: { argb: NEGRO } }
    celda.alignment = { horizontal: 'center', vertical: 'middle' }
    rellenar(ws, FILA_CABECERA, desde, hasta, LAVANDA)
    marco(ws, FILA_CABECERA, desde, hasta)
  }

  let fila = FILA_ITEM_1

  // Un presupuesto sin líneas igual tiene que exportar: se deja una fila vacía
  // para que la tabla no quede como un borde suelto debajo de la cabecera.
  if (doc.items.length === 0) {
    ws.getRow(fila).height = 24
    marco(ws, fila, ITEM, ITEM)
    ws.mergeCells(fila, DESC, fila, DESC_FIN)
    marco(ws, fila, DESC, DESC_FIN)
    for (const col of [CANT, PRECIO, TOTAL]) marco(ws, fila, col, col)
    return { primera: fila, ultima: fila }
  }

  for (const item of doc.items) {
    const nro = ws.getCell(fila, ITEM)
    nro.value = item.orden
    nro.font = { name: FUENTE, size: 12, color: { argb: NEGRO } }
    nro.alignment = { horizontal: 'center', vertical: 'middle' }
    marco(ws, fila, ITEM, ITEM)

    ws.mergeCells(fila, DESC, fila, DESC_FIN)
    const desc = ws.getCell(fila, DESC)
    desc.value = {
      richText: [
        { font: { name: FUENTE, size: 12, bold: true, color: { argb: NEGRO } }, text: item.nombre },
        ...(item.detalle
          ? [
              {
                font: { name: FUENTE, size: 10, italic: true, color: { argb: NEGRO } },
                text: `\n${item.detalle}`
              }
            ]
          : [])
      ]
    }
    desc.font = { name: FUENTE, size: 12, color: { argb: NEGRO } }
    desc.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    marco(ws, fila, DESC, DESC_FIN)

    const cant = ws.getCell(fila, CANT)
    cant.value = item.cantidad
    cant.font = { name: FUENTE, size: 11, color: { argb: NEGRO } }
    cant.alignment = { horizontal: 'center', vertical: 'middle' }
    marco(ws, fila, CANT, CANT)

    const precio = ws.getCell(fila, PRECIO)
    precio.value = item.unitarioCentavos / 100
    precio.numFmt = moneda
    precio.font = { name: FUENTE, size: 11, color: { argb: NEGRO } }
    precio.alignment = { horizontal: 'right', vertical: 'middle' }
    marco(ws, fila, PRECIO, PRECIO)

    const total = ws.getCell(fila, TOTAL)
    total.value = { formula: `G${fila}*H${fila}`, result: item.totalCentavos / 100 }
    total.numFmt = moneda
    total.font = { name: FUENTE, size: 11, color: { argb: NEGRO } }
    total.alignment = { horizontal: 'right', vertical: 'middle' }
    marco(ws, fila, TOTAL, TOTAL)

    ws.getRow(fila).height = alto(`${item.nombre}\n${item.detalle}`, ANCHO_DESC, 15, 26)
    fila += 1
  }

  return { primera: FILA_ITEM_1, ultima: fila - 1 }
}

// ---------------------------------------------------------------------------
// Totales
// ---------------------------------------------------------------------------

/**
 * Escribe el bloque de totales y devuelve la fila del TOTAL.
 *
 * Qué conceptos aparecen y con qué etiqueta lo decide documento.js; acá se
 * traduce cada uno a la fórmula que le corresponde, que es lo único que el PDF
 * no comparte. Se van juntando las referencias a medida que se escriben las
 * filas, así el IVA y el TOTAL suman exactamente lo que quedó arriba.
 */
function totales(ws, doc, filasItems, moneda) {
  const inicio = filasItems.ultima + 2
  ws.getRow(filasItems.ultima + 1).height = 15.75

  let fila = inicio
  const sumandos = []

  for (const t of doc.totales) {
    ws.getRow(fila).height = t.destacado ? 22 : 18

    const et = ws.getCell(fila, PRECIO)
    et.value = t.etiqueta
    et.font = { name: FUENTE, size: 11, bold: true, color: { argb: NEGRO } }
    et.alignment = { horizontal: 'center', vertical: 'middle' }
    marco(ws, fila, PRECIO, PRECIO)

    const val = ws.getCell(fila, TOTAL)
    val.value = formulaTotal(t, filasItems, sumandos) ?? t.centavos / 100
    val.numFmt = moneda
    val.font = { name: FUENTE, size: 11, bold: Boolean(t.destacado), color: { argb: NEGRO } }
    val.alignment = { horizontal: 'right', vertical: 'middle' }
    marco(ws, fila, TOTAL, TOTAL)

    if (t.destacado) {
      rellenar(ws, fila, PRECIO, TOTAL, LAVANDA)
      // rellenar() pisa el borde, así que se vuelve a dibujar.
      marco(ws, fila, PRECIO, PRECIO)
      marco(ws, fila, TOTAL, TOTAL)
    }

    // El TOTAL cierra el bloque y no suma contra sí mismo.
    if (t.clave !== 'total') sumandos.push(`I${fila}`)
    fila += 1
  }

  return fila - 1
}

/**
 * La fórmula de una fila de totales, o null si va como número suelto.
 *
 * Operadores y flete son importes que se escriben a mano en el presupuesto: no
 * salen de ninguna cuenta y ponerlos como `=8000` sería una fórmula de mentira.
 */
function formulaTotal(t, filasItems, sumandos) {
  const armar = (formula) => ({ formula, result: t.centavos / 100 })

  switch (t.clave) {
    case 'subtotal':
      return armar(`SUM(I${filasItems.primera}:I${filasItems.ultima})`)
    case 'descuento':
      // El subtotal es siempre la primera fila del bloque.
      return armar(`-${sumandos[0]}*${t.pct / 100}`)
    case 'iva':
      return armar(`(${sumandos.join('+')})*${t.pct / 100}`)
    case 'total':
      return armar(sumandos.join('+'))
    default:
      return null
  }
}

// ---------------------------------------------------------------------------
// Términos comerciales
// ---------------------------------------------------------------------------

function terminos(ws, doc, filaInicio) {
  ws.getRow(filaInicio - 1).height = 34.5

  const banner = filaInicio
  ws.mergeCells(banner, ITEM, banner, TOTAL)
  const titulo = ws.getCell(banner, ITEM)
  titulo.value = 'TÉRMINOS COMERCIALES'
  titulo.font = { name: FUENTE, size: 11, bold: true, color: { argb: NEGRO } }
  titulo.alignment = { horizontal: 'center', vertical: 'middle' }
  ws.getRow(banner).height = 27.75
  rellenar(ws, banner, ITEM, TOTAL, LAVANDA)
  marco(ws, banner, ITEM, TOTAL)

  let fila = banner + 1
  for (const { etiqueta, valor } of doc.terminos) {
    ws.mergeCells(fila, ITEM, fila, DESC)
    const et = ws.getCell(fila, ITEM)
    et.value = etiqueta
    et.font = { name: FUENTE, size: 11, bold: true, color: { argb: NEGRO } }
    et.alignment = { vertical: 'middle' }
    marco(ws, fila, ITEM, DESC)

    ws.mergeCells(fila, 4, fila, TOTAL)
    const val = ws.getCell(fila, 4)
    val.value = valor
    val.font = { name: FUENTE, size: 11, color: { argb: NEGRO } }
    val.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    marco(ws, fila, 4, TOTAL)

    ws.getRow(fila).height = alto(valor, ANCHO_TERMINO, 14, 18.75)
    fila += 1
  }

  return fila - 1
}

// ---------------------------------------------------------------------------
// Pie de página
// ---------------------------------------------------------------------------

function pie(ws, doc, fila) {
  // Aire entre los términos y el pie. Ojo con no pisar la última fila de la
  // tabla de términos, que ya tiene su alto calculado.
  for (let f = fila - 2; f < fila; f += 1) ws.getRow(f).height = 16.5

  ws.mergeCells(fila, 1, fila, 10)
  const celda = ws.getCell(fila, 1)
  celda.value = doc.pie
  celda.font = { name: FUENTE, size: 12, color: { argb: VIOLETA } }
  celda.alignment = { horizontal: 'center', vertical: 'middle' }
  ws.getRow(fila).height = 16.5
}

// ---------------------------------------------------------------------------
// Utilidades de formato
// ---------------------------------------------------------------------------

/**
 * Dibuja el recuadro de un rango horizontal.
 *
 * Dos cosas hay que saber acá. Una: las celdas de un rango combinado comparten
 * el estilo en ExcelJS, así que no sirve poner el borde izquierdo solo en la
 * primera celda — la última escritura le gana a todas. Dos: Excel no dibuja los
 * bordes interiores de una celda combinada. Entre las dos, poner el recuadro
 * completo en todas las celdas del rango da exactamente una caja.
 *
 * Los `false` son para pegar dos rangos vecinos sin que quede una raya en el
 * medio (la etiqueta y su valor, por ejemplo).
 */
function marco(ws, fila, desde, hasta, { top = true, bottom = true, left = true, right = true } = {}) {
  const borde = {}
  if (top) borde.top = FINO
  if (bottom) borde.bottom = FINO
  if (left) borde.left = FINO
  if (right) borde.right = FINO
  for (let col = desde; col <= hasta; col += 1) ws.getCell(fila, col).border = borde
}

/** Fondo sólido en todas las celdas de un rango combinado. */
function rellenar(ws, fila, desde, hasta, argb) {
  for (let col = desde; col <= hasta; col += 1) {
    ws.getCell(fila, col).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }
  }
}

/**
 * Altura estimada de una celda con wrapText.
 *
 * Excel no autoajusta el alto de las celdas combinadas, y toda la planilla lo
 * está. Se cuenta cuántas líneas entran en el ancho disponible y se multiplica;
 * conviene que sobre un poco de aire a que el texto quede cortado.
 */
function alto(texto, anchoChars, altoLinea, minimo) {
  const lineas = String(texto ?? '')
    .split('\n')
    .reduce((acc, parrafo) => acc + Math.max(1, Math.ceil(parrafo.length / anchoChars)), 0)
  return Math.max(minimo, lineas * altoLinea + 8)
}
