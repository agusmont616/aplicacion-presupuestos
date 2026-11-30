/**
 * COMBOS — paquetes de equipos que entran al presupuesto de una sola vez.
 *
 * Un combo guarda REFERENCIAS al catálogo, nunca copias: si mañana sube el
 * precio del bafle, el combo se actualiza solo. Es lo contrario del
 * presupuesto, que sí congela los precios al momento de armarlo
 * (ver PresupuestoPanel.jsx, que explica por qué).
 *
 * Consecuencia de esa decisión: un equipo sacado del catálogo deja adentro del
 * combo una referencia que ya no resuelve. No rompe nada, pero el combo vale
 * menos de lo que dice, así que la pantalla lo avisa en vez de disimularlo.
 */

import { useState, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CATEGORIAS } from '@shared/constantes.js'
import { restante, faltante, textoDisponible } from '@shared/stock.js'
import { plata, colorStock } from '@/lib/formato.js'
import { useApi } from '@/hooks/useApi.js'
import { useAvisos } from '@/components/Aviso.jsx'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo } from '@/components/Campo.jsx'
import { Modal } from '@/components/Modal.jsx'
import {
  ICONO_CATEGORIA,
  IconoMas,
  IconoBorrar,
  IconoEditar,
  IconoCopiar
} from '@/components/Iconos.jsx'
import { filaLista, resaltado } from '@/animations/variants.js'

/**
 * Colores que puede tomar un combo. Los primeros cuatro son los de los rubros,
 * para que un combo de sonido se pueda pintar como el rubro audio.
 * Acá van los valores y no las variables de tokens.css porque este color no es
 * estilo: se guarda como texto en la base y viaja hasta el PDF.
 */
const PALETA = [
  ...Object.values(CATEGORIAS).map((c) => c.color),
  '#4CD787',
  '#F5A623',
  '#E5484D'
]

const FORMULARIO_VACIO = { nombre: '', descripcion: '', color: PALETA[0], items: [] }

/**
 * @param {object[]|null} inventario catálogo, cargado en App.jsx (ver por qué allá)
 * @param {Map<string, number>} usado itemId → unidades que el presupuesto ya pidió
 */
