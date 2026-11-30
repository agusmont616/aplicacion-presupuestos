/**
 * Pantalla principal: navegación entre secciones y estado del presupuesto en curso.
 */

import { useState, useMemo, useEffect, useCallback } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { MONEDA_DEFAULT } from '@shared/constantes.js'
import { usoPorItem, faltante } from '@shared/stock.js'
import { useApi } from '@/hooks/useApi.js'
import logo from '@recursos/logo/logo.png'
import { CatalogoPanel } from '@/features/catalogo/CatalogoPanel.jsx'
import { CombosPanel } from '@/features/combos/CombosPanel.jsx'
import { PresupuestoPanel } from '@/features/presupuesto/PresupuestoPanel.jsx'
import { ClientesPanel } from '@/features/clientes/ClientesPanel.jsx'
import { GuardadosPanel } from '@/features/guardados/GuardadosPanel.jsx'
import { AjustesPanel } from '@/features/ajustes/AjustesPanel.jsx'
import { useAvisos } from '@/components/Aviso.jsx'
import { Modal } from '@/components/Modal.jsx'
import { Boton } from '@/components/Boton.jsx'
import { aparecer } from '@/animations/variants.js'

const SECCIONES = [
  { id: 'armar', label: 'Armar presupuesto' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'guardados', label: 'Guardados' },
  { id: 'ajustes', label: 'Ajustes' }
]

const PRESUPUESTO_VACIO = {
  // Hasta que se exporta por primera vez, el presupuesto vive solo en memoria:
  // sin id no existe en la base y no se le puede pedir un PDF ni un Excel.
  id: null,
  numero: '',
  // El id es lo único que se guarda del cliente: la tabla presupuestos no tiene
  // columna para el nombre, lo trae con un JOIN contra clientes. Un presupuesto
  // con clienteNombre pero sin clienteId pierde el nombre al guardarse, y con él
  // el RUT, el contacto y el teléfono que salen impresos.
  clienteId: null,
  clienteNombre: '',
  eventoNombre: '',
  eventoFecha: '',
  moneda: MONEDA_DEFAULT,
  descuentoPct: 0,
  operadoresCentavos: 0,
  fleteCentavos: 0,
  // Estos tres los siembra la config de Ajustes al arrancar (ver sembrar()).
  ivaPct: 0,
  validezDias: 15,
  condiciones: '',
  lineas: []
}

/**
 * Devuelve el presupuesto con un equipo más, CONGELANDO sus datos.
 * Este copiado es lo que hace que un presupuesto viejo no cambie de total
 * cuando se actualiza la lista de precios.
 *
 * Es una función pura y vive afuera del componente a propósito: la usan tanto
 * el catálogo (un equipo por vez) como los combos (varios de una), y así los
 * combos pueden encadenarla sin disparar un render por equipo.
 */
function conLinea(presupuesto, item, cantidad, combo) {
  const existente = presupuesto.lineas.find((l) => l.itemId === item.id)
  if (existente) {
    return {
      ...presupuesto,
      lineas: presupuesto.lineas.map((l) =>
        l.itemId === item.id ? { ...l, cantidad: l.cantidad + cantidad } : l
      )
    }
  }
  return {
    ...presupuesto,
    lineas: [
      ...presupuesto.lineas,
      {
        id: crypto.randomUUID(),
        itemId: item.id,
        nombre: item.nombre,                 // copia
        categoria: item.categoria,           // copia
        unidad: item.unidad,                 // copia
        precioCentavos: item.precioCentavos, // copia — lo importante
        cantidad,
        dias: 1,
        comboNombre: combo?.nombre ?? null,
        comboColor: combo?.color ?? null
      }
    ]
  }
}

/**
 * Aplica a un presupuesto los valores por defecto de Ajustes. Se usa al
 * arrancar la app y cada vez que se empieza uno nuevo — si solo se hiciera al
 * arrancar, el segundo presupuesto del día saldría con el IVA en cero.
 */
