/**
 * GUARDADOS — plantillas de presupuestos, para no armar dos veces lo mismo.
 *
 * A propósito NO muestra el estado (borrador / enviado / aprobado). La columna
 * existe en la base, pero acá lo que se guarda es una plantilla para reusar, no
 * un documento con ciclo de vida: una etiqueta que siempre dice "Borrador" no
 * informa nada y ensucia la fila.
 *
 * La lista viene de `presupuestos.listar()`, que ya trae los totales calculados
 * y la cantidad de líneas: no hace falta pedir el detalle de cada uno para
 * pintar la pantalla.
 */

import { useState, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { plata, fecha } from '@/lib/formato.js'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo } from '@/components/Campo.jsx'
import { IconoMas, IconoBorrar } from '@/components/Iconos.jsx'
import { filaLista } from '@/animations/variants.js'

export function GuardadosPanel({ presupuestos, cargando, onAbrir, onNuevo, onBorrar, actualId }) {
  const [busqueda, setBusqueda] = useState('')

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    if (!presupuestos) return []
    if (!texto) return presupuestos
    return presupuestos.filter((p) =>
      [p.numero, p.clienteNombre, p.eventoNombre]
        .filter(Boolean)
        .some((campo) => campo.toLowerCase().includes(texto))
    )
  }, [presupuestos, busqueda])

  return (
    <Panel
      titulo="Guardados"
      style={{ maxWidth: 900, margin: '0 auto' }}
      accion={
        <Boton variante="primario" onClick={onNuevo}>
          <IconoMas /> Nuevo presupuesto
        </Boton>
      }
    >
      <Campo
        placeholder="Buscar por número, cliente o evento…"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        style={{ marginBottom: 14 }}
      />

      {cargando && <Vacio>Cargando presupuestos…</Vacio>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <AnimatePresence mode="popLayout">
          {visibles.map((p) => {
            const abierto = p.id === actualId
            return (
              <motion.div
                key={p.id}
                layout
                variants={filaLista}
                initial="inicial"
                animate="visible"
                exit="salida"
                style={{
                  ...FILA,
                  // El que está abierto se marca con el color de la marca: al
                  // volver de armar, es la pregunta que uno se hace primero.
                  border: `1px solid ${abierto ? 'var(--marca)' : 'transparent'}`
                }}
              >
                {/*
                  La fila es un <div> y el área que abre, un <button> adentro.
                  Un botón dentro de otro botón es HTML inválido, y hacer toda
                  la fila clickeable con el de borrar encima obligaría a frenar
                  la propagación en cada clic.
                */}
                <button
                  onClick={() => onAbrir(p.id)}
                  title="Abrir en Armar presupuesto"
                  style={ABRIR}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14 }}>{titulo(p)}</span>
                      {abierto && <Etiqueta color="var(--marca)">Abierto</Etiqueta>}
                    </div>
                    <div style={LINEA_SECUNDARIA}>{resumen(p)}</div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 12 }}>
                    <div className="datos" style={{ fontSize: 13, color: 'var(--texto-suave)' }}>
                      {plata(p.totales.total, p.moneda)}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--texto-apagado)' }}>
                      {p.cantidadLineas} ítem{p.cantidadLineas !== 1 ? 's' : ''}
                    </div>
                  </div>
                </button>

                <Boton variante="fantasma" onClick={() => onBorrar(p)} title="Borrar plantilla">
                  <IconoBorrar />
                </Boton>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {!cargando && visibles.length === 0 && (
        <Vacio>
          {busqueda
            ? 'Ningún presupuesto coincide con la búsqueda.'
            : 'Todavía no guardaste ningún presupuesto. Armá uno y tocá Guardar.'}
        </Vacio>
      )}
    </Panel>
  )
}

/**
 * El renglón grande: lo que uno busca al escanear la lista.
 *
 * Va el nombre del evento y no el número, que es lo que se pidió: "P-2026-0004"
 * no dice nada cuando lo que estás buscando es la plantilla del casamiento.
 */
function titulo(p) {
  return p.eventoNombre || p.clienteNombre || 'Sin nombre'
}

/** El renglón chico: el número y el resto, salteando lo que no esté cargado. */
function resumen(p) {
  const partes = [
    p.numero,
    p.eventoFecha && fecha(p.eventoFecha),
    // Si el título ya es el cliente, no se repite abajo.
    p.eventoNombre && p.clienteNombre
  ].filter(Boolean)
  return partes.join(' · ')
}

function Etiqueta({ color, children }) {
  return (
    <span
      style={{
        fontSize: 10,
        padding: '1px 6px',
        borderRadius: 4,
        border: `1px solid ${color}`,
        color
      }}
    >
      {children}
    </span>
  )
}

const FILA = {
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  padding: '8px 10px',
  borderRadius: 'var(--radio-chico)',
  background: 'var(--panel-alto)'
}

/** El área clickeable de la fila: todo menos el botón de borrar. */
const ABRIR = {
  display: 'flex',
  alignItems: 'center',
  flex: 1,
  minWidth: 0,
  gap: 12,
  padding: 0,
  background: 'transparent',
  border: 'none',
  color: 'var(--texto)',
  fontFamily: 'var(--fuente-texto)',
  textAlign: 'left',
  cursor: 'pointer'
}

const LINEA_SECUNDARIA = {
  fontSize: 11,
  color: 'var(--texto-apagado)',
  marginTop: 3,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap'
}

function Vacio({ children }) {
  return (
    <p style={{ color: 'var(--placeholder)', fontSize: 13, textAlign: 'center', padding: '28px 0' }}>
      {children}
    </p>
  )
}
