/**
 * Constantes compartidas entre el proceso principal y la interfaz.
 * Si un valor lo necesitan los dos lados, va acá.
 */

/** Categorías de equipamiento. El color es el que identifica al rubro en toda la app. */
export const CATEGORIAS = {
  audio: { label: 'Audio', color: '#FF7A1A' },
  luces: { label: 'Iluminación', color: '#B98CFF' },
  pantallas: { label: 'Pantallas', color: '#3FA9F5' },
  estructura: { label: 'Estructura', color: '#8FA0AE' }
}

/** Unidades de cobro habituales. El usuario puede escribir otras. */
export const UNIDADES = ['por día', 'por m² / día', 'por metro / día', 'por evento', 'por hora']

/** Estados por los que pasa un presupuesto. */
export const ESTADOS = {
  borrador: { label: 'Borrador', color: '#8B909A' },
  enviado: { label: 'Enviado', color: '#3FA9F5' },
  aprobado: { label: 'Aprobado', color: '#4CD787' },
  rechazado: { label: 'Rechazado', color: '#E5484D' }
}

export const MONEDAS = {
  USD: { simbolo: 'US$', nombre: 'Dólares' },
  UYU: { simbolo: '$', nombre: 'Pesos uruguayos' }
}

/**
 * Moneda con la que arranca todo: presupuestos nuevos y precios del catálogo.
 * ESTE es el único lugar donde se cambia. Todo lo demás la importa de acá.
 */
export const MONEDA_DEFAULT = 'UYU'

export const IVA_URUGUAY = 22

/** Valores por defecto de la tabla `config`. */
export const CONFIG_DEFAULT = {
  // Datos de ejemplo: se reemplazan desde Ajustes.
  empresa_nombre: 'Fulanito de Tal',
  empresa_rut: '',
  empresa_telefono: '09912345',
  empresa_email: 'fulanito@ejemplo.com',
  empresa_direccion: 'Calle Falsa 123 - Montevideo',
  moneda: MONEDA_DEFAULT,
  tipo_cambio: '40',
  iva_pct: '0',
  validez_dias: '15',
  condiciones:
    'Los precios no incluyen traslado fuera de la ciudad. El equipamiento se entrega y retira en horario a coordinar.',
  // Las dos filas del bloque "Términos comerciales" del Excel y el PDF. Vacías
  // no rompen nada: la fila directamente no se dibuja.
  forma_pago: 'A definir',
  datos_bancarios: '',
  // Vacío = la carpeta la resuelve la app (Documentos). Se completa desde Ajustes.
  exportar_ruta: '',
  splash_activo: '1',
  backup_activo: '1'
}