export function CombosPanel({ inventario, usado, onCargarCombo }) {
  const { datos: combos, cargando, recargar } = useApi(() => window.api.combos.listar())
  const { mostrar } = useAvisos()

  const [busqueda, setBusqueda] = useState('')
  const [editorAbierto, setEditorAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [busquedaInventario, setBusquedaInventario] = useState('')
  const [guardando, setGuardando] = useState(false)
  // El destello marca cuál combo se acaba de cargar. Lleva una clave que cambia
  // en cada click para que la animación vuelva a arrancar si es el mismo combo.
  const [destello, setDestello] = useState(null)

  /** Los combos traen itemId; el precio y el nombre están del lado del catálogo. */
  const porId = useMemo(
    () => new Map((inventario ?? []).map((i) => [i.id, i])),
    [inventario]
  )

  /**
   * Resuelve un combo contra el catálogo actual: qué hay, qué falta, cuánto
   * vale y —lo importante para no sobrevender— cuáles de sus equipos no
   * entrarían en el stock que queda libre después de lo que ya pide el
   * presupuesto en curso.
   */
  const resolver = useMemo(
    () => (combo) => {
      const lineas = []
      let faltantes = 0
      const sinStock = []
      for (const l of combo.items) {
        const item = porId.get(l.itemId)
        if (!item) {
          faltantes++
          continue
        }
        lineas.push({ item, cantidad: l.cantidad })
        if (faltante(item, (usado?.get(item.id) ?? 0) + l.cantidad) > 0) sinStock.push(item)
      }
      const totalCentavos = lineas.reduce(
        (acc, l) => acc + l.item.precioCentavos * l.cantidad,
        0
      )
      return { lineas, faltantes, sinStock, totalCentavos }
    },
    [porId, usado]
  )

  const visibles = useMemo(() => {
    if (!combos) return []
    const texto = busqueda.trim().toLowerCase()
    if (!texto) return combos
    return combos.filter(
      (c) =>
        c.nombre.toLowerCase().includes(texto) ||
        c.descripcion.toLowerCase().includes(texto)
    )
  }, [combos, busqueda])

  function abrirNuevo() {
    setFormulario(FORMULARIO_VACIO)
    setBusquedaInventario('')
    setEditandoId(null)
    setEditorAbierto(true)
  }

  function abrirEdicion(combo) {
    setFormulario({
      nombre: combo.nombre,
      descripcion: combo.descripcion,
      color: combo.color,
      items: combo.items.map((l) => ({ itemId: l.itemId, cantidad: l.cantidad }))
    })
    setBusquedaInventario('')
    setEditandoId(combo.id)
    setEditorAbierto(true)
  }

  /** Sumar un equipo que ya está en el combo aumenta la cantidad, no lo duplica:
   *  la base tiene clave primaria (combo_id, item_id) y rechazaría el repetido. */
  function sumarItem(item) {
    setFormulario((f) => {
      const existente = f.items.find((l) => l.itemId === item.id)
      return {
        ...f,
        items: existente
          ? f.items.map((l) =>
              l.itemId === item.id ? { ...l, cantidad: l.cantidad + 1 } : l
            )
          : [...f.items, { itemId: item.id, cantidad: 1 }]
      }
    })
  }

  function cambiarCantidad(itemId, valor) {
    const cantidad = Math.max(1, Math.floor(Number(valor) || 1))
    setFormulario((f) => ({
      ...f,
      items: f.items.map((l) => (l.itemId === itemId ? { ...l, cantidad } : l))
    }))
  }

  function quitarItem(itemId) {
    setFormulario((f) => ({ ...f, items: f.items.filter((l) => l.itemId !== itemId) }))
  }

  async function guardar() {
    if (!formulario.nombre.trim()) {
      mostrar('Falta el nombre del combo.', 'error')
      return
    }
    if (formulario.items.length === 0) {
      mostrar('El combo no tiene equipos. Agregá al menos uno desde el inventario.', 'error')
      return
    }
    const datos = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim(),
      color: formulario.color,
      items: formulario.items
    }
    setGuardando(true)
    try {
      if (editandoId) {
        await window.api.combos.actualizar(editandoId, datos)
        mostrar(`Se guardó el combo "${datos.nombre}".`)
      } else {
        await window.api.combos.crear(datos)
        mostrar(`Se creó el combo "${datos.nombre}".`)
      }
      setEditorAbierto(false)
      recargar()
    } catch (e) {
      mostrar(`No se pudo guardar el combo: ${e.message}`, 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function duplicar(combo) {
    try {
      await window.api.combos.duplicar(combo.id)
      mostrar(`Se duplicó "${combo.nombre}".`)
      recargar()
    } catch (e) {
      mostrar(`No se pudo duplicar: ${e.message}`, 'error')
    }
  }

  async function borrar(combo) {
    if (
      !confirm(
        `¿Borrar el combo "${combo.nombre}"?\n\nLos equipos siguen en el catálogo y los presupuestos ya armados no cambian.`
      )
    )
      return
    try {
      await window.api.combos.borrar(combo.id)
      mostrar(`Se borró el combo "${combo.nombre}".`)
      recargar()
    } catch (e) {
      mostrar(`No se pudo borrar: ${e.message}`, 'error')
    }
  }

  function cargar(combo) {
    const { lineas, faltantes } = resolver(combo)
    if (lineas.length === 0) {
      mostrar(
        `"${combo.nombre}" no tiene ningún equipo que siga en el catálogo. Editalo para rearmarlo.`,
        'error'
      )
      return
    }
    onCargarCombo?.(combo, lineas)
    if (faltantes > 0) {
      mostrar(
        `${faltantes} equipo${faltantes > 1 ? 's' : ''} de "${combo.nombre}" ya no ${faltantes > 1 ? 'están' : 'está'} en el catálogo y no se cargó.`,
        'error'
      )
    }
    setDestello({ id: combo.id, clave: crypto.randomUUID() })
  }

  return (
    <Panel
      titulo="Combos"
      accion={
        <Boton variante="primario" onClick={abrirNuevo}>
          <IconoMas /> Nuevo
        </Boton>
      }
    >
      <Campo
        placeholder="Buscar combo..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      {cargando && <Vacio>Cargando combos...</Vacio>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <AnimatePresence mode="popLayout">
          {visibles.map((combo) => {
            const { lineas, faltantes, sinStock, totalCentavos } = resolver(combo)
            return (
              <motion.div
                key={combo.id}
                layout
                variants={filaLista}
                initial="inicial"
                animate="visible"
                exit="salida"
                style={{
                  position: 'relative',
                  padding: '10px 12px',
                  borderRadius: 'var(--radio-chico)',
                  background: 'var(--panel-alto)',
                  borderLeft: `3px solid ${combo.color}`
                }}
              >
                {/* Destello al cargar: confirma cuál combo se fue al presupuesto
                    sin robarle el lugar al aviso de abajo a la derecha. */}
                {destello?.id === combo.id && (
                  <motion.span
                    key={destello.clave}
                    animate={resaltado(combo.color)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 'var(--radio-chico)',
                      pointerEvents: 'none'
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <div style={{ flex: 1, fontSize: 14 }}>{combo.nombre}</div>
                  <span
                    className="datos"
                    style={{ fontSize: 13, color: combo.color, whiteSpace: 'nowrap' }}
                  >
                    {plata(totalCentavos)}
                  </span>
                </div>

                {combo.descripcion && (
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--texto-apagado)',
                      marginTop: 3,
                      lineHeight: 1.4
                    }}
                  >
                    {combo.descripcion}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    marginTop: 8
                  }}
                >
                  <span style={{ flex: 1, fontSize: 11, color: 'var(--texto-tenue)' }}>
                    {lineas.length} equipo{lineas.length !== 1 ? 's' : ''}
                    {faltantes > 0 && (
                      <span style={{ color: 'var(--aviso)' }}>
                        {' '}
                        · {faltantes} fuera del catálogo
                      </span>
                    )}
                    {/* Se avisa antes de cargarlo, no después: cargar y
                        arrepentirse cuesta borrar las líneas a mano. */}
                    {sinStock.length > 0 && (
                      <span
                        style={{ color: 'var(--error)' }}
                        title={`No alcanza el stock de: ${sinStock.map((i) => i.nombre).join(', ')}`}
                      >
                        {' '}
                        · sin stock para {sinStock.length}
                      </span>
                    )}
                  </span>
                  <Boton variante="fantasma" onClick={() => abrirEdicion(combo)} title="Editar combo">
                    <IconoEditar />
                  </Boton>
                  <Boton variante="fantasma" onClick={() => duplicar(combo)} title="Duplicar combo">
                    <IconoCopiar />
                  </Boton>
                  <Boton variante="fantasma" onClick={() => borrar(combo)} title="Borrar combo">
                    <IconoBorrar />
                  </Boton>
                  <Boton
                    variante="primario"
                    onClick={() => cargar(combo)}
                    title="Cargar al presupuesto"
                    style={{ padding: '6px 10px' }}
                  >
                    <IconoMas /> Cargar
                  </Boton>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {!cargando && visibles.length === 0 && (
        <Vacio>
          {busqueda
            ? 'Ningún combo coincide con la búsqueda.'
            : 'Todavía no hay combos. Armá uno con los equipos que siempre salen juntos.'}
        </Vacio>
      )}

      <EditorCombo
        abierto={editorAbierto}
        onCerrar={() => setEditorAbierto(false)}
        editando={Boolean(editandoId)}
        formulario={formulario}
        setFormulario={setFormulario}
        inventario={inventario ?? []}
        porId={porId}
        busqueda={busquedaInventario}
        setBusqueda={setBusquedaInventario}
        onSumar={sumarItem}
        onCantidad={cambiarCantidad}
        onQuitar={quitarItem}
        onGuardar={guardar}
        guardando={guardando}
      />
    </Panel>
  )
}

/**
 * Editor de dos columnas: el catálogo entero a la izquierda, el combo a la
 * derecha. Se edita todo en memoria y recién al guardar viaja a la base, así
 * que cancelar de verdad no deja nada escrito.
 */
function EditorCombo({
  abierto,
  onCerrar,
  editando,
  formulario,
  setFormulario,
  inventario,
  porId,
  busqueda,
  setBusqueda,
  onSumar,
  onCantidad,
  onQuitar,
  onGuardar,
  guardando
}) {
  const disponibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return inventario
      .filter((i) => i.nombre.toLowerCase().includes(texto))
      .sort(
        (a, b) =>
          CATEGORIAS[a.categoria].label.localeCompare(CATEGORIAS[b.categoria].label) ||
          a.nombre.localeCompare(b.nombre)
      )
  }, [inventario, busqueda])

  const cantidadPorItem = useMemo(
    () => new Map(formulario.items.map((l) => [l.itemId, l.cantidad])),
    [formulario.items]
  )

  const total = formulario.items.reduce((acc, l) => {
    const item = porId.get(l.itemId)
    return acc + (item ? item.precioCentavos * l.cantidad : 0)
  }, 0)

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} ancho={900}>
      <h2 style={{ fontSize: 20, marginBottom: 18 }}>
        {editando ? 'Editar combo' : 'Nuevo combo'}
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Campo
          etiqueta="Nombre"
          placeholder="Setup DJ básico"
          value={formulario.nombre}
          onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
          autoFocus
        />
        <Campo
          etiqueta="Descripción"
          placeholder="Sonido + micrófono para eventos chicos."
          value={formulario.descripcion}
          onChange={(e) => setFormulario({ ...formulario, descripcion: e.target.value })}
        />
        <div>
          <span
            style={{
              display: 'block',
              fontSize: 10,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
              color: 'var(--texto-apagado)',
              marginBottom: 6
            }}
          >
            Color
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {PALETA.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setFormulario({ ...formulario, color })}
                title={color}
                aria-label={`Color ${color}`}
                aria-pressed={formulario.color === color}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  background: color,
                  border:
                    formulario.color === color
                      ? '2px solid var(--texto)'
                      : '2px solid transparent',
                  cursor: 'pointer',
                  transition: 'transform var(--transicion)'
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 'var(--gap)',
          marginTop: 18
        }}
      >
        {/* IZQUIERDA — inventario */}
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Encabezado>Inventario</Encabezado>
          <Campo
            placeholder="Buscar equipo..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ marginBottom: 8 }}
          />
          <div style={{ ...COLUMNA, gap: 4 }}>
            {disponibles.map((item) => {
              const meta = CATEGORIAS[item.categoria]
              const Icono = ICONO_CATEGORIA[item.categoria]
              const enCombo = cantidadPorItem.get(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSumar(item)}
                  title={enCombo ? 'Sumar una unidad más' : 'Agregar al combo'}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '7px 9px',
                    borderRadius: 'var(--radio-chico)',
                    background: enCombo ? 'var(--panel-alto)' : 'transparent',
                    border: '1px solid var(--borde)',
                    color: 'var(--texto)',
                    fontFamily: 'var(--fuente-texto)',
                    fontSize: 13,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background var(--transicion)'
                  }}
                >
                  <Icono c={meta.color} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        display: 'block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.nombre}
                    </span>
                    {/* Acá el disponible es el del depósito, sin descontar el
                        presupuesto en curso: un combo es una plantilla que se
                        va a usar muchas veces, no una reserva. */}
                    <span style={{ fontSize: 11, color: colorStock(restante(item)) }}>
                      {textoDisponible(item)}
                    </span>
                  </span>
                  {enCombo && (
                    <span
                      className="datos"
                      style={{ fontSize: 11, color: 'var(--marca)' }}
                    >
                      ×{enCombo}
                    </span>
                  )}
                  <span
                    className="datos"
                    style={{ fontSize: 12, color: 'var(--texto-apagado)', whiteSpace: 'nowrap' }}
                  >
                    {plata(item.precioCentavos)}
                  </span>
                </button>
              )
            })}
            {disponibles.length === 0 && (
              <Vacio>
                {busqueda
                  ? 'Ningún equipo coincide.'
                  : 'El catálogo está vacío. Agregá equipos primero.'}
              </Vacio>
            )}
          </div>
        </div>

        {/* DERECHA — el combo */}
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Encabezado>
            En el combo{' '}
            <span style={{ color: 'var(--texto-apagado)' }}>({formulario.items.length})</span>
          </Encabezado>
          <div style={{ ...COLUMNA, gap: 6 }}>
            <AnimatePresence mode="popLayout">
              {formulario.items.map((linea) => {
                const item = porId.get(linea.itemId)
                const meta = item ? CATEGORIAS[item.categoria] : null
                return (
                  <motion.div
                    key={linea.itemId}
                    layout
                    variants={filaLista}
                    initial="inicial"
                    animate="visible"
                    exit="salida"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 9px',
                      borderRadius: 'var(--radio-chico)',
                      background: 'var(--panel-alto)'
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: item ? 'var(--texto)' : 'var(--aviso)'
                        }}
                      >
                        {/* Un ítem que no resuelve es uno borrado del catálogo:
                            se muestra igual para poder sacarlo a mano. */}
                        {item ? item.nombre : 'Equipo que ya no está en el catálogo'}
                      </div>
                      {item && (
                        <div style={{ fontSize: 11, color: 'var(--texto-apagado)' }}>
                          {meta.label} · {plata(item.precioCentavos)} {item.unidad}
                          {faltante(item, linea.cantidad) > 0 && (
                            <span style={{ color: 'var(--error)' }}>
                              {' '}
                              · pide {linea.cantidad} y hay {item.stock}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <Campo
                      type="number"
                      min="1"
                      value={linea.cantidad}
                      onChange={(e) => onCantidad(linea.itemId, e.target.value)}
                      style={{ width: 56, padding: '4px 6px', textAlign: 'center' }}
                    />
                    <span
                      className="datos"
                      style={{
                        fontSize: 12,
                        width: 78,
                        textAlign: 'right',
                        color: 'var(--texto-suave)'
                      }}
                    >
                      {item ? plata(item.precioCentavos * linea.cantidad) : '—'}
                    </span>
                    <Boton
                      variante="fantasma"
                      onClick={() => onQuitar(linea.itemId)}
                      title="Sacar del combo"
                    >
                      <IconoBorrar />
                    </Boton>
                  </motion.div>
                )
              })}
            </AnimatePresence>
            {formulario.items.length === 0 && (
              <Vacio>Elegí equipos del inventario para armar el combo.</Vacio>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              marginTop: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--borde)'
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--texto-tenue)' }}>
              Total del combo (por día)
            </span>
            <span className="datos" style={{ fontSize: 17, color: formulario.color }}>
              {plata(total)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
        <Boton variante="primario" onClick={onGuardar} disabled={guardando}>
          {guardando ? 'Guardando...' : 'Guardar combo'}
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
      </div>
    </Modal>
  )
}

/** Las dos columnas del editor scrollean solas: el modal no crece hacia abajo. */
const COLUMNA = {
  display: 'flex',
  flexDirection: 'column',
  height: '40vh',
  minHeight: 220,
  overflowY: 'auto',
  paddingRight: 4
}

function Encabezado({ children }) {
  return (
    <h3
      style={{
        fontSize: 12,
        letterSpacing: 1.4,
        textTransform: 'uppercase',
        color: 'var(--texto-tenue)',
        marginBottom: 8
      }}
    >
      {children}
    </h3>
  )
}

function Vacio({ children }) {
  return (
    <p
      style={{
        color: 'var(--placeholder)',
        fontSize: 13,
        textAlign: 'center',
        padding: '28px 0'
      }}
    >
      {children}
    </p>
  )
}
