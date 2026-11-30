/**
 * Presupuestos.
 *
 * Detalle clave: al guardar, cada línea copia el nombre, la unidad y el precio
 * del ítem. Es "congelar" el precio. Si en marzo sube el bafle, el presupuesto
 * de enero sigue diciendo lo que se le cotizó al cliente en enero.
 */

import { getDb, ahora, nuevoId, enTransaccion } from '../connection.js'
import { siguienteNumero } from '../../services/numeracion.js'
import { calcularTotales } from '../../../shared/calculos.js'
import { MONEDA_DEFAULT } from '../../../shared/constantes.js'

function cabeceraAObjeto(f) {
  if (!f) return null
  return {
    id: f.id,
    numero: f.numero,
    clienteId: f.cliente_id,
    clienteNombre: f.cliente_nombre ?? '',
    eventoNombre: f.evento_nombre,
    eventoFecha: f.evento_fecha,
    estado: f.estado,
    moneda: f.moneda,
    tipoCambio: f.tipo_cambio,
    descuentoPct: f.descuento_pct,
    operadoresCentavos: f.operadores_centavos,
    fleteCentavos: f.flete_centavos,
    ivaPct: f.iva_pct,
    condiciones: f.condiciones,
    validezDias: f.validez_dias,
    emitidoAt: f.emitido_at,
    createdAt: f.created_at
  }
}

function lineaAObjeto(f) {
  return {
    id: f.id,
    itemId: f.item_id,
    nombre: f.nombre,
    categoria: f.categoria,
    unidad: f.unidad,
    precioCentavos: f.precio_centavos,
    cantidad: f.cantidad,
    dias: f.dias,
    orden: f.orden,
    comboNombre: f.combo_nombre,
    comboColor: f.combo_color
  }
}

/** Lista para la pantalla de Guardados: cabeceras + total calculado. */
export function listar({ estado = null, texto = '' } = {}) {
  const db = getDb()
  const filas = db
    .prepare(
      `SELECT p.*, c.nombre AS cliente_nombre
       FROM presupuestos p
       LEFT JOIN clientes c ON c.id = p.cliente_id
       WHERE p.deleted_at IS NULL
         AND (@estado IS NULL OR p.estado = @estado)
         AND (@texto = '' OR p.numero LIKE @like OR p.evento_nombre LIKE @like OR c.nombre LIKE @like)
       ORDER BY p.created_at DESC`
    )
    .all({ estado, texto, like: `%${texto}%` })

  const lineas = db.prepare('SELECT * FROM presupuesto_lineas').all()

  return filas.map((f) => {
    const propias = lineas.filter((l) => l.presupuesto_id === f.id).map(lineaAObjeto)
    const totales = calcularTotales({
      lineas: propias,
      descuentoPct: f.descuento_pct,
      operadoresCentavos: f.operadores_centavos,
      fleteCentavos: f.flete_centavos,
      ivaPct: f.iva_pct
    })
    return { ...cabeceraAObjeto(f), cantidadLineas: propias.length, totales }
  })
}

export function obtener(id) {
  const db = getDb()
  const fila = db
    .prepare(
      `SELECT p.*, c.nombre AS cliente_nombre
       FROM presupuestos p LEFT JOIN clientes c ON c.id = p.cliente_id
       WHERE p.id = ?`
    )
    .get(id)
  if (!fila) return null

  const lineas = db
    .prepare('SELECT * FROM presupuesto_lineas WHERE presupuesto_id = ? ORDER BY orden')
    .all(id)
    .map(lineaAObjeto)

  const totales = calcularTotales({
    lineas,
    descuentoPct: fila.descuento_pct,
    operadoresCentavos: fila.operadores_centavos,
    fleteCentavos: fila.flete_centavos,
    ivaPct: fila.iva_pct
  })

  return { ...cabeceraAObjeto(fila), lineas, totales }
}

