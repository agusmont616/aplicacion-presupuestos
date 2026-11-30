/**
 * PRESUPUESTO EN CURSO.
 *
 * Muestra el estado actual y el total en vivo. El presupuesto en sí vive en
 * App.jsx, que es el que lo guarda, lo exporta y lo levanta desde Guardados;
 * este panel solo lo edita y dispara las acciones.
 *
 * Guardar y exportar son dos botones distintos a propósito: guardar deja el
 * presupuesto en la base para seguirlo mañana, exportar además genera el
 * archivo que se le manda al cliente. Cuando eran una sola cosa no había forma
 * de dejar algo a medias sin generar un archivo que nadie pidió.
 *
 * OJO con esto, que es la corrección más importante frente a la demo:
 * cuando se agrega un ítem al presupuesto se copian nombre, unidad y precio
 * en la línea. La línea NO consulta el precio del catálogo cada vez que se
 * dibuja. Si en marzo sube el precio del bafle, el presupuesto de enero
 * tiene que seguir mostrando el precio de enero.
 */

import { useMemo, useState } from 'react'
import { CATEGORIAS } from '@shared/constantes.js'
import { calcularTotales, subtotalLinea } from '@shared/calculos.js'
import { faltante, usoPorItem } from '@shared/stock.js'
import { plata } from '@/lib/formato.js'
import { Panel } from '@/components/Panel.jsx'
import { Boton } from '@/components/Boton.jsx'
import { Campo, Selector } from '@/components/Campo.jsx'
import { IconoBorrar, IconoDescargar, IconoPdf, IconoGuardar, IconoMas } from '@/components/Iconos.jsx'
import { AnimatePresence, motion } from 'motion/react'
import { filaLista } from '@/animations/variants.js'
import { ClienteEditor } from '@/features/clientes/ClienteEditor.jsx'

/** Valor centinela del <select>: no es el id de ningún cliente. */
const NUEVO = '__nuevo__'

