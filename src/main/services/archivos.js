/**
 * Nombre con el que se ofrece guardar un presupuesto exportado.
 *
 * Formato: {nombre_evento}-{fecha}-presupuesto
 *
 * La fecha va en ISO (aaaa-mm-dd) y no en dd-mm-aaaa como el resto de la app.
 * Es la única excepción a la regla de fechas.js, y es a propósito: acá la fecha
 * no se lee, se ordena. En una carpeta con cien presupuestos, ordenar por
 * nombre los deja en orden cronológico.
 *
 * Los tramos vacíos se caen solos: un presupuesto sin fecha de evento sale
 * "Fiesta-de-fin-de-año-presupuesto" y no con un hueco en el medio.
 *
 * No importa nada de Electron a propósito, así se puede testear con `npm test`.
 */

/** Lo que Windows rechaza en un nombre de archivo. */
const ILEGALES = /[<>:"/\\|?*\x00-\x1F]/g

/** Tope del tramo del evento. Un nombre larguísimo rompe rutas en Windows. */
const MAXIMO_EVENTO = 80

/**
 * @param {{eventoNombre?: string, clienteNombre?: string, eventoFecha?: string}} presupuesto
 * @returns {string} nombre sin extensión
 */
export function nombreArchivo(presupuesto = {}) {
  // Sin nombre de evento se usa el del cliente: es lo que permite distinguir
  // dos borradores sueltos en la carpeta.
  const evento = limpiar(presupuesto.eventoNombre) || limpiar(presupuesto.clienteNombre)

  const partes = [evento.slice(0, MAXIMO_EVENTO), fechaValida(presupuesto.eventoFecha), 'presupuesto']

  return partes
    .filter(Boolean)
    .join('-')
    .replace(/-+/g, '-')
}

/** Acepta solo aaaa-mm-dd, que es lo que devuelve un <input type="date">. */
function fechaValida(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso ?? '')) ? iso : ''
}

/**
 * Deja el texto usable como nombre de archivo.
 *
 * Se sacan los caracteres prohibidos en vez de permitir solo una lista: con una
 * lista blanca, "Casamiento (2° turno)" perdía los paréntesis y el símbolo, y
 * el nombre del archivo dejaba de parecerse al del evento.
 */
function limpiar(texto) {
  return String(texto ?? '')
    .replace(ILEGALES, '')
    .replace(/[\s_]+/g, '-') // los espacios pasan a ser guiones, como el separador
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '') // Windows tampoco acepta puntos al principio ni al final
}
