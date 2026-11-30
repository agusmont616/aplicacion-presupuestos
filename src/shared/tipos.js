/**
 * Definiciones de tipos con JSDoc.
 *
 * No usamos TypeScript, pero declarando los tipos acá VS Code te da
 * autocompletado y te avisa de errores igual. Se importan así:
 *
 *   /** @typedef {import('@shared/tipos.js').Item} Item *\/
 */

/**
 * @typedef {object} Item
 * @property {string} id
 * @property {string} nombre
 * @property {string} categoria   Clave de CATEGORIAS ('audio', 'luces', ...)
 * @property {number} precioCentavos
 * @property {string} unidad
 * @property {number} stock
 * @property {string} notas
 */

/**
 * @typedef {object} Combo
 * @property {string} id
 * @property {string} nombre
 * @property {string} descripcion
 * @property {string} color
 * @property {Array<{itemId: string, cantidad: number}>} items
 */

/**
 * @typedef {object} Cliente
 * @property {string} id
 * @property {string} nombre
 * @property {string} contacto
 * @property {string} email
 * @property {string} telefono
 * @property {string} notas
 */

/**
 * Una línea de presupuesto guarda una COPIA de los datos del ítem
 * (nombre, precio, unidad) al momento de emitirse. Si mañana sube el precio
 * del bafle, los presupuestos viejos no cambian de total.
 *
 * @typedef {object} LineaPresupuesto
 * @property {string} id
 * @property {string|null} itemId       Referencia al catálogo, puede quedar en null
 * @property {string} nombre            Copia congelada
 * @property {string} categoria         Copia congelada
 * @property {string} unidad            Copia congelada
 * @property {number} precioCentavos    Copia congelada
 * @property {number} cantidad
 * @property {number} dias
 * @property {number} orden
 * @property {string|null} comboNombre
 * @property {string|null} comboColor
 */

/**
 * @typedef {object} Presupuesto
 * @property {string} id
 * @property {string} numero            'P-2026-0001'
 * @property {string|null} clienteId
 * @property {string} eventoNombre
 * @property {string} eventoFecha       ISO 'YYYY-MM-DD'
 * @property {string} estado            Clave de ESTADOS
 * @property {string} moneda            'USD' | 'UYU'
 * @property {number} tipoCambio
 * @property {number} descuentoPct
 * @property {number} operadoresCentavos
 * @property {number} fleteCentavos
 * @property {number} ivaPct
 * @property {string} condiciones
 * @property {number} validezDias
 * @property {LineaPresupuesto[]} lineas
 */

export {}
