/**
 * AJUSTES.
 *
 * Formulario contra window.api.ajustes.{leer, guardar}. Todo lo que se edita
 * acá vive en la tabla `config`, donde cada valor se guarda como TEXTO: los
 * números vuelven como '22' o '15' y los sí/no como '1' o '0'.
 *
 * Dos criterios que conviene no romper:
 *
 * 1. Se manda SOLO lo que cambió. `config.guardar()` hace un UPSERT por clave,
 *    así que las claves que no se tocan quedan intactas. Es lo que permite que
 *    este panel no conozca `moneda` ni `tipo_cambio` y aun así no los pise.
 *
 * 2. `moneda` y `tipo_cambio` NO se exponen a propósito. Hoy `tipo_cambio` se
 *    guarda pero no lo usa ningún cálculo: ni calcularTotales() ni plata()
 *    convierten nada. Un selector de moneda haría que un presupuesto en USD
 *    muestre las cifras en pesos con el símbolo US$, y eso sale impreso hacia
 *    el cliente. Cuando la conversión exista de verdad, se agregan acá.
 */

import { useState, useEffect, useMemo } from 'react'
import { useApi } from '@/hooks/useApi.js'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo } from '@/components/Campo.jsx'
import { Interruptor } from '@/components/Interruptor.jsx'
import { useAvisos } from '@/components/Aviso.jsx'
import { IconoDescargar, IconoCopiar, IconoCarpeta } from '@/components/Iconos.jsx'

/**
 * Las claves que administra esta pantalla. Es una lista cerrada a propósito:
 * lo que no está acá no se manda, y por lo tanto no se pisa.
 */
const CLAVES = [
  'empresa_nombre',
  'empresa_rut',
  'empresa_telefono',
  'empresa_email',
  'empresa_direccion',
  'iva_pct',
  'validez_dias',
  'condiciones',
  'forma_pago',
  'datos_bancarios',
  'exportar_ruta',
  'splash_activo',
  'backup_activo'
]

/** '1' → true. Cualquier otra cosa, incluido undefined, es false. */
const aBool = (valor) => valor === '1'
const aTexto = (bool) => (bool ? '1' : '0')

/** Deja un número no negativo como texto. Un campo vacío vale 0, no NaN. */
function numeroTexto(entrada, maximo = Infinity) {
  const n = Number(String(entrada).replace(',', '.'))
  if (!Number.isFinite(n) || n < 0) return '0'
  return String(Math.min(maximo, n))
}