function conAjustes(base, ajustes) {
  if (!ajustes) return base
  return {
    ...base,
    moneda: ajustes.moneda || MONEDA_DEFAULT,
    ivaPct: Number(ajustes.iva_pct) || 0,
    validezDias: Number(ajustes.validez_dias) || 15,
    condiciones: ajustes.condiciones ?? ''
  }
}

export default function App() {
  const [seccion, setSeccion] = useState('armar')
  const [presupuesto, setPresupuesto] = useState(PRESUPUESTO_VACIO)
  /**
   * Hay cambios que todavía no están en la base. Se prende con cada edición del
   * usuario y se apaga al guardar, al levantar otro y al empezar uno nuevo.
   * Es lo único que permite avisar antes de pisar trabajo sin guardar.
   */
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)
  /** 'excel' | 'pdf' | null. Bloquea los botones para que dos clics seguidos
      no creen dos presupuestos. */
  const [exportando, setExportando] = useState(null)
  /** Formato cuya exportación está esperando el "¿guardar la plantilla?". */
  const [preguntaExport, setPreguntaExport] = useState(null)
  const { mostrar } = useAvisos()

  /**
   * Todo cambio hecho por el usuario pasa por acá para marcar el presupuesto
   * como sucio. Acepta valor o función, igual que setPresupuesto.
   *
   * La siembra desde Ajustes y el levantar usan setPresupuesto directo a
   * propósito: no son ediciones del usuario y no tienen que ensuciar nada.
   */
  const editarPresupuesto = useCallback((cambio) => {
    setPresupuesto(cambio)
    setSucio(true)
  }, [])

  /**
   * El catálogo se carga acá arriba y baja como prop a los tres paneles.
   * Antes cada panel pedía el suyo y tenían copias distintas del mismo dato;
   * con la disponibilidad eso ya no se puede: si el presupuesto pide dos
   * bafles, el catálogo y los combos tienen que mostrar dos menos EN EL MISMO
   * INSTANTE, y para eso el stock tiene que salir de una sola lista.
   */
  const {
    datos: inventario,
    cargando: cargandoInventario,
    recargar: recargarInventario
  } = useApi(() => window.api.catalogo.listar())

  /**
   * Los clientes se cargan acá porque el presupuesto necesita elegir uno, no
   * solo la pantalla de Clientes. Se releen al volver a "Armar presupuesto":
   * el alta de un cliente pasa en la otra sección, y sin esto no aparecería en
   * la lista hasta reiniciar la app.
   */
  const {
    datos: clientes,
    cargando: cargandoClientes,
    recargar: recargarClientes
  } = useApi(() => window.api.clientes.listar())
  useEffect(() => {
    if (seccion === 'armar') recargarClientes()
  }, [seccion, recargarClientes])

  /**
   * Valores con los que arranca un presupuesto nuevo, según Ajustes.
   *
   * Sin esto, "IVA %" y "Validez (días)" de Ajustes no llegaban a ningún lado:
   * el presupuesto nacía con IVA 0 y validez 15 fijos, y el Excel imprimía eso.
   * Se siembra una sola vez y solo sobre un presupuesto en blanco — si el
   * usuario ya empezó a armarlo, lo que tocó él manda.
   */
  const { datos: ajustes } = useApi(() => window.api.ajustes.leer())
  useEffect(() => {
    if (!ajustes) return
    setPresupuesto((p) => (p.id || p.lineas.length > 0 ? p : conAjustes(p, ajustes)))
  }, [ajustes])

  /** Lista de la sección Guardados. Se relee al entrar, que es cuando se mira. */
  const {
    datos: guardados,
    cargando: cargandoGuardados,
    recargar: recargarGuardados
  } = useApi(() => window.api.presupuestos.listar())
  useEffect(() => {
    if (seccion === 'guardados') recargarGuardados()
  }, [seccion, recargarGuardados])

  /** itemId → unidades que el presupuesto en curso ya tiene comprometidas. */
  const usado = useMemo(() => usoPorItem(presupuesto.lineas), [presupuesto.lineas])

  function agregarAlPresupuesto(item, cantidad = 1, combo = null) {
    editarPresupuesto((p) => conLinea(p, item, cantidad, combo))
    const pedidas = (usado.get(item.id) ?? 0) + cantidad
    const falta = faltante(item, pedidas)
    // Se avisa pero se agrega igual: subalquilar lo que falta es una decisión
    // del operador, no del programa. Bloquearlo sería mentirle sobre lo que
    // puede vender.
    if (falta > 0) {
      mostrar(
        `${item.nombre}: pediste ${pedidas} y hay ${item.stock}. Faltan ${falta}.`,
        'error'
      )
    } else {
      mostrar(`${item.nombre} agregado al presupuesto.`)
    }
  }

  /**
   * Carga un combo entero. Se agregan todas las líneas en una sola pasada
   * —y con un solo aviso— porque si no un combo de seis equipos dispararía
   * seis toasts encimados.
   *
   * @param {{nombre: string, color: string}} combo
   * @param {Array<{item: object, cantidad: number}>} lineas ya resueltas contra el catálogo
   */
  function agregarComboAlPresupuesto(combo, lineas) {
    if (lineas.length === 0) return
    editarPresupuesto((p) =>
      lineas.reduce((acc, l) => conLinea(acc, l.item, l.cantidad, combo), p)
    )
    mostrar(
      `Se cargó "${combo.nombre}": ${lineas.length} equipo${lineas.length !== 1 ? 's' : ''}.`
    )

    // Un aviso aparte y con los nombres: después de cargar un combo de seis
    // equipos, "algo se pasó" no sirve para nada.
    const cortos = lineas
      .filter((l) => faltante(l.item, (usado.get(l.item.id) ?? 0) + l.cantidad) > 0)
      .map((l) => l.item.nombre)
    if (cortos.length > 0) {
      mostrar(`No alcanza el stock de: ${cortos.join(', ')}.`, 'error')
    }
  }

  /**
   * Escribe el presupuesto en curso en la base y devuelve lo guardado.
   *
   * La primera vez lo crea —y ahí recibe su número— y de ahí en más actualiza
   * ese mismo. Si no se recordara el id, cada guardado dejaría un presupuesto
   * nuevo en la lista y agujeros en la numeración correlativa.
   *
   * No atrapa errores: los maneja quien la llama, que es el que sabe si estaba
   * guardando o exportando.
   */
  async function persistir() {
    const guardado = presupuesto.id
      ? await window.api.presupuestos.actualizar(presupuesto.id, presupuesto)
      : await window.api.presupuestos.crear(presupuesto)

    // Solo el id y el número: reemplazar el presupuesto entero por el de la
    // base le cambiaría el id a cada línea y React redibujaría toda la lista.
    setPresupuesto((p) => ({ ...p, id: guardado.id, numero: guardado.numero }))
    setSucio(false)
    recargarGuardados()
    return guardado
  }

  async function guardar() {
    if (presupuesto.lineas.length === 0 || guardando) return
    setGuardando(true)
    try {
      const g = await persistir()
      mostrar(`${g.numero} guardado.`)
    } catch (error) {
      mostrar(`No se pudo guardar: ${error.message}`, 'error')
    } finally {
      setGuardando(false)
    }
  }

  /** Primer paso de exportar: preguntar si además se guarda la plantilla. */
  function pedirExportar(formato) {
    if (presupuesto.lineas.length === 0 || exportando) return
    setPreguntaExport(formato)
  }

  /**
   * Genera el archivo, guardando la plantilla solo si el usuario lo pidió.
   *
   * Exportar y guardar son cosas distintas: se puede mandar un presupuesto que
   * no vale la pena reusar. Por eso los canales de exportación reciben el
   * presupuesto entero y no un id — si recibieran un id, exportar obligaría a
   * escribirlo en la base y no habría forma de exportar sin guardar.
   *
   * @param {'excel'|'pdf'} formato
   * @param {boolean} guardarPlantilla
   */
  async function exportar(formato, guardarPlantilla) {
    setPreguntaExport(null)
    setExportando(formato)
    try {
      const p = guardarPlantilla ? await persistir() : presupuesto
      // Devuelve null si el usuario cerró el diálogo de guardado; ahí no hay
      // nada que avisar, cancelar fue lo que quiso hacer.
      const ruta = await window.api.exportar[formato](p)
      if (ruta) mostrar(`${p.numero || 'Presupuesto'} exportado a ${formato.toUpperCase()}.`)
    } catch (error) {
      mostrar(`No se pudo exportar: ${error.message}`, 'error')
    } finally {
      setExportando(null)
    }
  }

  /**
   * Pide permiso antes de pisar trabajo sin guardar.
   *
   * Es un confirm() del sistema y no una modal linda a propósito: bloquea de
   * verdad. Una modal propia necesitaría que todo lo que descarta el
   * presupuesto sea asíncrono, y es mucho enredo para un aviso que aparece
   * poco.
   */
  function puedeDescartar() {
    if (!sucio) return true
    return confirm(
      'El presupuesto en curso tiene cambios sin guardar.\n\n¿Descartarlos y continuar?'
    )
  }

  function nuevoPresupuesto() {
    if (!puedeDescartar()) return
    setPresupuesto(conAjustes(PRESUPUESTO_VACIO, ajustes))
    setSucio(false)
    setSeccion('armar')
  }

  /**
   * Borra una plantilla guardada.
   *
   * Si es la que está abierta en el panel, se le saca el id y el número para
   * que siga en pantalla pero como presupuesto nuevo: guardar de nuevo crearía
   * otra plantilla en vez de intentar actualizar una fila que ya no está.
   */
  async function borrarGuardado(p) {
    if (!confirm(`¿Borrar la plantilla "${p.eventoNombre || p.numero}"?`)) return
    try {
      await window.api.presupuestos.borrar(p.id)
      if (presupuesto.id === p.id) {
        setPresupuesto((actual) => ({ ...actual, id: null, numero: '' }))
        setSucio(true)
      }
      mostrar('Plantilla borrada.')
      recargarGuardados()
    } catch (error) {
      mostrar(`No se pudo borrar: ${error.message}`, 'error')
    }
  }

  /** Levanta un presupuesto guardado en el panel de armar, tal cual quedó. */
  async function levantar(id) {
    if (!puedeDescartar()) return
    try {
      const p = await window.api.presupuestos.obtener(id)
      if (!p) {
        mostrar('Ese presupuesto ya no está.', 'error')
        recargarGuardados()
        return
      }
      // obtener() devuelve la misma forma que usa el panel, con los ids de
      // línea de la base: sirven de key de React sin tocar nada.
      setPresupuesto(p)
      setSucio(false)
      setSeccion('armar')
      mostrar(`${p.numero} abierto. Al guardar se actualiza este mismo.`)
    } catch (error) {
      mostrar(`No se pudo abrir: ${error.message}`, 'error')
    }
  }

  return (
    <div style={{ minHeight: '100vh', padding: '18px 20px 60px' }}>
      <header
        style={{
          maxWidth: 1500,
          margin: '0 auto 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 20
        }}
      >
        <Logo />
        <nav style={{ display: 'flex', gap: 4 }}>
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              onClick={() => setSeccion(s.id)}
              style={{
                position: 'relative',
                padding: '8px 14px',
                background: 'transparent',
                border: 'none',
                color: seccion === s.id ? 'var(--texto)' : 'var(--texto-tenue)',
                fontFamily: 'var(--fuente-texto)',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {s.label}
              {seccion === s.id && (
                <motion.div
                  layoutId="subrayado"
                  style={{
                    position: 'absolute',
                    left: 12,
                    right: 12,
                    bottom: 0,
                    height: 2,
                    borderRadius: 2,
                    background: 'var(--marca)'
                  }}
                />
              )}
            </button>
          ))}
        </nav>
      </header>

      <AnimatePresence mode="wait">
        <motion.main
          key={seccion}
          variants={aparecer}
          initial="inicial"
          animate="visible"
          exit="salida"
          transition={aparecer.transition}
          style={{ maxWidth: 1500, margin: '0 auto' }}
        >
          {seccion === 'armar' && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(280px, .85fr) minmax(400px, 1.3fr) minmax(320px, 1fr)',
                gap: 'var(--gap)',
                alignItems: 'start'
              }}
            >
              <CombosPanel
                inventario={inventario}
                usado={usado}
                onCargarCombo={agregarComboAlPresupuesto}
              />
              <CatalogoPanel
                inventario={inventario}
                cargando={cargandoInventario}
                recargar={recargarInventario}
                usado={usado}
                onAgregarAlPresupuesto={agregarAlPresupuesto}
              />
              <PresupuestoPanel
                presupuesto={presupuesto}
                onCambiar={editarPresupuesto}
                inventario={inventario}
                clientes={clientes}
                onClientesCambiaron={recargarClientes}
                onGuardar={guardar}
                onNuevo={nuevoPresupuesto}
                onExportar={pedirExportar}
                sucio={sucio}
                guardando={guardando}
                exportando={exportando}
              />
            </div>
          )}

          {seccion === 'clientes' && (
            <ClientesPanel
              clientes={clientes}
              cargando={cargandoClientes}
              recargar={recargarClientes}
            />
          )}

          {seccion === 'guardados' && (
            <GuardadosPanel
              presupuestos={guardados}
              cargando={cargandoGuardados}
              onAbrir={levantar}
              onNuevo={nuevoPresupuesto}
              onBorrar={borrarGuardado}
              actualId={presupuesto.id}
            />
          )}

          {seccion === 'ajustes' && <AjustesPanel />}
        </motion.main>
      </AnimatePresence>

      <PreguntaGuardar
        formato={preguntaExport}
        yaGuardado={Boolean(presupuesto.id)}
        numero={presupuesto.numero}
        onCerrar={() => setPreguntaExport(null)}
        onResponder={(guardarPlantilla) => exportar(preguntaExport, guardarPlantilla)}
      />
    </div>
  )
}

