/**
 * Interruptor de sí/no.
 *
 * Trabaja con booleanos. La conversión a los '1' / '0' que guarda la tabla
 * `config` se hace en el panel que lo usa, no acá: este componente no sabe
 * nada de la base.
 */

import { motion } from 'motion/react'

export function Interruptor({ etiqueta, ayuda, activo, onCambiar, disabled = false }) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 11,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1
      }}
    >
      <input
        type="checkbox"
        checked={activo}
        disabled={disabled}
        onChange={(e) => onCambiar(e.target.checked)}
        // Se esconde pero sigue existiendo: así el interruptor se puede tabular
        // y activar con la barra espaciadora, como cualquier casilla.
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0 }}
      />

      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: 34,
          height: 20,
          marginTop: 1,
          borderRadius: 999,
          background: activo ? 'var(--marca)' : 'var(--panel-alto)',
          border: `1px solid ${activo ? 'var(--marca)' : 'var(--borde)'}`,
          transition: 'background var(--transicion), border-color var(--transicion)',
          display: 'flex',
          alignItems: 'center',
          padding: 2
        }}
      >
        <motion.span
          animate={{ x: activo ? 14 : 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: activo ? '#0C0D0F' : 'var(--texto-apagado)',
            display: 'block'
          }}
        />
      </span>

      <span>
        <span style={{ fontSize: 13, color: 'var(--texto)', display: 'block' }}>{etiqueta}</span>
        {ayuda && (
          <span style={{ fontSize: 11.5, color: 'var(--texto-apagado)', display: 'block', marginTop: 2 }}>
            {ayuda}
          </span>
        )}
      </span>
    </label>
  )
}
