/**
 * Toda la matemática de plata de la aplicación, en funciones puras.
 *
 * REGLA IMPORTANTE: el dinero se maneja siempre en CENTAVOS, como enteros.
 * Los decimales de JavaScript no son exactos (0.1 + 0.2 !== 0.3) y en una
 * app de presupuestos eso termina en totales que no cierran por un peso.
 * Se divide por 100 únicamente al momento de mostrar el número en pantalla.
 *
 * Estas funciones no importan nada: se pueden testear sin levantar Electron.
 */

/** Redondea a entero (centavos) usando redondeo comercial. */
export function redondear(n) {
  return Math.round(n)
}

/**
 * Subtotal de una línea del presupuesto.
 * @param {{precioCentavos: number, cantidad: number, dias: number}} linea
 * @returns {number} centavos
 */
export function subtotalLinea(linea) {
  const precio = Number(linea.precioCentavos) || 0
  const cantidad = Math.max(1, Number(linea.cantidad) || 1)
  const dias = Math.max(1, Number(linea.dias) || 1)
  return redondear(precio * cantidad * dias)
}

/**
 * Suma de todas las líneas, sin descuentos ni extras.
 * @param {Array<{precioCentavos: number, cantidad: number, dias: number}>} lineas
 * @returns {number} centavos
 */
export function subtotalGeneral(lineas) {
  return lineas.reduce((acc, l) => acc + subtotalLinea(l), 0)
}

/**
 * Calcula el desglose completo de un presupuesto.
 *
 * El orden importa y es el que usa el rubro: primero se descuenta sobre el
 * equipamiento, después se suman operadores y flete (que no llevan descuento),
 * y el IVA se aplica sobre ese total.
 *
 * @param {object} p
 * @param {Array} p.lineas
 * @param {number} [p.descuentoPct=0]
 * @param {number} [p.operadoresCentavos=0]
 * @param {number} [p.fleteCentavos=0]
 * @param {number} [p.ivaPct=0]
 * @returns {{subtotal:number, descuento:number, baseImponible:number, iva:number, total:number}}
 */
export function calcularTotales({
  lineas = [],
  descuentoPct = 0,
  operadoresCentavos = 0,
  fleteCentavos = 0,
  ivaPct = 0
}) {
  const subtotal = subtotalGeneral(lineas)

  const pct = Math.min(100, Math.max(0, Number(descuentoPct) || 0))
  const descuento = redondear(subtotal * (pct / 100))

  const extras = (Number(operadoresCentavos) || 0) + (Number(fleteCentavos) || 0)
  const baseImponible = subtotal - descuento + extras

  const iva = redondear(baseImponible * ((Number(ivaPct) || 0) / 100))
  const total = baseImponible + iva

  return { subtotal, descuento, baseImponible, iva, total }
}

/** Convierte lo que escribe el usuario ("1.234,50" o "1234.5") a centavos. */
export function aCentavos(entrada) {
  if (typeof entrada === 'number') return redondear(entrada * 100)
  const limpio = String(entrada ?? '')
    .replace(/[^\d,.-]/g, '')
    .replace(/\.(?=\d{3}\b)/g, '') // punto como separador de miles
    .replace(',', '.')
  const n = Number(limpio)
  return Number.isFinite(n) ? redondear(n * 100) : 0
}

/** Formatea centavos para mostrar. No agrega símbolo de moneda. */
export function formatearCentavos(centavos) {
  return (Number(centavos) / 100).toLocaleString('es-UY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}
