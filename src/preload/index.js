/**
 * EL PUENTE.
 *
 * Este es el único archivo que conecta la interfaz con el proceso principal.
 * Expone un objeto `window.api` con una lista cerrada de funciones permitidas.
 * La interfaz no puede hacer nada que no esté declarado acá: si mañana una
 * dependencia de React viniera comprometida, no tendría acceso al disco.
 *
 * Para agregar una función nueva: primero se registra el canal en
 * src/main/ipc/index.js y después se agrega acá.
 */

import { contextBridge, ipcRenderer } from 'electron'

/**
 * Llama a un canal y desenvuelve la respuesta.
 * El proceso principal siempre contesta { ok, datos } o { ok: false, error },
 * así que acá convertimos el error en una excepción normal de JavaScript
 * y desde React se maneja con try/catch.
 */
async function llamar(canal, ...args) {
  const respuesta = await ipcRenderer.invoke(canal, ...args)
  if (!respuesta?.ok) throw new Error(respuesta?.error ?? 'Error desconocido')
  return respuesta.datos
}

const api = {
  catalogo: {
    listar: () => llamar('catalogo:listar'),
    crear: (datos) => llamar('catalogo:crear', datos),
    actualizar: (id, datos) => llamar('catalogo:actualizar', id, datos),
    borrar: (id) => llamar('catalogo:borrar', id)
  },
  combos: {
    listar: () => llamar('combos:listar'),
    crear: (datos) => llamar('combos:crear', datos),
    actualizar: (id, datos) => llamar('combos:actualizar', id, datos),
    duplicar: (id) => llamar('combos:duplicar', id),
    borrar: (id) => llamar('combos:borrar', id)
  },
  clientes: {
    listar: () => llamar('clientes:listar'),
    crear: (datos) => llamar('clientes:crear', datos),
    actualizar: (id, datos) => llamar('clientes:actualizar', id, datos),
    borrar: (id) => llamar('clientes:borrar', id)
  },
  presupuestos: {
    listar: (filtros) => llamar('presupuestos:listar', filtros),
    obtener: (id) => llamar('presupuestos:obtener', id),
    crear: (datos) => llamar('presupuestos:crear', datos),
    actualizar: (id, datos) => llamar('presupuestos:actualizar', id, datos),
    duplicar: (id) => llamar('presupuestos:duplicar', id),
    cambiarEstado: (id, estado) => llamar('presupuestos:cambiarEstado', id, estado),
    borrar: (id) => llamar('presupuestos:borrar', id)
  },
  ajustes: {
    leer: () => llamar('ajustes:leer'),
    guardar: (cambios) => llamar('ajustes:guardar', cambios)
  },
  // Reciben el presupuesto entero, no su id: se puede exportar uno que todavía
  // no está en la base (ver "Exportar sin guardar" en App.jsx).
  exportar: {
    excel: (presupuesto) => llamar('exportar:excel', presupuesto),
    pdf: (presupuesto) => llamar('exportar:pdf', presupuesto),
    elegirCarpeta: (actual) => llamar('exportar:elegirCarpeta', actual)
  },
  backup: {
    ahora: () => llamar('backup:ahora'),
    abrirCarpeta: () => llamar('backup:abrirCarpeta')
  }
}

contextBridge.exposeInMainWorld('api', api)
