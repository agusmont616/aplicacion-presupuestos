/**
 * Formato de fechas, compartido entre el proceso principal y la interfaz.
 *
 * La base guarda las fechas en ISO (aaaa-mm-dd): ordena bien alfabéticamente y
 * es lo que devuelve un <input type="date">. Pero acá nadie lee una fecha así,
 * y menos un cliente: en pantalla, en el PDF y en el Excel va siempre dd/mm/aaaa.
 *
 * Vive en shared/ y no en el renderer porque el PDF y el Excel se generan en el
 * proceso principal, que no puede importar nada de src/renderer.
 */

/**
 * '2026-08-15' → '15/08/2026'
 *
 * @param {string} iso fecha en formato aaaa-mm-dd
 * @param {string} [vacio] qué devolver si no hay fecha o viene mal formada
 */
export function fecha(iso, vacio = '—') {
  if (!iso) return vacio
  const [a, m, d] = String(iso).split('-')
  if (!a || !m || !d) return vacio
  return `${d}/${m}/${a}`
}
