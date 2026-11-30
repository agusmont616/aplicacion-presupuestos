/**
 * CATÁLOGO DE EQUIPOS — sección de referencia.
 *
 * Esta sección está completa a propósito: sirve de molde para las otras.
 * El patrón que se repite en toda la app es siempre el mismo:
 *
 *   1. useApi(...) trae los datos del proceso principal.
 *   2. El usuario hace algo → se llama a window.api.<lo que sea>
 *   3. recargar() vuelve a pedir los datos y la pantalla se actualiza sola.
 *
 * Los tres pasos siguen igual, con un detalle: el useApi del catálogo no está
 * acá sino en App.jsx, y la lista y el recargar bajan como props. Es porque la
 * disponibilidad la comparten tres paneles y con dos copias de la lista cada
 * uno mostraría un número distinto de bafles libres. Ver ClientesPanel para el
 * caso normal, donde el panel se carga sus propios datos.
 *
 * Fijate que en ningún lado aparece SQL ni `require`: la interfaz solo
 * conoce `window.api`, que es la lista de funciones permitidas del preload.
 */

import { useState, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CATEGORIAS, UNIDADES } from '@shared/constantes.js'
import { aCentavos } from '@shared/calculos.js'
import { restante, textoDisponible } from '@shared/stock.js'
import { plata, colorStock } from '@/lib/formato.js'
import { useAvisos } from '@/components/Aviso.jsx'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo, Selector, Etiquetado } from '@/components/Campo.jsx'
import { Modal } from '@/components/Modal.jsx'
import { ICONO_CATEGORIA, IconoMas, IconoBorrar, IconoEditar } from '@/components/Iconos.jsx'
import { filaLista } from '@/animations/variants.js'

// La categoría arranca vacía a propósito: es un dato que el usuario tiene que
// elegir, no algo que convenga adivinarle. `guardar()` no deja pasar el vacío.
const FORMULARIO_VACIO = {
  nombre: '',
  categoria: '',
  precio: '',
  unidad: 'por día',
  disponible: ''
}

