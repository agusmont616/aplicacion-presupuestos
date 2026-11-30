/**
 * Disponibilidad de equipos: cuántas unidades hay y cuántas ya están pedidas.
 *
 * DECISIÓN IMPORTANTE — stock 0 significa "sin definir", no "no queda ninguno".
 * La columna items.stock nació con DEFAULT 0, así que todas las bases que ya
 * existen tienen el catálogo entero en cero. Si el 0 quisiera decir "no hay",
 * la app arrancaría marcando en rojo hasta el último cable y el usuario
 * aprendería a ignorar la alerta, que es la peor manera de perder una alerta.
 * Un equipo del que de verdad no queda ninguno se saca del catálogo: es
 * borrado lógico y no toca los presupuestos ya armados.
 *
 * LOS DÍAS NO CONSUMEN UNIDADES. Dos bafles siete días son dos bafles, no
 * catorce: el choque de stock es por cantidad simultánea, no por duración.
 * El día que haga falta cruzar fechas de eventos distintos, se hace acá.
 *
 * Funciones puras, sin imports: se testean sin levantar Electron.
 */

/** Un ítem con stock en este valor no se controla. Ver la nota de arriba. */
export const SIN_DEFINIR = 0

/** ¿Este ítem lleva control de disponibilidad? */
export function seControla(item) {
  return Number(item?.stock) > SIN_DEFINIR
}

/**
 * Unidades que quedan libres después de descontar las ya comprometidas.
 * @returns {number|null} null si el ítem no lleva control (no es lo mismo que 0)
 */
export function restante(item, usado = 0) {
  if (!seControla(item)) return null
  return Number(item.stock) - Math.max(0, Number(usado) || 0)
}

/**
 * Cuántas unidades faltan para cubrir lo pedido.
 * @returns {number} 0 si alcanza o si el ítem no lleva control
 */
export function faltante(item, usado = 0) {
  const libres = restante(item, usado)
  return libres === null || libres >= 0 ? 0 : -libres
}

/**
 * Mapa itemId → unidades comprometidas por las líneas de un presupuesto.
 * Sirve tanto para las líneas del presupuesto como para los ítems de un combo.
 */
export function usoPorItem(lineas = []) {
  const uso = new Map()
  for (const l of lineas) {
    if (!l.itemId) continue
    uso.set(l.itemId, (uso.get(l.itemId) ?? 0) + Math.max(0, Number(l.cantidad) || 0))
  }
  return uso
}

/**
 * Texto corto para mostrar la disponibilidad de un ítem.
 * Está acá y no en lib/formato.js porque la regla del 0 es de negocio, no de
 * presentación: si mañana cambia, tiene que cambiar en un solo lugar.
 */
export function textoDisponible(item, usado = 0) {
  const libres = restante(item, usado)
  if (libres === null) return 'sin definir'
  if (libres < 0) return `faltan ${-libres} de ${usado}`
  if (usado > 0) return `${libres} de ${item.stock} libres`
  return `${item.stock} disponible${item.stock === 1 ? '' : 's'}`
}
