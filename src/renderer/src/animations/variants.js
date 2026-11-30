/**
 * Variantes de animación reutilizables (motion / Framer Motion).
 *
 * Dos reglas para que la app no se sienta lenta:
 *   1. Animar solo `transform` y `opacity`. Son las dos propiedades que la
 *      placa de video maneja sola. Animar `height`, `box-shadow` o `filter`
 *      obliga al navegador a recalcular todo en cada cuadro.
 *   2. Duraciones cortas. Una animación que el usuario ve 40 veces por día
 *      tiene que durar menos de 250 ms o se vuelve un estorbo.
 */

export const aparecer = {
  inicial: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
  salida: { opacity: 0, y: -8 },
  transition: { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }
}

export const lista = {
  visible: { transition: { staggerChildren: 0.03 } }
}

export const filaLista = {
  inicial: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 },
  salida: { opacity: 0, x: 10, transition: { duration: 0.12 } }
}

export const modal = {
  inicial: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1 },
  salida: { opacity: 0, scale: 0.97 },
  transition: { duration: 0.15, ease: [0.2, 0.8, 0.2, 1] }
}

export const fondoModal = {
  inicial: { opacity: 0 },
  visible: { opacity: 1 },
  salida: { opacity: 0 }
}

/** Destello cuando una línea entra al presupuesto desde un combo. */
export const resaltado = (color) => ({
  boxShadow: [`0 0 0 0px ${color}00`, `0 0 0 1px ${color}`, `0 0 0 0px ${color}00`],
  transition: { duration: 1.4, times: [0, 0.2, 1] }
})
