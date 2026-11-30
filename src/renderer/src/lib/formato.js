/** Helpers de presentación. Nada de lógica de negocio: eso vive en @shared/calculos.js */

import { MONEDAS, MONEDA_DEFAULT } from '@shared/constantes.js'
import { formatearCentavos } from '@shared/calculos.js'

/** Formatea centavos con símbolo de moneda: 4500 → "$ 45,00" */
export function plata(centavos, moneda = MONEDA_DEFAULT) {
  return `${MONEDAS[moneda]?.simbolo ?? '$'} ${formatearCentavos(centavos)}`
}

/**
 * Color de la disponibilidad, con el mismo criterio en toda la app: gris si el
 * equipo no lleva control, amarillo cuando se acabó el margen, rojo cuando ya
 * se prometió de más. Verde no se usa a propósito: que alcance es lo normal y
 * no merece un color que le compita al total.
 *
 * @param {number|null} libres lo que devuelve restante() de @shared/stock.js
 */
export function colorStock(libres) {
  if (libres === null) return 'var(--texto-apagado)'
  if (libres < 0) return 'var(--error)'
  if (libres === 0) return 'var(--aviso)'
  return 'var(--texto-tenue)'
}

/**
 * '2026-08-15' → '15/08/2026'
 * Se reexporta desde acá para que la interfaz siga pidiendo todo el formateo a
 * este archivo, pero la implementación es compartida: el PDF y el Excel la
 * necesitan igual y viven en el proceso principal.
 */
export { fecha } from '@shared/fechas.js'