export function AjustesPanel() {
  const { datos: guardados, cargando, error, recargar } = useApi(() => window.api.ajustes.leer())
  const { mostrar } = useAvisos()

  const [form, setForm] = useState(null)
  const [enviando, setEnviando] = useState(false)

  // Cuando llega la config de la base, se copia al formulario. A partir de ahí
  // `form` es el borrador y `guardados` es la referencia contra la que se
  // compara para saber si hay cambios sin confirmar.
  useEffect(() => {
    if (guardados) setForm(Object.fromEntries(CLAVES.map((k) => [k, guardados[k] ?? ''])))
  }, [guardados])

  const sucio = useMemo(() => {
    if (!form || !guardados) return false
    return CLAVES.some((k) => form[k] !== (guardados[k] ?? ''))
  }, [form, guardados])

  const editar = (clave, valor) => setForm((f) => ({ ...f, [clave]: valor }))

  async function guardar() {
    // Los numéricos se normalizan recién acá: mientras se escribe hay que poder
    // dejar el campo vacío o a medio tipear sin que el valor salte solo.
    const limpio = {
      ...form,
      iva_pct: numeroTexto(form.iva_pct, 100),
      validez_dias: numeroTexto(form.validez_dias)
    }

    const cambios = Object.fromEntries(
      CLAVES.filter((k) => limpio[k] !== (guardados[k] ?? '')).map((k) => [k, limpio[k]])
    )
    if (Object.keys(cambios).length === 0) return

    setEnviando(true)
    try {
      await window.api.ajustes.guardar(cambios)
      await recargar()
      mostrar('Ajustes guardados.')
    } catch (e) {
      mostrar(`No se pudieron guardar los ajustes: ${e.message}`, 'error')
    } finally {
      setEnviando(false)
    }
  }

  function descartar() {
    setForm(Object.fromEntries(CLAVES.map((k) => [k, guardados[k] ?? ''])))
  }

  // El diálogo lo abre el proceso principal; acá solo se anota la carpeta en el
  // borrador. Sigue haciendo falta "Guardar cambios", igual que en el resto.
  async function elegirCarpetaExports() {
    try {
      const ruta = await window.api.exportar.elegirCarpeta(form.exportar_ruta)
      if (ruta) editar('exportar_ruta', ruta)
    } catch (e) {
      mostrar(`No se pudo elegir la carpeta: ${e.message}`, 'error')
    }
  }

  async function copiaAhora() {
    try {
      await window.api.backup.ahora()
      mostrar('Copia de seguridad creada.')
    } catch (e) {
      mostrar(`No se pudo hacer la copia: ${e.message}`, 'error')
    }
  }

  async function abrirCarpeta() {
    try {
      await window.api.backup.abrirCarpeta()
    } catch (e) {
      mostrar(`No se pudo abrir la carpeta: ${e.message}`, 'error')
    }
  }

  if (error) {
    return (
      <Panel titulo="Ajustes">
        <p style={{ color: 'var(--error)', fontSize: 13, padding: '20px 0' }}>
          No se pudieron leer los ajustes: {error}
        </p>
        <Boton onClick={recargar}>Reintentar</Boton>
      </Panel>
    )
  }

  if (cargando || !form) {
    return (
      <Panel titulo="Ajustes">
        <p style={{ color: 'var(--texto-apagado)', fontSize: 13, padding: '20px 0' }}>Cargando…</p>
      </Panel>
    )
  }

  return (
    <Panel titulo="Ajustes" style={{ maxWidth: 760, margin: '0 auto' }}>
      <Grupo titulo="Empresa" ayuda="Es el membrete que sale impreso en el PDF y en el Excel.">
        <Fila>
          <Campo
            etiqueta="Nombre"
            value={form.empresa_nombre}
            onChange={(e) => editar('empresa_nombre', e.target.value)}
          />
          <Campo
            etiqueta="RUT"
            value={form.empresa_rut}
            onChange={(e) => editar('empresa_rut', e.target.value)}
          />
        </Fila>
        <Fila>
          <Campo
            etiqueta="Teléfono"
            value={form.empresa_telefono}
            onChange={(e) => editar('empresa_telefono', e.target.value)}
          />
          <Campo
            etiqueta="Email"
            type="email"
            value={form.empresa_email}
            onChange={(e) => editar('empresa_email', e.target.value)}
          />
        </Fila>
        <Campo
          etiqueta="Dirección"
          value={form.empresa_direccion}
          onChange={(e) => editar('empresa_direccion', e.target.value)}
        />
      </Grupo>

      <Grupo
        titulo="Presupuestos nuevos"
        ayuda="Valores con los que arranca cada presupuesto. Cambiarlos no toca los ya emitidos."
      >
        <Fila>
          <Campo
            etiqueta="IVA %"
            type="number"
            min="0"
            max="100"
            value={form.iva_pct}
            onChange={(e) => editar('iva_pct', e.target.value)}
          />
          <Campo
            etiqueta="Validez (días)"
            type="number"
            min="0"
            value={form.validez_dias}
            onChange={(e) => editar('validez_dias', e.target.value)}
          />
        </Fila>
        <Campo
          etiqueta="Condiciones comerciales"
          multilinea
          rows={4}
          value={form.condiciones}
          onChange={(e) => editar('condiciones', e.target.value)}
        />
      </Grupo>

      <Grupo
        titulo="Términos comerciales"
        ayuda="Van al bloque del final del presupuesto. Lo que se deje vacío no se imprime."
      >
        <Campo
          etiqueta="Forma de pago"
          placeholder="A definir"
          value={form.forma_pago}
          onChange={(e) => editar('forma_pago', e.target.value)}
        />
        <Campo
          etiqueta="Datos bancarios"
          multilinea
          rows={5}
          placeholder={'TITULAR DE LA CUENTA\nBanco — Cuenta: 000000\nSucursal: …'}
          value={form.datos_bancarios}
          onChange={(e) => editar('datos_bancarios', e.target.value)}
        />
      </Grupo>

      <Grupo
        titulo="Exportación"
        ayuda="Carpeta en la que se abre el diálogo al exportar un presupuesto a PDF o Excel. Si se deja vacía o la carpeta ya no existe, se usa Documentos."
      >
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          {/* el <label> de Campo es el que tiene que estirarse, no el input */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <Campo
              etiqueta="Carpeta de exportaciones"
              placeholder="Documentos"
              value={form.exportar_ruta}
              onChange={(e) => editar('exportar_ruta', e.target.value)}
            />
          </div>
          <Boton onClick={elegirCarpetaExports} style={{ flexShrink: 0 }}>
            <IconoCarpeta c="var(--texto)" /> Examinar…
          </Boton>
        </div>
      </Grupo>

      <Grupo titulo="Aplicación">
        <Interruptor
          etiqueta="Mostrar la pantalla de bienvenida al abrir"
          ayuda="Se aplica la próxima vez que abras la app."
          activo={aBool(form.splash_activo)}
          onCambiar={(v) => editar('splash_activo', aTexto(v))}
        />
        <Interruptor
          etiqueta="Copia de seguridad automática"
          ayuda="Hace una copia al abrir la app y conserva las últimas 30."
          activo={aBool(form.backup_activo)}
          onCambiar={(v) => editar('backup_activo', aTexto(v))}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <Boton onClick={copiaAhora}>
            <IconoDescargar c="var(--texto)" /> Hacer copia ahora
          </Boton>
          <Boton onClick={abrirCarpeta}>
            <IconoCopiar c="var(--texto)" /> Abrir carpeta de copias
          </Boton>
        </div>
      </Grupo>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 8,
          borderTop: '1px solid var(--borde)',
          paddingTop: 16,
          marginTop: 4
        }}
      >
        {sucio && (
          <span style={{ fontSize: 12, color: 'var(--texto-apagado)', marginRight: 'auto' }}>
            Hay cambios sin guardar.
          </span>
        )}
        <Boton onClick={descartar} disabled={!sucio || enviando}>
          Descartar
        </Boton>
        <Boton variante="primario" onClick={guardar} disabled={!sucio || enviando}>
          {enviando ? 'Guardando…' : 'Guardar cambios'}
        </Boton>
      </div>
    </Panel>
  )
}

function Grupo({ titulo, ayuda, children }) {
  return (
    <section style={{ marginBottom: 26 }}>
      <h3
        style={{
          fontSize: 10.5,
          letterSpacing: 1.6,
          textTransform: 'uppercase',
          color: 'var(--texto-apagado)',
          marginBottom: ayuda ? 3 : 12
        }}
      >
        {titulo}
      </h3>
      {ayuda && (
        <p style={{ fontSize: 12, color: 'var(--texto-apagado)', marginBottom: 12 }}>{ayuda}</p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>{children}</div>
    </section>
  )
}

function Fila({ children }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>{children}</div>
  )
}
