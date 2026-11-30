-- Catálogo inicial tomado de la demo. El usuario lo edita desde la app;
-- esto es solo para que el programa no arranque vacío la primera vez.
-- Los precios están en CENTAVOS (4500 = US$ 45,00).

INSERT INTO items (id, nombre, categoria, precio_centavos, unidad, created_at, updated_at) VALUES
  ('seed-01', 'Bafle activo JBL 15"',              'audio',      4500,  'por día',           datetime('now'), datetime('now')),
  ('seed-02', 'Subwoofer 18"',                     'audio',      6000,  'por día',           datetime('now'), datetime('now')),
  ('seed-03', 'Consola digital Behringer X32',     'audio',      12000, 'por día',           datetime('now'), datetime('now')),
  ('seed-04', 'Micrófono inalámbrico Shure SM58',  'audio',      1500,  'por día',           datetime('now'), datetime('now')),
  ('seed-05', 'Line array (par de puntos)',        'audio',      35000, 'por día',           datetime('now'), datetime('now')),
  ('seed-06', 'Cabeza móvil Beam 230',             'luces',      5500,  'por día',           datetime('now'), datetime('now')),
  ('seed-07', 'Par LED RGBW',                      'luces',      1200,  'por día',           datetime('now'), datetime('now')),
  ('seed-08', 'Consola DMX Chamsys',               'luces',      9000,  'por día',           datetime('now'), datetime('now')),
  ('seed-09', 'Máquina de humo',                   'luces',      2500,  'por día',           datetime('now'), datetime('now')),
  ('seed-10', 'Pantalla LED P3.9',                 'pantallas',  3500,  'por m² / día',      datetime('now'), datetime('now')),
  ('seed-11', 'Proyector 10.000 lúmenes',          'pantallas',  15000, 'por día',           datetime('now'), datetime('now')),
  ('seed-12', 'Video wall 55" (módulo)',           'pantallas',  8000,  'por día',           datetime('now'), datetime('now')),
  ('seed-13', 'Truss cuadrado 30cm',               'estructura', 800,   'por metro / día',   datetime('now'), datetime('now')),
  ('seed-14', 'Tarima modular',                    'estructura', 2000,  'por m² / día',      datetime('now'), datetime('now')),
  ('seed-15', 'Torre de elevación 2m',             'estructura', 4000,  'por día',           datetime('now'), datetime('now')),
  ('seed-16', 'Electro Voice EKX',                 'audio',      5000,  'por día',           datetime('now'), datetime('now')),
  ('seed-17', 'Subwoofer Electro Voice',           'audio',      6500,  'por día',           datetime('now'), datetime('now')),
  ('seed-18', 'Consola Behringer XR16',            'audio',      4000,  'por día',           datetime('now'), datetime('now')),
  ('seed-19', 'Trípode',                           'estructura', 500,   'por día',           datetime('now'), datetime('now')),
  ('seed-20', 'Soporte subwoofer',                 'estructura', 500,   'por día',           datetime('now'), datetime('now'));

INSERT INTO combos (id, nombre, descripcion, color, created_at, updated_at) VALUES
  ('combo-01', 'Setup DJ básico',    'Sonido + micrófono para eventos chicos.',        '#FF7A1A', datetime('now'), datetime('now')),
  ('combo-02', 'Show de luces chico','Cabezas móviles + PARs + máquina de humo.',      '#B98CFF', datetime('now'), datetime('now')),
  ('combo-03', 'Sonido Electro Voice','Sonido Electro Voice con consola y soportería.', '#3FA9F5', datetime('now'), datetime('now'));

INSERT INTO combo_items (combo_id, item_id, cantidad) VALUES
  ('combo-01', 'seed-01', 2), ('combo-01', 'seed-03', 1), ('combo-01', 'seed-04', 1),
  ('combo-02', 'seed-06', 2), ('combo-02', 'seed-07', 4), ('combo-02', 'seed-09', 1),
  ('combo-03', 'seed-16', 2), ('combo-03', 'seed-17', 2), ('combo-03', 'seed-18', 1),
  ('combo-03', 'seed-19', 2), ('combo-03', 'seed-20', 2);
