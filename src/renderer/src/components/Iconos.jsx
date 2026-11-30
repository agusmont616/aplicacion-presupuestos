/**
 * Iconografía propia, dibujada a partir del objeto real que representa.
 * Viene de la demo original: no usamos un set genérico porque el ícono de
 * un bafle dibujado a mano dice más que un altavoz de librería.
 */

export const IconoAudio = ({ c = 'currentColor' }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
    <path d="M4 9v6h4l6 5V4L8 9H4z" fill={c} />
    <path d="M16.5 8.5a5 5 0 0 1 0 7" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M19 6.5a8.5 8.5 0 0 1 0 11" stroke={c} strokeWidth="1.6" strokeLinecap="round" opacity=".5" />
  </svg>
)

export const IconoLuces = ({ c = 'currentColor' }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
    <path d="M9 3h6l3 6-7 12L4 9l5-6z" fill={c} opacity=".18" stroke={c} strokeWidth="1.4" />
    <path d="M9 3l3 6 3-6M4 9h16" stroke={c} strokeWidth="1.2" />
  </svg>
)

export const IconoPantallas = ({ c = 'currentColor' }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
    <rect x="3" y="5" width="18" height="12" rx="1" stroke={c} strokeWidth="1.6" />
    <path d="M8 20h8M12 17v3" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M6.5 9.5l3 3 2-2 3.5 3.5" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
  </svg>
)

export const IconoEstructura = ({ c = 'currentColor' }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
    <path d="M4 20L20 4M4 4l16 16" stroke={c} strokeWidth="1.3" />
    <rect x="2.5" y="2.5" width="19" height="19" stroke={c} strokeWidth="1.4" strokeDasharray="2 2" />
  </svg>
)

export const IconoMas = ({ c = '#0C0D0F' }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
    <path d="M12 5v14M5 12h14" stroke={c} strokeWidth="2.4" strokeLinecap="round" />
  </svg>
)

export const IconoBorrar = ({ c = '#8B909A' }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none">
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconoEditar = ({ c = '#8B909A' }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
    <path d="M4 20l1-4L16 5l3 3L8 19l-4 1z" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconoCopiar = ({ c = '#8B909A' }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
    <rect x="8" y="8" width="12" height="12" rx="1.5" stroke={c} strokeWidth="1.5" />
    <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" stroke={c} strokeWidth="1.5" />
  </svg>
)

export const IconoDescargar = ({ c = '#0C0D0F' }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
    <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export const IconoPdf = ({ c = '#0C0D0F' }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
    <path d="M6 3h8l4 4v14H6z" stroke={c} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M14 3v4h4" stroke={c} strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M9 13h6M9 16h4" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

/** Un diskette, que sigue siendo lo que todo el mundo lee como "guardar". */
export const IconoGuardar = ({ c = '#8B909A' }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none">
    <path d="M5 4h11l3 3v13H5z" stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M8 4v5h7V4" stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="8" y="13" width="8" height="7" stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
)

export const IconoCarpeta = ({ c = '#8B909A' }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none">
    <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.5h7A1.5 1.5 0 0 1 19 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 17.5z" stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
)

/** Devuelve el ícono que corresponde a un rubro. */
export const ICONO_CATEGORIA = {
  audio: IconoAudio,
  luces: IconoLuces,
  pantallas: IconoPantallas,
  estructura: IconoEstructura
}
