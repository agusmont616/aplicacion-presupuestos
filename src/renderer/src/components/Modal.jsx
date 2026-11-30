/** Ventana modal con animación de entrada y cierre con Escape. */

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { modal, fondoModal } from '@/animations/variants.js'

export function Modal({ abierto, onCerrar, ancho = 560, children }) {
  /**
   * DEVOLVER EL CURSOR DE TECLADO AL CERRAR.
   *
   * Los campos de la modal se van del DOM cuando se cierra, y el foco se va
   * con ellos: queda en el <body>, o sea en ningún lado. Desde afuera parece
   * que la app se trabó — se escribe y no aparece nada — hasta que uno vuelve
   * a hacer clic en un campo.
   *
   * El foco se anota mientras la modal está CERRADA, no al abrirla. Leerlo
   * dentro de un efecto al abrir no sirve: React aplica el `autoFocus` del
   * primer campo al montar, o sea antes de que corra cualquier efecto, así
   * que para cuando miramos, el que tiene el cursor ya es un campo de la
   * modal — justo el que está por desaparecer.
   */
  const focoPrevio = useRef(null)

  useEffect(() => {
    if (abierto) return
    const anotar = () => {
      const activo = document.activeElement
      // Por el mismo motivo hay que descartar lo que pasa adentro de la modal:
      // el focusin del autoFocus llega en el commit, antes de que React
      // desenganche este listener, y si no se filtra se anota como "foco
      // previo" el campo que la modal está por llevarse.
      if (!activo || activo === document.body || activo.closest('[data-modal]')) return
      focoPrevio.current = activo
    }
    anotar()
    document.addEventListener('focusin', anotar)
    return () => document.removeEventListener('focusin', anotar)
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    return () => {
      const previo = focoPrevio.current
      // isConnected: si mientras tanto la lista de atrás se volvió a dibujar,
      // ese nodo ya no existe y enfocarlo no hace nada.
      if (previo?.isConnected) previo.focus({ preventScroll: true })
    }
  }, [abierto])

  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto, onCerrar])

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          data-modal /* marca del DOM: la usa el rastreo de foco de arriba */
          variants={fondoModal}
          initial="inicial"
          animate="visible"
          exit="salida"
          onClick={onCerrar}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(8,9,11,.72)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 100,
            padding: 24,
            // Mientras se desvanece (~200 ms) el fondo sigue montado y ocupa la
            // pantalla entera. Ya cerrada, no tiene por qué comerse un clic.
            pointerEvents: abierto ? 'auto' : 'none'
          }}
        >
          <motion.div
            variants={modal}
            initial="inicial"
            animate="visible"
            exit="salida"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--borde)',
              borderRadius: 'var(--radio)',
              padding: 24,
              width: '100%',
              maxWidth: ancho,
              maxHeight: '85vh',
              overflowY: 'auto'
            }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
