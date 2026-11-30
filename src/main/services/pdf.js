/**
 * Dibuja un presupuesto como PDF, con el mismo formulario que el Excel.
 *
 * QUÉ dice el documento lo decide documento.js, compartido con excel.js. Acá
 * queda solo el CÓMO: una plantilla HTML que imita la planilla original.
 *
 * No hace falta ninguna librería para generarlo: Electron trae Chromium
 * adentro, así que armamos el HTML, lo cargamos en una ventana invisible y
 * usamos printToPDF. Sale con la misma calidad que "Imprimir a PDF" del
 * navegador, y no agrega ni una dependencia ni un peso al proyecto.
 *
 * (Convertir el .xlsx a PDF sería lo más directo, pero no hay con qué: ExcelJS
 * escribe el formato, no lo dibuja, y las alternativas obligan a instalar
 * LibreOffice en cada PC.)
 */

import { BrowserWindow } from 'electron'
import { writeFileSync } from 'fs'
import { formatearCentavos } from '../../shared/calculos.js'
import { armarDocumento } from './documento.js'

// La misma paleta que el Excel, para que los dos archivos se vean hermanos.
const VIOLETA = '#674EA7'
const LAVANDA = '#D9D2E9'

export async function generarPdf(presupuesto, config, rutaDestino, logoDataUrl = '') {
  const html = plantilla(armarDocumento(presupuesto, config), logoDataUrl)

  const ventana = new BrowserWindow({
    show: false,
    webPreferences: { offscreen: true, javascript: false }
  })

  try {
    await ventana.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    const pdf = await ventana.webContents.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
    })
    writeFileSync(rutaDestino, pdf)
    return rutaDestino
  } finally {
    ventana.destroy()
  }
}

function esc(texto) {
  return String(texto ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  )
}

/** Respeta los saltos de línea que el usuario escribió en Ajustes. */
function escMultilinea(texto) {
  return esc(texto).replace(/\n/g, '<br>')
}

function plantilla(doc, logoDataUrl) {
  const m = (centavos) => `${doc.simbolo} ${formatearCentavos(centavos)}`

  const filasCliente = doc.cliente
    .map(
      ({ etiqueta, valor }) => `
      <tr><th>${esc(etiqueta)}</th><td>${esc(valor)}</td></tr>`
    )
    .join('')

  // El bloque de la empresa arranca con las dos fechas y sigue con el contacto,
  // igual que en el Excel; acá no hace falta saltear ninguna fila.
  const filasEmpresa = doc.empresa
    .map(
      ({ etiqueta, valor }) => `
      <tr><th>${esc(etiqueta)}</th><td>${esc(valor)}</td></tr>`
    )
    .join('')

  const filasItems = doc.items
    .map(
      (i) => `
      <tr>
        <td class="c">${i.orden}</td>
        <td>
          <div class="nombre">${esc(i.nombre)}</div>
          ${i.detalle ? `<div class="detalle">${esc(i.detalle)}</div>` : ''}
        </td>
        <td class="c">${i.cantidad}</td>
        <td class="d">${m(i.unitarioCentavos)}</td>
        <td class="d">${m(i.totalCentavos)}</td>
      </tr>`
    )
    .join('')

  const filasTotales = doc.totales
    .map(
      (t) => `
      <tr${t.destacado ? ' class="final"' : ''}>
        <th>${esc(t.etiqueta)}</th>
        <td class="d">${m(t.centavos)}</td>
      </tr>`
    )
    .join('')

  const filasTerminos = doc.terminos
    .map(
      ({ etiqueta, valor }) => `
      <tr><th>${esc(etiqueta)}</th><td>${escMultilinea(valor)}</td></tr>`
    )
    .join('')

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 11px;
         color: #000; }

  /* Encabezado: logo a la izquierda, número de cotización a la derecha */
  header { display: flex; align-items: flex-start; justify-content: space-between;
           margin-bottom: 18px; }
  .logo { height: 78px; display: block; }
  .cotizacion { font-size: 17px; font-weight: 700; color: ${VIOLETA};
                letter-spacing: .5px; text-align: right; }

  /* Las dos columnas de datos, una al lado de la otra */
  .datos { display: flex; gap: 14px; margin-bottom: 20px; }
  .datos table { flex: 1; border-collapse: collapse; }
  .datos th, .datos td { border: 1px solid #000; padding: 3px 7px;
                         font-size: 11px; vertical-align: middle; }
  .datos th { font-weight: 700; text-align: left; white-space: nowrap; width: 1%; }
  .datos td { text-align: center; }
  .datos .empresa td { text-align: right; }

  /* Tabla de ítems */
  table.items { width: 100%; border-collapse: collapse; }
  table.items th, table.items td { border: 1px solid #000; padding: 5px 7px;
                                   vertical-align: middle; }
  table.items thead th { background: ${LAVANDA}; font-size: 11px; font-weight: 700;
                         text-align: center; }
  /* Que la cabecera se repita si la tabla parte en dos páginas. */
  table.items thead { display: table-header-group; }
  table.items tr { page-break-inside: avoid; }
  .nombre { font-size: 12px; font-weight: 700; text-align: center; }
  .detalle { font-size: 10px; font-style: italic; text-align: center; margin-top: 2px; }
  .c { text-align: center; }
  .d { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }

  /* Totales, alineados a la derecha bajo la tabla */
  table.totales { margin: 14px 0 0 auto; border-collapse: collapse; min-width: 260px; }
  table.totales th, table.totales td { border: 1px solid #000; padding: 4px 8px;
                                       font-size: 11px; }
  table.totales th { font-weight: 700; text-align: center; }
  table.totales .final th, table.totales .final td { background: ${LAVANDA};
                                                     font-weight: 700; font-size: 12px; }

  /* Términos comerciales */
  .terminos { margin-top: 26px; page-break-inside: avoid; }
  .terminos .banner { background: ${LAVANDA}; border: 1px solid #000;
                      border-bottom: none; padding: 6px; text-align: center;
                      font-weight: 700; font-size: 11px; }
  .terminos table { width: 100%; border-collapse: collapse; }
  .terminos th, .terminos td { border: 1px solid #000; padding: 5px 8px;
                               font-size: 11px; vertical-align: middle; }
  .terminos th { font-weight: 700; text-align: left; white-space: nowrap; width: 1%; }
  .terminos td { text-align: center; }

  footer { margin-top: 22px; text-align: center; font-size: 11px; color: ${VIOLETA}; }
</style></head>
<body>
  <header>
    ${logoDataUrl ? `<img class="logo" src="${logoDataUrl}" alt="">` : '<div></div>'}
    ${doc.numero ? `<div class="cotizacion">COTIZACIÓN: ${esc(doc.numero)}</div>` : ''}
  </header>

  <div class="datos">
    <table><tbody>${filasCliente}</tbody></table>
    <table class="empresa"><tbody>${filasEmpresa}</tbody></table>
  </div>

  <table class="items">
    <thead><tr>
      <th>ITEM</th><th>DESCRIPCIÓN</th><th>CANT</th><th>PRECIO UNIT</th><th>TOTAL</th>
    </tr></thead>
    <tbody>${filasItems}</tbody>
  </table>

  <table class="totales"><tbody>${filasTotales}</tbody></table>

  <div class="terminos">
    <div class="banner">TÉRMINOS COMERCIALES</div>
    <table><tbody>${filasTerminos}</tbody></table>
  </div>

  <footer>${esc(doc.pie)}</footer>
</body></html>`
}
