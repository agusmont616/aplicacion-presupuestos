/** Input y select con el estilo de la app. */

const ESTILO = {
  background: 'var(--panel-alto)',
  border: '1px solid var(--borde)',
  borderRadius: 'var(--radio-chico)',
  color: 'var(--texto)',
  fontFamily: 'var(--fuente-texto)',
  fontSize: 13,
  padding: '9px 10px',
  outline: 'none',
  width: '100%'
}

/**
 * @param {boolean} [multilinea] renderiza un <textarea> en vez de un <input>.
 *   Lo usa el campo de condiciones comerciales en Ajustes, que es un párrafo
 *   entero y no una línea.
 */
export function Campo({ etiqueta, style, multilinea = false, ...props }) {
  const estilo = multilinea
    ? { ...ESTILO, resize: 'vertical', minHeight: 76, lineHeight: 1.5, ...style }
    : { ...ESTILO, ...style }

  const campo = multilinea ? (
    <textarea {...props} style={estilo} />
  ) : (
    <input {...props} style={estilo} />
  )

  return etiqueta ? <Etiquetado etiqueta={etiqueta}>{campo}</Etiquetado> : campo
}

export function Selector({ etiqueta, opciones = [], style, ...props }) {
  const select = (
    <select {...props} style={{ ...ESTILO, ...style }}>
      {opciones.map((o) => (
        <option key={o.valor} value={o.valor}>
          {o.label}
        </option>
      ))}
    </select>
  )
  return etiqueta ? <Etiquetado etiqueta={etiqueta}>{select}</Etiquetado> : select
}

/**
 * La etiqueta chica en mayúsculas que va arriba de un campo. Se exporta para
 * los controles que no son un input pero tienen que verse como uno más del
 * formulario (por ejemplo el selector de rubro del catálogo).
 *
 * @param {boolean} [suelta] usa un <div> en vez de un <label>. Hace falta
 *   cuando adentro hay botones: en un <label>, clickear el texto activaría el
 *   primero de ellos.
 */
export function Etiquetado({ etiqueta, children, suelta = false }) {
  const Contenedor = suelta ? 'div' : 'label'
  return (
    <Contenedor style={{ display: 'block' }}>
      <span
        style={{
          display: 'block',
          fontSize: 10,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
          color: 'var(--texto-apagado)',
          marginBottom: 5
        }}
      >
        {etiqueta}
      </span>
      {children}
    </Contenedor>
  )
}
