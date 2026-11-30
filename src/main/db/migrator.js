/**
 * Aplica los archivos .sql de ./migrations en orden, una sola vez cada uno.
 *
 * Para cambiar el esquema NUNCA se edita una migración ya aplicada: se agrega
 * un archivo nuevo (003_..., 004_...). Así la base de la PC del cliente se
 * actualiza sola al instalar una versión nueva de la app, sin perder datos.
 *
 * El .sql se INCRUSTA en el bundle, no se lee del disco: el proceso principal
 * se empaqueta en un único out/main/index.js y la carpeta migrations/ no viaja
 * con él (electron-builder solo copia out/). Leerla en runtime funcionaba
 * ejecutando desde el código fuente y fallaba en cuanto se empaquetaba.
 * Agregar una migración sigue siendo lo mismo: tirar el archivo en migrations/.
 */

import { getDb, ahora } from './connection.js'
import { CONFIG_DEFAULT } from '../../shared/constantes.js'

/** { './migrations/001_init.sql': '-- ...sql como texto' } — resuelto al compilar. */
const MIGRACIONES = import.meta.glob('./migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true
})

export function migrar() {
  const db = getDb()

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      nombre     TEXT PRIMARY KEY,
      aplicada_at TEXT NOT NULL
    )
  `)

  const aplicadas = new Set(
    db.prepare('SELECT nombre FROM schema_migrations').all().map((r) => r.nombre)
  )

  // Se guarda solo el nombre del archivo, sin la ruta: así los nombres ya
  // anotados en schema_migrations siguen coincidiendo.
  const archivos = Object.entries(MIGRACIONES)
    .map(([ruta, sql]) => [ruta.split('/').pop(), sql])
    .sort(([a], [b]) => a.localeCompare(b))

  for (const [archivo, sql] of archivos) {
    if (aplicadas.has(archivo)) continue

    // Cada migración es atómica: o se aplica entera o no se aplica.
    db.transaction(() => {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (nombre, aplicada_at) VALUES (?, ?)').run(
        archivo,
        ahora()
      )
    })()

    console.log(`[db] migración aplicada: ${archivo}`)
  }

  sembrarConfig()
}

/** Inserta las claves de configuración que falten, sin pisar las que el usuario ya cambió. */
function sembrarConfig() {
  const db = getDb()
  const insertar = db.prepare(
    'INSERT OR IGNORE INTO config (clave, valor, updated_at) VALUES (?, ?, ?)'
  )
  db.transaction(() => {
    for (const [clave, valor] of Object.entries(CONFIG_DEFAULT)) {
      insertar.run(clave, String(valor), ahora())
    }
  })()
}