/**
 * "¿Guardás la plantilla?", antes de generar el archivo.
 *
 * Es una modal propia y no un confirm() del sistema porque son tres caminos
 * —guardar, no guardar y cancelar— y confirm() solo da dos.
 */
function PreguntaGuardar({ formato, yaGuardado, numero, onCerrar, onResponder }) {
  return (
    <Modal abierto={Boolean(formato)} onCerrar={onCerrar} ancho={430}>
      <h2 style={{ fontSize: 20, marginBottom: 12 }}>
        {yaGuardado ? '¿Actualizar la plantilla?' : '¿Guardar como plantilla?'}
      </h2>
      <p style={{ fontSize: 13, color: 'var(--texto-tenue)', lineHeight: 1.6, marginBottom: 20 }}>
        {yaGuardado
          ? `Este presupuesto ya está guardado como ${numero}. Si lo actualizás, la plantilla queda con los cambios que acabás de hacer.`
          : 'Guardarla te deja volver a armar este presupuesto desde Guardados sin cargar todo de nuevo.'}
        {' '}El {formato === 'pdf' ? 'PDF' : 'Excel'} se genera igual en los dos casos.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Boton
          variante="primario"
          onClick={() => onResponder(true)}
          style={{ justifyContent: 'center' }}
        >
          {yaGuardado ? 'Actualizar y exportar' : 'Guardar y exportar'}
        </Boton>
        <div style={{ display: 'flex', gap: 8 }}>
          <Boton onClick={() => onResponder(false)} style={{ flex: 1, justifyContent: 'center' }}>
            {yaGuardado ? 'Exportar sin actualizar' : 'Exportar sin guardar'}
          </Boton>
          <Boton variante="fantasma" onClick={onCerrar}>
            Cancelar
          </Boton>
        </div>
      </div>
    </Modal>
  )
}

function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
      {/* El icono es decorativo: el nombre de la app va en texto al lado. */}
      <img src={logo} alt="" width="34" height="34" style={{ display: 'block' }} />
      <div>
        <div
          style={{
            fontFamily: 'var(--fuente-titulo)',
            fontSize: 21,
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: 0.5,
            color: 'var(--texto)'
          }}
        >
          PRESUPUESTOS
        </div>
        <div
          style={{
            fontSize: 9.5,
            letterSpacing: 2.4,
            color: 'var(--texto-apagado)',
            marginTop: 4
          }}
        >
          DE EVENTOS
        </div>
      </div>
    </div>
  )
}