export function PresupuestoPanel({
  presupuesto,
  onCambiar,
  inventario,
  clientes,
  onClientesCambiaron,
  onGuardar,
  onNuevo,
  onExportar,
  sucio,
  guardando,
  exportando
}) {
  const fichas = clientes ?? []
  const [editorAbierto, setEditorAbierto] = useState(false)
  const { lineas, descuentoPct, operadoresCentavos, fleteCentavos, ivaPct } = presupuesto
  const totales = calcularTotales(presupuesto)

  // Un presupuesto sin líneas no se guarda ni se exporta, y mientras una de las
  // dos cosas está en curso no se puede disparar la otra.
  const ocupado = lineas.length === 0 || guardando || Boolean(exportando)

  /**
   * La disponibilidad SÍ se lee del catálogo de hoy, al revés que el precio,
   * que quedó congelado en la línea. Y tiene que ser así: el precio es lo que
   * se le prometió al cliente, pero el stock es cuántos equipos hay ahora
   * mismo en el depósito. Un dato viejo ahí no avisa nada.
   */
  const porId = useMemo(
    () => new Map((inventario ?? []).map((i) => [i.id, i])),
    [inventario]
  )
  const usado = useMemo(() => usoPorItem(lineas), [lineas])
  const cortos = useMemo(
    () =>
      [...usado.entries()].filter(
        ([itemId, cantidad]) => faltante(porId.get(itemId), cantidad) > 0
      ).length,
    [usado, porId]
  )

  const editarLinea = (id, campo, valor) =>
    onCambiar({
      ...presupuesto,
      lineas: lineas.map((l) =>
        l.id === id ? { ...l, [campo]: Math.max(1, Number(valor) || 1) } : l
      )
    })

  const quitarLinea = (id) =>
    onCambiar({ ...presupuesto, lineas: lineas.filter((l) => l.id !== id) })

  /**
   * El nombre se copia además del id solo para mostrarlo mientras se arma; lo
   * que vale al exportar es el id, que es lo que se guarda.
   */
  const elegirCliente = (id, nombre) =>
    onCambiar({
      ...presupuesto,
      clienteId: id || null,
      clienteNombre: nombre ?? fichas.find((c) => c.id === id)?.nombre ?? ''
    })

  /**
   * La opción "Crear cliente nuevo…" abre la modal en vez de elegir nada. No se
   * toca el estado, así que el <select> vuelve solo a mostrar lo que estaba
   * elegido antes: si se cancela la modal, no quedó nada a medias.
   */
  function alElegir(valor) {
    if (valor === NUEVO) setEditorAbierto(true)
    else elegirCliente(valor)
  }

  /** Recién creado desde acá: queda elegido sin que haya que ir a buscarlo. */
  function alCrearCliente(nuevo) {
    elegirCliente(nuevo.id, nuevo.nombre)
    onClientesCambiaron?.()
  }

  return (
    <Panel
      titulo="Presupuesto"
      style={{ position: 'sticky', top: 16, alignSelf: 'start' }}
      accion={
        <Boton variante="fantasma" onClick={onNuevo} title="Empezar un presupuesto en blanco">
          <IconoMas c="var(--texto-tenue)" /> Nuevo
        </Boton>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '14px 0' }}>
        {/*
          Elegir de la lista y no escribir a mano: el presupuesto guarda el id
          del cliente, no su nombre. Con texto libre el nombre se perdía al
          guardar y el PDF salía sin cliente, sin RUT y sin contacto.
        */}
        <Selector
          value={presupuesto.clienteId ?? ''}
          onChange={(e) => alElegir(e.target.value)}
          opciones={[
            { valor: '', label: fichas.length ? 'Sin cliente' : 'No hay clientes cargados' },
            ...fichas.map((c) => ({ valor: c.id, label: c.nombre })),
            { valor: NUEVO, label: '＋ Crear cliente nuevo…' }
          ]}
        />
        <Campo
          placeholder="Nombre del evento"
          value={presupuesto.eventoNombre}
          onChange={(e) => onCambiar({ ...presupuesto, eventoNombre: e.target.value })}
        />
        <Campo
          type="date"
          value={presupuesto.eventoFecha}
          onChange={(e) => onCambiar({ ...presupuesto, eventoFecha: e.target.value })}
        />
      </div>

      <div style={{ borderTop: '1px solid var(--borde)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {lineas.length === 0 && (
          <p style={{ color: 'var(--placeholder)', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>
            Elegí equipos del catálogo para armar el presupuesto.
          </p>
        )}

        <AnimatePresence mode="popLayout">
          {lineas.map((l) => {
            const item = porId.get(l.itemId)
            const falta = faltante(item, usado.get(l.itemId) ?? 0)
            return (
              <motion.div
                key={l.id}
                layout
                variants={filaLista}
                initial="inicial"
                animate="visible"
                exit="salida"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 'var(--radio-chico)',
                  background: 'var(--panel-alto)',
                  // El borde marca la línea que no cierra con el depósito.
                  // Es un aviso, no un bloqueo: el equipo se puede subalquilar.
                  boxShadow: falta > 0 ? 'inset 0 0 0 1px var(--error)' : 'none'
                }}
              >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 13 }}>{l.nombre}</span>
                  {l.comboNombre && (
                    <span
                      title={`Vino del combo "${l.comboNombre}"`}
                      style={{
                        fontSize: 10,
                        padding: '1px 6px',
                        borderRadius: 4,
                        border: `1px solid ${l.comboColor}`,
                        color: l.comboColor
                      }}
                    >
                      {l.comboNombre}
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                  <span style={{ fontSize: 11, color: 'var(--texto-apagado)' }}>Cant.</span>
                  <Campo
                    type="number"
                    min="1"
                    value={l.cantidad}
                    onChange={(e) => editarLinea(l.id, 'cantidad', e.target.value)}
                    style={{ width: 52, padding: '4px 6px', textAlign: 'center' }}
                  />
                  <span style={{ fontSize: 11, color: 'var(--texto-apagado)' }}>Días</span>
                  <Campo
                    type="number"
                    min="1"
                    value={l.dias}
                    onChange={(e) => editarLinea(l.id, 'dias', e.target.value)}
                    style={{ width: 52, padding: '4px 6px', textAlign: 'center' }}
                  />
                  {falta > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--error)' }}>
                      faltan {falta} — hay {item.stock}
                    </span>
                  )}
                </div>
              </div>
              <span
                className="datos"
                style={{ fontSize: 13, color: CATEGORIAS[l.categoria]?.color, whiteSpace: 'nowrap' }}
              >
                {plata(subtotalLinea(l), presupuesto.moneda)}
              </span>
              <Boton variante="fantasma" onClick={() => quitarLinea(l.id)}>
                <IconoBorrar />
              </Boton>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
        <Extra etiqueta="Descuento %" valor={descuentoPct}
          onChange={(v) => onCambiar({ ...presupuesto, descuentoPct: Math.min(100, Math.max(0, v)) })} />
        <Extra etiqueta="Operadores" valor={operadoresCentavos / 100}
          onChange={(v) => onCambiar({ ...presupuesto, operadoresCentavos: Math.round(v * 100) })} />
        <Extra etiqueta="Flete" valor={fleteCentavos / 100}
          onChange={(v) => onCambiar({ ...presupuesto, fleteCentavos: Math.round(v * 100) })} />
        <Extra etiqueta="IVA %" valor={ivaPct}
          onChange={(v) => onCambiar({ ...presupuesto, ivaPct: Math.max(0, v) })} />
      </div>

      {/* El display verde, guiño a un equipo de audio de rack */}
      <div
        style={{
          marginTop: 16,
          padding: '16px 18px',
          borderRadius: 'var(--radio-chico)',
          background: '#0E1411',
          border: '1px solid #1E2B24',
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 1px, transparent 1px 3px)'
        }}
      >
        <div style={{ fontFamily: 'var(--fuente-titulo)', fontSize: 11, letterSpacing: 3, color: 'var(--ok)' }}>
          TOTAL ESTIMADO
        </div>
        <motion.div
          key={totales.total}
          initial={{ opacity: 0.6, y: -2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="datos"
          style={{ fontSize: 34, color: 'var(--ok)', textShadow: '0 0 14px rgba(76,215,135,.45)', lineHeight: 1.2 }}
        >
          {plata(totales.total, presupuesto.moneda)}
        </motion.div>
        <div style={{ fontSize: 11, color: 'var(--ok-tenue)' }}>
          {presupuesto.moneda} · {lineas.length} ítem{lineas.length !== 1 ? 's' : ''}
        </div>
        {/* Último lugar donde mirar antes de exportar: el total puede cerrar
            perfecto y aun así prometer equipos que no están. */}
        {cortos > 0 && (
          <div style={{ fontSize: 11, color: 'var(--error)', marginTop: 6 }}>
            {cortos} equipo{cortos !== 1 ? 's' : ''} sin stock suficiente
          </div>
        )}
      </div>

      {/* Guardar arriba y solo: es la acción de todos los días. Exportar
          genera un archivo para afuera y va abajo, separado. */}
      <Boton
        disabled={ocupado}
        onClick={onGuardar}
        style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
      >
        <IconoGuardar c="var(--texto)" /> {guardando ? 'Guardando…' : 'Guardar'}
      </Boton>

      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <Boton
          variante="primario"
          disabled={ocupado}
          onClick={() => onExportar('pdf')}
          style={{ flex: 1, justifyContent: 'center' }}
        >
          <IconoPdf /> {exportando === 'pdf' ? 'Exportando…' : 'Exportar PDF'}
        </Boton>
        <Boton
          disabled={ocupado}
          onClick={() => onExportar('excel')}
          style={{ flex: 1, justifyContent: 'center' }}
        >
          <IconoDescargar c="var(--texto)" /> {exportando === 'excel' ? 'Exportando…' : 'Excel'}
        </Boton>
      </div>

      {/* El número aparece recién con el primer guardado: hasta ahí el
          presupuesto no está en la base y no tiene numeración asignada. */}
      <div style={{ fontSize: 11, marginTop: 8, textAlign: 'center', minHeight: 15 }}>
        {presupuesto.numero && (
          <span style={{ color: 'var(--texto-apagado)' }}>
            Editando {presupuesto.numero}
            {sucio && ' · '}
          </span>
        )}
        {sucio && lineas.length > 0 && (
          <span style={{ color: 'var(--aviso)' }}>cambios sin guardar</span>
        )}
      </div>

      <ClienteEditor
        abierto={editorAbierto}
        onCerrar={() => setEditorAbierto(false)}
        onGuardado={alCrearCliente}
      />
    </Panel>
  )
}

function Extra({ etiqueta, valor, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 12, color: 'var(--texto-tenue)', flex: 1 }}>{etiqueta}</span>
      <Campo
        type="number"
        min="0"
        value={valor || ''}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        style={{ width: 90, padding: '5px 8px', textAlign: 'right' }}
      />
    </div>
  )
}
