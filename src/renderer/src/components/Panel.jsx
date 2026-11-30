/** Contenedor con el marco visual de la app. Se usa en todas las secciones. */

export function Panel({ titulo, accion, children, style }) {
  return (
    <section
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--borde)',
        borderRadius: 'var(--radio)',
        padding: 20,
        ...style
      }}
    >
      {(titulo || accion) && (
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14
          }}
        >
          {titulo && <h2 style={{ fontSize: 20 }}>{titulo}</h2>}
          {accion}
        </header>
      )}
      {children}
    </section>
  )
}
