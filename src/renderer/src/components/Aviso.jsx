/**
 * Avisos flotantes (toasts).
 *
 * Se usan con el hook `useAvisos`. La regla de redacción: el mensaje dice
 * qué pasó, no se disculpa, y si algo falló dice cómo arreglarlo.
 *   Bien: "No se pudo guardar: falta el nombre del equipo."
 *   Mal:  "Ups, algo salió mal."
 */

import { createContext, useContext, useState, useCallback } from 'react'
import { AnimatePresence, motion } from 'motion/react'

const Contexto = createContext(null)

export function ProveedorAvisos({ children }) {
  const [avisos, setAvisos] = useState([])

  const mostrar = useCallback((mensaje, tipo = 'ok') => {
    const id = crypto.randomUUID()
    setAvisos((a) => [...a, { id, mensaje, tipo }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4000)
  }, [])

  return (
    <Contexto.Provider value={{ mostrar }}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          zIndex: 200,
          // Los avisos son para leer, no para tocar: sin esto tapan lo que
          // tengan debajo (justo la esquina de "Guardar cambios" y "Exportar").
          pointerEvents: 'none'
        }}
      >
        <AnimatePresence>
          {avisos.map((a) => (
            <motion.div
              key={a.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.18 }}
              style={{
                background: 'var(--panel-alto)',
                border: `1px solid ${a.tipo === 'error' ? 'var(--error)' : 'var(--ok)'}`,
                borderRadius: 'var(--radio-chico)',
                padding: '11px 16px',
                fontSize: 13,
                maxWidth: 380,
                boxShadow: '0 8px 30px rgba(0,0,0,.5)'
              }}
            >
              {a.mensaje}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Contexto.Provider>
  )
}

export function useAvisos() {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('useAvisos tiene que usarse dentro de <ProveedorAvisos>')
  return ctx
}
