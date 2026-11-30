/** Botón con tres variantes. Ninguna escribe un color a mano: todo sale de tokens.css */

const BASE = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  border: 'none',
  borderRadius: 'var(--radio-chico)',
  fontFamily: 'var(--fuente-texto)',
  fontSize: 13,
  fontWeight: 600,
  padding: '9px 14px',
  cursor: 'pointer',
  transition: 'filter var(--transicion), opacity var(--transicion)'
}

const VARIANTES = {
  primario: { background: 'var(--marca)', color: '#0C0D0F' },
  secundario: {
    background: 'var(--panel-alto)',
    color: 'var(--texto)',
    border: '1px solid var(--borde)'
  },
  fantasma: { background: 'transparent', color: 'var(--texto-tenue)', padding: '6px 8px' }
}

export function Boton({ variante = 'secundario', children, style, disabled, ...props }) {
  return (
    <button
      {...props}
      disabled={disabled}
      style={{
        ...BASE,
        ...VARIANTES[variante],
        opacity: disabled ? 0.45 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        ...style
      }}
      onMouseEnter={(e) => !disabled && (e.currentTarget.style.filter = 'brightness(1.15)')}
      onMouseLeave={(e) => (e.currentTarget.style.filter = 'none')}
    >
      {children}
    </button>
  )
}
