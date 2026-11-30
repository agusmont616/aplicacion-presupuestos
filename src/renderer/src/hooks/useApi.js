/**
 * Hook para llamar al proceso principal desde React.
 *
 * Toda llamada a la base de datos es asíncrona (viaja por IPC), así que este
 * hook se encarga del patrón repetido: cargando / datos / error.
 *
 *   const { datos: items, cargando, recargar } = useApi(() => window.api.catalogo.listar(), [])
 */

import { useState, useEffect, useCallback } from 'react'

export function useApi(fn, dependencias = []) {
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  const ejecutar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setDatos(await fn())
    } catch (e) {
      setError(e.message)
      console.error(e)
    } finally {
      setCargando(false)
    }
  }, dependencias) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    ejecutar()
  }, [ejecutar])

  return { datos, cargando, error, recargar: ejecutar }
}