export function crear(datos) {
  const id = nuevoId()
  const t = ahora()

  enTransaccion(() => {
    const db = getDb()
    db.prepare(
      `INSERT INTO presupuestos
         (id, numero, cliente_id, evento_nombre, evento_fecha, estado, moneda, tipo_cambio,
          descuento_pct, operadores_centavos, flete_centavos, iva_pct, condiciones,
          validez_dias, created_at, updated_at)
       VALUES (@id, @numero, @clienteId, @eventoNombre, @eventoFecha, @estado, @moneda,
               @tipoCambio, @descuentoPct, @operadores, @flete, @ivaPct, @condiciones,
               @validezDias, @t, @t)`
    ).run({
      id,
      t,
      numero: siguienteNumero(),
      clienteId: datos.clienteId ?? null,
      eventoNombre: datos.eventoNombre ?? '',
      eventoFecha: datos.eventoFecha ?? '',
      estado: datos.estado ?? 'borrador',
      moneda: datos.moneda ?? MONEDA_DEFAULT,
      tipoCambio: datos.tipoCambio ?? 1,
      descuentoPct: datos.descuentoPct ?? 0,
      operadores: datos.operadoresCentavos ?? 0,
      flete: datos.fleteCentavos ?? 0,
      ivaPct: datos.ivaPct ?? 0,
      condiciones: datos.condiciones ?? '',
      validezDias: datos.validezDias ?? 15
    })

    guardarLineas(id, datos.lineas ?? [])
  })

  return obtener(id)
}

export function actualizar(id, datos) {
  enTransaccion(() => {
    const db = getDb()
    db.prepare(
      `UPDATE presupuestos SET
         cliente_id=@clienteId, evento_nombre=@eventoNombre, evento_fecha=@eventoFecha,
         estado=@estado, moneda=@moneda, tipo_cambio=@tipoCambio, descuento_pct=@descuentoPct,
         operadores_centavos=@operadores, flete_centavos=@flete, iva_pct=@ivaPct,
         condiciones=@condiciones, validez_dias=@validezDias, updated_at=@t
       WHERE id=@id`
    ).run({
      id,
      t: ahora(),
      clienteId: datos.clienteId ?? null,
      eventoNombre: datos.eventoNombre ?? '',
      eventoFecha: datos.eventoFecha ?? '',
      estado: datos.estado ?? 'borrador',
      moneda: datos.moneda ?? MONEDA_DEFAULT,
      tipoCambio: datos.tipoCambio ?? 1,
      descuentoPct: datos.descuentoPct ?? 0,
      operadores: datos.operadoresCentavos ?? 0,
      flete: datos.fleteCentavos ?? 0,
      ivaPct: datos.ivaPct ?? 0,
      condiciones: datos.condiciones ?? '',
      validezDias: datos.validezDias ?? 15
    })

    db.prepare('DELETE FROM presupuesto_lineas WHERE presupuesto_id = ?').run(id)
    guardarLineas(id, datos.lineas ?? [])
  })

  return obtener(id)
}

/** Copia un presupuesto anterior como borrador nuevo. Es el mayor ahorro de tiempo de la app. */
export function duplicar(id) {
  const original = obtener(id)
  if (!original) return null
  return crear({
    ...original,
    estado: 'borrador',
    eventoNombre: `${original.eventoNombre} (copia)`,
    eventoFecha: ''
  })
}

export function cambiarEstado(id, estado) {
  const emitido = estado === 'enviado' ? ahora() : null
  getDb()
    .prepare(
      `UPDATE presupuestos
       SET estado = ?, emitido_at = COALESCE(emitido_at, ?), updated_at = ?
       WHERE id = ?`
    )
    .run(estado, emitido, ahora(), id)
  return obtener(id)
}

export function borrar(id) {
  getDb()
    .prepare('UPDATE presupuestos SET deleted_at = ?, updated_at = ? WHERE id = ?')
    .run(ahora(), ahora(), id)
  return { ok: true }
}

/** Inserta las líneas congelando los datos que vienen de la interfaz. */
function guardarLineas(presupuestoId, lineas) {
  const stmt = getDb().prepare(
    `INSERT INTO presupuesto_lineas
       (id, presupuesto_id, item_id, nombre, categoria, unidad, precio_centavos,
        cantidad, dias, orden, combo_nombre, combo_color)
     VALUES (@id, @pid, @itemId, @nombre, @categoria, @unidad, @precio,
             @cantidad, @dias, @orden, @comboNombre, @comboColor)`
  )

  lineas.forEach((l, i) => {
    stmt.run({
      id: nuevoId(),
      pid: presupuestoId,
      itemId: l.itemId ?? null,
      nombre: l.nombre,
      categoria: l.categoria,
      unidad: l.unidad ?? 'por día',
      precio: l.precioCentavos ?? 0,
      cantidad: Math.max(1, l.cantidad ?? 1),
      dias: Math.max(1, l.dias ?? 1),
      orden: i,
      comboNombre: l.comboNombre ?? null,
      comboColor: l.comboColor ?? null
    })
  })
}
