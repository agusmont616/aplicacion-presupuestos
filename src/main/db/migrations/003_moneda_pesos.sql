-- La moneda por defecto pasa a ser pesos uruguayos en vez de dólares.
--
-- CONFIG_DEFAULT ya dice UYU, pero sembrarConfig() usa INSERT OR IGNORE:
-- nunca pisa una clave existente. Sin este UPDATE, las bases creadas antes
-- de este cambio se quedan con 'USD' para siempre.
--
-- El WHERE es a propósito: solo corrige las que siguen en el valor sembrado.
-- Si alguien eligió USD desde Ajustes, esa decisión se respeta.
UPDATE config
   SET valor = 'UYU', updated_at = datetime('now')
 WHERE clave = 'moneda' AND valor = 'USD';

-- Los presupuestos YA EMITIDOS no se tocan. Un presupuesto cotizado en dólares
-- sigue siendo en dólares: cambiarle la moneda dejaría el mismo número con otro
-- símbolo, o sea multiplicar la cuenta del cliente por el tipo de cambio.
--
-- La columna presupuestos.moneda sigue declarando DEFAULT 'USD' en 001_init.sql.
-- Se deja así aposta: el repo siempre manda la moneda explícita (ver
-- presupuestos.crear), así que ese default nunca se usa, y cambiarlo en SQLite
-- obliga a reconstruir la tabla entera. No vale el riesgo por un valor muerto.
