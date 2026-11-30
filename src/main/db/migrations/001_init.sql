-- ============================================================================
-- Esquema inicial
--
-- Tres reglas de diseño que permiten sincronizar contra un servidor remoto
-- más adelante sin reescribir nada:
--   1. Los id son TEXT (UUID), nunca autoincrementales. Dos PCs generando
--      "id = 5" al mismo tiempo sería un choque garantizado.
--   2. Toda tabla lleva created_at / updated_at / deleted_at.
--   3. Nunca se borra: se marca deleted_at. Sin esto no hay sync posible.
--
-- El dinero se guarda en CENTAVOS como INTEGER. Nunca REAL.
-- ============================================================================

CREATE TABLE config (
  clave       TEXT PRIMARY KEY,
  valor       TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE items (
  id              TEXT PRIMARY KEY,
  nombre          TEXT NOT NULL,
  categoria       TEXT NOT NULL,
  precio_centavos INTEGER NOT NULL DEFAULT 0,
  unidad          TEXT NOT NULL DEFAULT 'por día',
  stock           INTEGER NOT NULL DEFAULT 0,
  notas           TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  deleted_at      TEXT
);
CREATE INDEX idx_items_categoria ON items(categoria) WHERE deleted_at IS NULL;

CREATE TABLE combos (
  id          TEXT PRIMARY KEY,
  nombre      TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  color       TEXT NOT NULL DEFAULT '#FF7A1A',
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  deleted_at  TEXT
);

-- Los combos guardan REFERENCIAS a ítems, nunca una copia de sus datos:
-- si cambia el precio del bafle, el combo queda actualizado solo.
CREATE TABLE combo_items (
  combo_id  TEXT NOT NULL REFERENCES combos(id) ON DELETE CASCADE,
  item_id   TEXT NOT NULL REFERENCES items(id),
  cantidad  INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (combo_id, item_id)
);

CREATE TABLE clientes (
  id         TEXT PRIMARY KEY,
  nombre     TEXT NOT NULL,
  contacto   TEXT NOT NULL DEFAULT '',
  email      TEXT NOT NULL DEFAULT '',
  telefono   TEXT NOT NULL DEFAULT '',
  documento  TEXT NOT NULL DEFAULT '',
  notas      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE presupuestos (
  id                  TEXT PRIMARY KEY,
  numero              TEXT NOT NULL UNIQUE,
  cliente_id          TEXT REFERENCES clientes(id),
  evento_nombre       TEXT NOT NULL DEFAULT '',
  evento_fecha        TEXT NOT NULL DEFAULT '',
  estado              TEXT NOT NULL DEFAULT 'borrador',
  moneda              TEXT NOT NULL DEFAULT 'USD',
  tipo_cambio         REAL NOT NULL DEFAULT 1,
  descuento_pct       REAL NOT NULL DEFAULT 0,
  operadores_centavos INTEGER NOT NULL DEFAULT 0,
  flete_centavos      INTEGER NOT NULL DEFAULT 0,
  iva_pct             REAL NOT NULL DEFAULT 0,
  condiciones         TEXT NOT NULL DEFAULT '',
  validez_dias        INTEGER NOT NULL DEFAULT 15,
  emitido_at          TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL,
  deleted_at          TEXT
);
CREATE INDEX idx_presupuestos_cliente ON presupuestos(cliente_id);
CREATE INDEX idx_presupuestos_fecha ON presupuestos(evento_fecha);

-- Las líneas guardan una COPIA CONGELADA del ítem al momento de emitir.
-- item_id queda solo como referencia informativa: si el ítem se borra del
-- catálogo, el presupuesto viejo sigue mostrando exactamente lo que se cotizó.
CREATE TABLE presupuesto_lineas (
  id              TEXT PRIMARY KEY,
  presupuesto_id  TEXT NOT NULL REFERENCES presupuestos(id) ON DELETE CASCADE,
  item_id         TEXT,
  nombre          TEXT NOT NULL,
  categoria       TEXT NOT NULL,
  unidad          TEXT NOT NULL DEFAULT 'por día',
  precio_centavos INTEGER NOT NULL,
  cantidad        INTEGER NOT NULL DEFAULT 1,
  dias            INTEGER NOT NULL DEFAULT 1,
  orden           INTEGER NOT NULL DEFAULT 0,
  combo_nombre    TEXT,
  combo_color     TEXT
);
CREATE INDEX idx_lineas_presupuesto ON presupuesto_lineas(presupuesto_id);

-- Numeración correlativa por año: P-2026-0001, P-2026-0002...
CREATE TABLE numeracion (
  anio    INTEGER PRIMARY KEY,
  ultimo  INTEGER NOT NULL DEFAULT 0
);
