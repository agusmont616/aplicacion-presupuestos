/**
 * QUÉ DICE UN PRESUPUESTO — la descripción del documento, sin nada de formato.
 *
 * El Excel y el PDF son el mismo documento impreso de dos maneras. Antes cada
 * uno decidía por su cuenta qué campos mostraba, con qué etiquetas y en qué
 * orden, y pasó lo que tenía que pasar: al Excel se le agregaron el bloque del
 * cliente y el de términos comerciales, al PDF no, y el mismo presupuesto salía
 * diciendo dos cosas distintas según el botón que apretaras.
 *
 * Así que acá vive UNA sola respuesta a "qué dice el documento", y en
 * excel.js / pdf.js queda solamente "cómo se dibuja". Agregar un campo se hace
 * en este archivo y aparece en los dos lados.
 *
 * Lo que NO decide este módulo: anchos, colores, tipografías, saltos de página
 * ni las fórmulas del Excel. Eso es dibujo y es distinto en cada formato.
 *
 * No importa nada de Electron: se testea con `npm test`.
 */

import { CATEGORIAS, MONEDAS } from '../../shared/constantes.js'
import { subtotalLinea, formatearCentavos } from '../../shared/calculos.js'
import { fecha } from '../../shared/fechas.js'

/**
 * @param {object} p presupuesto, ya con `cliente` y `totales` resueltos
 * @param {object} config valores de la tabla config
 * @returns {object} la descripción del documento
 */
export function armarDocumento(p, config = {}) {
  const simbolo = MONEDAS[p.moneda]?.simbolo ?? '$'

  const emision = aFecha(p.emitidoAt || p.createdAt) ?? new Date()
  const vence = new Date(emision)
  vence.setDate(vence.getDate() + (Number(p.validezDias) || 15))

  return {
    numero: p.numero || '',
    moneda: p.moneda,
    simbolo,
    cliente: bloqueCliente(p),
    empresa: bloqueEmpresa(config, emision, vence),
    items: items(p, simbolo),
    totales: totales(p),
    terminos: terminos(p, config),
    pie: pie(config)
  }
}

/** Columna izquierda del encabezado: a quién se le cotiza. */
function bloqueCliente(p) {
  const c = p.cliente ?? {}
  const evento = [p.eventoNombre, fecha(p.eventoFecha, '')].filter(Boolean).join(' — ')

  return [
    { etiqueta: 'Cliente', valor: p.clienteNombre || '—' },
    { etiqueta: 'RUT', valor: c.documento || '—' },
    { etiqueta: 'Contacto', valor: c.contacto || '—' },
    { etiqueta: 'Teléfono', valor: c.telefono || '—' },
    { etiqueta: 'Email', valor: c.email || '—' },
    { etiqueta: 'Evento', valor: evento || '—' }
  ]
}

/**
 * Columna derecha del encabezado: quién cotiza y hasta cuándo.
 *
 * Las dos primeras filas llevan `fecha` además del texto. El Excel escribe ahí
 * una fecha de verdad —así se puede ordenar y reformatear en la planilla— y el
 * PDF usa el texto ya armado.
 */
function bloqueEmpresa(config, emision, vence) {
  return [
    { etiqueta: 'Fecha de cotización:', valor: comoTexto(emision), fecha: emision },
    { etiqueta: 'Válido hasta:', valor: comoTexto(vence), fecha: vence },
    { etiqueta: 'Por:', valor: config.empresa_nombre || '—' },
    { etiqueta: 'Tel:', valor: config.empresa_telefono || '—' },
    { etiqueta: 'email:', valor: config.empresa_email || '—' }
  ]
}

/** Una entrada por línea del presupuesto, ya numeradas. */
function items(p, simbolo) {
  return (p.lineas ?? []).map((l, i) => {
    const dias = Math.max(1, Number(l.dias) || 1)
    const cantidad = Math.max(1, Number(l.cantidad) || 1)
    // Con varios días el "precio unitario" del documento es el del alquiler
    // completo. Si fuera el de un día, cantidad × unitario no daría el total y
    // el cliente lo lee como un error de cuenta.
    const unitarioCentavos = (Number(l.precioCentavos) || 0) * dias

    return {
      orden: i + 1,
      nombre: l.nombre || '—',
      detalle: detalleLinea(l, dias, simbolo),
      cantidad,
      unitarioCentavos,
      totalCentavos: subtotalLinea(l)
    }
  })
}