export function CatalogoPanel({
  inventario: items,
  cargando,
  recargar,
  usado,
  onAgregarAlPresupuesto
}) {
  const { mostrar } = useAvisos()

  const [busqueda, setBusqueda] = useState('')
  const [rubro, setRubro] = useState('todos')
  const [orden, setOrden] = useState('tipo')
  const [editorAbierto, setEditorAbierto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)

  const visibles = useMemo(() => {
    if (!items) return []
    return items
      .filter(
        (i) =>
          (rubro === 'todos' || i.categoria === rubro) &&
          i.nombre.toLowerCase().includes(busqueda.toLowerCase())
      )
      .sort((a, b) => {
        switch (orden) {
          case 'az': return a.nombre.localeCompare(b.nombre)
          case 'za': return b.nombre.localeCompare(a.nombre)
          case 'precio-asc': return a.precioCentavos - b.precioCentavos
          case 'precio-desc': return b.precioCentavos - a.precioCentavos
          default:
            return (
              CATEGORIAS[a.categoria].label.localeCompare(CATEGORIAS[b.categoria].label) ||
              a.nombre.localeCompare(b.nombre)
            )
        }
      })
  }, [items, busqueda, rubro, orden])

  function abrirNuevo() {
    setFormulario(FORMULARIO_VACIO)
    setEditandoId(null)
    setEditorAbierto(true)
  }

  function abrirEdicion(item) {
    setFormulario({
      nombre: item.nombre,
      categoria: item.categoria,
      precio: String(item.precioCentavos / 100),
      unidad: item.unidad,
      // Vacío y 0 son lo mismo para la base: "no lleva control". Se muestra
      // vacío para que el campo diga "sin definir" en vez de un cero raro.
      disponible: item.stock > 0 ? String(item.stock) : ''
    })
    setEditandoId(item.id)
    setEditorAbierto(true)
  }

  async function guardar() {
    if (!formulario.nombre.trim()) {
      mostrar('Falta el nombre del equipo.', 'error')
      return
    }
    if (!formulario.categoria) {
      mostrar('Elegí un rubro para el equipo.', 'error')
      return
    }
    const datos = {
      nombre: formulario.nombre.trim(),
      categoria: formulario.categoria,
      precioCentavos: aCentavos(formulario.precio),
      unidad: formulario.unidad,
      stock: Math.max(0, Math.floor(Number(formulario.disponible) || 0))
    }
    try {
      if (editandoId) {
        await window.api.catalogo.actualizar(editandoId, datos)
        mostrar(`Se guardó "${datos.nombre}".`)
      } else {
        await window.api.catalogo.crear(datos)
        mostrar(`Se agregó "${datos.nombre}" al catálogo.`)
      }
      setEditorAbierto(false)
      recargar()
    } catch (e) {
      mostrar(`No se pudo guardar: ${e.message}`, 'error')
    }
  }

  async function borrar(item) {
    if (!confirm(`¿Sacar "${item.nombre}" del catálogo?\n\nLos presupuestos que ya lo usaban no cambian.`))
      return
    try {
      await window.api.catalogo.borrar(item.id)
      mostrar(`Se sacó "${item.nombre}" del catálogo.`)
      recargar()
    } catch (e) {
      mostrar(`No se pudo borrar: ${e.message}`, 'error')
    }
  }

  return (
    <Panel
      titulo="Catálogo de equipos"
      accion={
        <Boton variante="primario" onClick={abrirNuevo}>
          <IconoMas /> Agregar equipo
        </Boton>
      }
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Campo
          placeholder="Buscar equipo..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <Selector
          value={orden}
          onChange={(e) => setOrden(e.target.value)}
          style={{ width: 190 }}
          opciones={[
            { valor: 'tipo', label: 'Ordenar: por rubro' },
            { valor: 'az', label: 'Alfabético A-Z' },
            { valor: 'za', label: 'Alfabético Z-A' },
            { valor: 'precio-asc', label: 'Precio: menor a mayor' },
            { valor: 'precio-desc', label: 'Precio: mayor a menor' }
          ]}
        />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <Pestania activa={rubro === 'todos'} onClick={() => setRubro('todos')} color="var(--texto)">
          Todos
        </Pestania>
        {Object.entries(CATEGORIAS).map(([clave, meta]) => {
          const Icono = ICONO_CATEGORIA[clave]
          return (
            <Pestania
              key={clave}
              activa={rubro === clave}
              onClick={() => setRubro(clave)}
              color={meta.color}
            >
              <Icono c={rubro === clave ? meta.color : 'var(--texto-tenue)'} /> {meta.label}
            </Pestania>
          )
        })}
      </div>

      {cargando && <Vacio>Cargando catálogo...</Vacio>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <AnimatePresence mode="popLayout">
          {visibles.map((item) => {
            const meta = CATEGORIAS[item.categoria]
            const Icono = ICONO_CATEGORIA[item.categoria]
            const enUso = usado?.get(item.id) ?? 0
            const libres = restante(item, enUso)
            return (
              <motion.div
                key={item.id}
                layout
                variants={filaLista}
                initial="inicial"
                animate="visible"
                exit="salida"
                className="fila"
                style={FILA}
              >
                <div style={{ width: 3, height: 28, background: meta.color, borderRadius: 2, marginRight: 12 }} />
                <Icono c={meta.color} />
                <div style={{ flex: 1, marginLeft: 10 }}>
                  <div style={{ fontSize: 14 }}>{item.nombre}</div>
                  <div style={{ fontSize: 11, color: 'var(--texto-apagado)' }}>
                    {meta.label} · {item.unidad} ·{' '}
                    <span style={{ color: colorStock(libres) }}>
                      {textoDisponible(item, enUso)}
                    </span>
                  </div>
                </div>
                <span className="datos" style={{ fontSize: 13, color: 'var(--texto-suave)', marginRight: 12 }}>
                  {plata(item.precioCentavos)}
                </span>
                <Boton variante="fantasma" onClick={() => abrirEdicion(item)} title="Editar">
                  <IconoEditar />
                </Boton>
                <Boton variante="fantasma" onClick={() => borrar(item)} title="Sacar del catálogo">
                  <IconoBorrar />
                </Boton>
                <Boton
                  variante="primario"
                  onClick={() => onAgregarAlPresupuesto?.(item)}
                  title={
                    libres !== null && libres <= 0
                      ? 'Agregar igual: no quedan unidades libres'
                      : 'Agregar al presupuesto'
                  }
                >
                  <IconoMas />
                </Boton>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {!cargando && visibles.length === 0 && (
        <Vacio>
          {busqueda || rubro !== 'todos'
            ? 'Ningún equipo coincide con la búsqueda.'
            : 'El catálogo está vacío. Agregá el primer equipo para empezar.'}
        </Vacio>
      )}

      <Modal abierto={editorAbierto} onCerrar={() => setEditorAbierto(false)} ancho={460}>
        <h2 style={{ fontSize: 20, marginBottom: 18 }}>
          {editandoId ? 'Editar equipo' : 'Agregar equipo'}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Campo
            etiqueta="Nombre"
            placeholder='Bafle activo JBL 15"'
            value={formulario.nombre}
            onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
            autoFocus
          />
          <RubroElegible
            valor={formulario.categoria}
            onElegir={(clave) => setFormulario({ ...formulario, categoria: clave })}
          />
          <div style={{ display: 'flex', gap: 12 }}>
            <Campo
              etiqueta="Precio"
              placeholder="45"
              inputMode="decimal"
              value={formulario.precio}
              onChange={(e) => setFormulario({ ...formulario, precio: e.target.value })}
            />
            <Selector
              etiqueta="Unidad"
              value={formulario.unidad}
              onChange={(e) => setFormulario({ ...formulario, unidad: e.target.value })}
              opciones={UNIDADES.map((u) => ({ valor: u, label: u }))}
            />
          </div>
          <div>
            <Campo
              etiqueta="Stock"
              type="number"
              min="0"
              step="1"
              placeholder="sin definir"
              value={formulario.disponible}
              onChange={(e) => setFormulario({ ...formulario, disponible: e.target.value })}
            />
            <p style={{ fontSize: 11, color: 'var(--texto-apagado)', marginTop: 5 }}>
              Cuántas unidades tenés. Dejalo vacío si de este equipo no querés
              llevar la cuenta.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
          <Boton variante="primario" onClick={guardar}>Guardar</Boton>
          <Boton onClick={() => setEditorAbierto(false)}>Cancelar</Boton>
        </div>
      </Modal>
    </Panel>
  )
}

const FILA = {
  display: 'flex',
  alignItems: 'center',
  padding: '8px 10px',
  borderRadius: 'var(--radio-chico)',
  background: 'var(--panel-alto)'
}

function Pestania({ activa, color, onClick, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        borderRadius: 'var(--radio-chico)',
        border: `1px solid ${activa ? color : 'var(--borde)'}`,
        background: 'transparent',
        color: activa ? color : 'var(--texto-tenue)',
        fontSize: 13,
        fontFamily: 'var(--fuente-texto)',
        cursor: 'pointer',
        transition: 'all var(--transicion)'
      }}
    >
      {children}
    </button>
  )
}

/**
 * Elige el rubro del equipo. Un botón por categoría, con su color y su ícono:
 * son cuatro y se reconocen de un vistazo, así que el nombre sobra (queda en el
 * `title` para quien dude).
 *
 * Es de selección única y se puede quedar sin nada elegido: `valor` es una sola
 * clave, y volver a clickear la elegida la borra. Como el estado es un string y
 * no una lista, no hay forma de que queden dos rubros prendidos a la vez.
 */
function RubroElegible({ valor, onElegir }) {
  return (
    <Etiquetado etiqueta="Rubro" suelta>
      <div style={{ display: 'flex', gap: 8 }}>
        {Object.entries(CATEGORIAS).map(([clave, meta]) => {
          const Icono = ICONO_CATEGORIA[clave]
          const elegido = valor === clave
          return (
            <button
              key={clave}
              type="button"
              onClick={() => onElegir(elegido ? '' : clave)}
              title={meta.label}
              aria-label={meta.label}
              aria-pressed={elegido}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 42,
                borderRadius: 'var(--radio-chico)',
                border: `1px solid ${elegido ? meta.color : 'var(--borde)'}`,
                // El relleno tintado es lo que hace evidente cuál está elegido
                // incluso mirando de reojo; el resto quedan planos.
                background: elegido ? `${meta.color}26` : 'var(--panel-alto)',
                cursor: 'pointer',
                transition: 'all var(--transicion)'
              }}
            >
              <Icono c={elegido ? meta.color : 'var(--texto-tenue)'} />
            </button>
          )
        })}
      </div>
    </Etiquetado>
  )
}

function Vacio({ children }) {
  return (
    <p style={{ color: 'var(--placeholder)', fontSize: 13, textAlign: 'center', padding: '28px 0' }}>
      {children}
    </p>
  )
}
