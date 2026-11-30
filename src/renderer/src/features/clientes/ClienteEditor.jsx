/**
 * El formulario de alta y edición de un cliente, en una modal.
 *
 * Vive aparte del panel porque lo usan dos pantallas: la sección Clientes y el
 * "Crear cliente nuevo…" del presupuesto. Duplicar el formulario significaría
 * que agregar un campo mañana haya que acordarse de hacerlo en dos lados, y que
 * el día que uno se olvide, el alta rápida guarde clientes a medias.
 *
 * Avisa con `onGuardado(cliente)` y devuelve la ficha ya guardada: el panel de
 * presupuesto la necesita para dejarla elegida sin esperar a que se recargue
 * la lista.
 */

import { useEffect, useState } from 'react'
import { useAvisos } from '@/components/Aviso.jsx'
import { Modal } from '@/components/Modal.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo } from '@/components/Campo.jsx'

const VACIO = {
  nombre: '',
  documento: '',
  contacto: '',
  telefono: '',
  email: '',
  notas: ''
}

/**
 * @param {object|null} cliente ficha a editar; null para dar una de alta
 * @param {(cliente: object) => void} onGuardado
 */
export function ClienteEditor({ abierto, cliente = null, onCerrar, onGuardado }) {
  const { mostrar } = useAvisos()
  const [formulario, setFormulario] = useState(VACIO)
  const [guardando, setGuardando] = useState(false)

  // El formulario se rearma cada vez que se abre. Sin esto, abrir "nuevo"
  // después de haber editado a alguien mostraría los datos del anterior.
  useEffect(() => {
    if (!abierto) return
    setFormulario(cliente ? { ...VACIO, ...cliente } : VACIO)
  }, [abierto, cliente])

  const editar = (campo, valor) => setFormulario((f) => ({ ...f, [campo]: valor }))

  async function guardar() {
    const nombre = formulario.nombre.trim()
    // El nombre es lo único obligatorio: es lo que se ve en la lista y lo que
    // sale impreso. El resto puede completarse después.
    if (!nombre) {
      mostrar('Falta el nombre del cliente.', 'error')
      return
    }

    const datos = {
      nombre,
      documento: formulario.documento.trim(),
      contacto: formulario.contacto.trim(),
      telefono: formulario.telefono.trim(),
      email: formulario.email.trim(),
      notas: formulario.notas.trim()
    }

    setGuardando(true)
    try {
      const guardado = cliente
        ? await window.api.clientes.actualizar(cliente.id, datos)
        : await window.api.clientes.crear(datos)
      mostrar(cliente ? `Se guardó "${nombre}".` : `Se creó el cliente "${nombre}".`)
      onCerrar()
      onGuardado?.(guardado)
    } catch (e) {
      mostrar(`No se pudo guardar: ${e.message}`, 'error')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} ancho={460}>
      <h2 style={{ fontSize: 20, marginBottom: 18 }}>
        {cliente ? 'Editar cliente' : 'Nuevo cliente'}
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Campo
          etiqueta="Nombre o razón social"
          placeholder="Cliente Ejemplo S.A."
          value={formulario.nombre}
          onChange={(e) => editar('nombre', e.target.value)}
          autoFocus
        />
        <div style={{ display: 'flex', gap: 12 }}>
          <Campo
            etiqueta="RUT"
            placeholder="21-1234567-001"
            value={formulario.documento}
            onChange={(e) => editar('documento', e.target.value)}
          />
          <Campo
            etiqueta="Contacto"
            placeholder="Ana Pérez"
            value={formulario.contacto}
            onChange={(e) => editar('contacto', e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Campo
            etiqueta="Teléfono"
            placeholder="099 123 456"
            value={formulario.telefono}
            onChange={(e) => editar('telefono', e.target.value)}
          />
          <Campo
            etiqueta="Email"
            type="email"
            placeholder="ana@cliente.uy"
            value={formulario.email}
            onChange={(e) => editar('email', e.target.value)}
          />
        </div>
        <Campo
          etiqueta="Notas"
          multilinea
          rows={3}
          placeholder="Lo que convenga recordar para la próxima."
          value={formulario.notas}
          onChange={(e) => editar('notas', e.target.value)}
        />
        <p style={{ fontSize: 11, color: 'var(--texto-apagado)', margin: 0 }}>
          El RUT, el contacto, el teléfono y el email salen impresos en el encabezado del
          presupuesto. Las notas quedan solo acá adentro.
        </p>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 22 }}>
        <Boton variante="primario" onClick={guardar} disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Boton>
        <Boton onClick={onCerrar}>Cancelar</Boton>
      </div>
    </Modal>
  )
}