/** Segunda línea de la descripción: combo, rubro, unidad y días. */
function detalleLinea(l, dias, simbolo) {
  const partes = []
  if (l.comboNombre) partes.push(`Combo: ${l.comboNombre}`)

  const rubro = CATEGORIAS[l.categoria]?.label
  if (rubro) partes.push(rubro)

  if (dias > 1) {
    const porDia = formatearCentavos(Number(l.precioCentavos) || 0)
    partes.push(`${dias} días × ${simbolo} ${porDia} ${l.unidad || 'por día'}`)
  } else if (l.unidad) {
    partes.push(l.unidad)
  }

  return partes.join('  ·  ')
}

/**
 * Las filas del bloque de totales, en orden.
 *
 * Solo aparecen los conceptos cargados: una fila "Flete $ 0,00" no aporta. La
 * `clave` la usa el Excel para armar la fórmula que corresponde; el PDF la
 * ignora y solo imprime el importe.
 */
function totales(p) {
  const t = p.totales ?? {}
  const filas = [{ clave: 'subtotal', etiqueta: 'Subtotal', centavos: t.subtotal ?? 0 }]

  // `pct` va aparte de la etiqueta a propósito: el Excel lo necesita para armar
  // la fórmula, y sacarlo de "Descuento (10%)" con una expresión regular sería
  // volver a leer un texto pensado para mirar, no para calcular.
  if (Number(p.descuentoPct) > 0) {
    filas.push({
      clave: 'descuento',
      etiqueta: `Descuento (${p.descuentoPct}%)`,
      pct: Number(p.descuentoPct),
      centavos: -(t.descuento ?? 0)
    })
  }
  if (Number(p.operadoresCentavos) > 0) {
    filas.push({ clave: 'operadores', etiqueta: 'Operadores', centavos: p.operadoresCentavos })
  }
  if (Number(p.fleteCentavos) > 0) {
    filas.push({ clave: 'flete', etiqueta: 'Flete', centavos: p.fleteCentavos })
  }
  if (Number(p.ivaPct) > 0) {
    filas.push({
      clave: 'iva',
      etiqueta: `IVA (${p.ivaPct}%)`,
      pct: Number(p.ivaPct),
      centavos: t.iva ?? 0
    })
  }

  filas.push({ clave: 'total', etiqueta: 'TOTAL', centavos: t.total ?? 0, destacado: true })
  return filas
}

/** Bloque "Términos comerciales". Lo que no esté cargado no ocupa una fila. */
function terminos(p, config) {
  const validez = Number(p.validezDias) || 15

  return [
    { etiqueta: 'Condiciones de servicio', valor: p.condiciones || config.condiciones || '' },
    {
      etiqueta: 'Condiciones de venta',
      valor: `Cotización válida por ${validez} días a partir de su emisión.`
    },
    { etiqueta: 'Moneda', valor: MONEDAS[p.moneda]?.nombre?.toUpperCase() || p.moneda || '' },
    { etiqueta: 'Forma de pago', valor: config.forma_pago || 'A definir' },
    { etiqueta: 'Datos bancarios', valor: config.datos_bancarios || '' }
  ].filter((f) => f.valor !== '')
}

/** El renglón del pie: dónde encontrar a la empresa. */
function pie(config) {
  return [
    config.empresa_direccion,
    config.empresa_telefono ? `T: ${config.empresa_telefono}` : '',
    config.empresa_email,
    config.empresa_rut ? `RUT: ${config.empresa_rut}` : ''
  ]
    .filter(Boolean)
    .join(' - ')
}

/** Los timestamps de la base son ISO; el resto de las fechas, aaaa-mm-dd. */
function aFecha(valor) {
  if (!valor) return null
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Una fecha de JS al formato de toda la app: dd/mm/aaaa. */
function comoTexto(d) {
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${d.getFullYear()}`
}
