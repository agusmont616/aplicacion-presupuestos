/**
 * CLIENTES — lista, buscador y alta/edición.
 *
 * Sigue el patrón de CatalogoPanel, con una diferencia: acá el useApi vive en
 * App.jsx y la lista baja como prop. Es porque el presupuesto también necesita
 * la lista para su selector, y dos copias del mismo dato terminan mostrando
 * cosas distintas — un cliente recién creado que aparece en una pantalla y en
 * la otra no.
 *
 * El formulario está en ClienteEditor.jsx, compartido con el presupuesto.
 */

import { useState, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAvisos } from '@/components/Aviso.jsx'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo } from '@/components/Campo.jsx'
import { IconoMas, IconoBorrar, IconoEditar } from '@/components/Iconos.jsx'
import { filaLista } from '@/animations/variants.js'
import { ClienteEditor } from './ClienteEditor.jsx'

export function ClientesPanel({ clientes, cargando, recargar }) {
  const { mostrar } = useAvisos()

  const [busqueda, setBusqueda] = useState('')
  const [editorAbierto, setEditorAbierto] = useState(false)
  const [editando, setEditando] = useState(null)

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    if (!clientes) return []
    if (!texto) return clientes
    // Se busca por todo lo que identifica a un cliente, no solo por el nombre:
    // muchas veces uno se acuerda del contacto y no de la razón social.
    return clientes.filter((c) =>
      [c.nombre, c.contacto, c.email, c.telefono, c.documento]
        .filter(Boolean)
        .some((campo) => campo.toLowerCase().includes(texto))
    )
  }, [clientes, busqueda])

  function abrirNuevo() {
    setEditando(null)
    setEditorAbierto(true)
  }

  function abrirEdicion(cliente) {
    setEditando(cliente)
    setEditorAbierto(true)
  }

  async function borrar(cliente) {
    if (
      !confirm(
        `¿Borrar a "${cliente.nombre}"?\n\nLos presupuestos que ya lo tenían no cambian.`
      )
    )
      return
    try {
      await window.api.clientes.borrar(cliente.id)
      mostrar(`Se borró a "${cliente.nombre}".`)
      recargar()
    } catch (e) {
      mostrar(`No se pudo borrar: ${e.message}`, 'error')
    }
  }

  return (
    <Panel
      titulo="Clientes"
      style={{ maxWidth: 760, margin: '0 auto' }}
      accion={
        <Boton variante="primario" onClick={abrirNuevo}>
          <IconoMas /> Nuevo cliente
        </Boton>
      }
    >
      <Campo
        placeholder="Buscar por nombre, contacto, RUT…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        style={{ marginBottom: 14 }}
      />

      {cargando && <Vacio>Cargando clientes…</Vacio>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <AnimatePresence mode="popLayout">
          {visibles.map((cliente) => (
            <motion.div
              key={cliente.id}
              layout
              variants={filaLista}
              initial="inicial"
              animate="visible"
              exit="salida"
              className="fila"
              style={FILA}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14 }}>{cliente.nombre}</div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--texto-apagado)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {resumen(cliente)}
                </div>
              </div>
              <Boton variante="fantasma" onClick={() => abrirEdicion(cliente)} title="Editar">
                <IconoEditar />
              </Boton>
              <Boton variante="fantasma" onClick={() => borrar(cliente)} title="Borrar">
                <IconoBorrar />
              </Boton>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {!cargando && visibles.length === 0 && (
        <Vacio>
          {busqueda
            ? 'Ningún cliente coincide con la búsqueda.'
            : 'Todavía no hay clientes. Creá el primero para poder elegirlo en un presupuesto.'}
        </Vacio>
      )}

      <ClienteEditor
        abierto={editorAbierto}
        cliente={editando}
        onCerrar={() => setEditorAbierto(false)}
        onGuardado={recargar}
      />
    </Panel>
  )
}

/** La segunda línea de la fila. Se saltea lo que el cliente no tenga cargado. */
function resumen(cliente) {
  const partes = [
    cliente.documento && `RUT ${cliente.documento}`,
    cliente.contacto,
    cliente.telefono,
    cliente.email
  ].filter(Boolean)
  return partes.length ? partes.join(' · ') : 'Sin datos de contacto'
}

const FILA = {
  display: 'flex',
  alignItems: 'center',
  padding: '8px 10px',
  borderRadius: 'var(--radio-chico)',
  background: 'var(--panel-alto)'
}

function Vacio({ children }) {
  return (
    <p style={{ color: 'var(--placeholder)', fontSize: 13, textAlign: 'center', padding: '28px 0' }}>
      {children}
    </p>
  )
}
