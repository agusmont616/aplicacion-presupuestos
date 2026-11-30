# Decisiones técnicas

Por qué el proyecto está armado así. Sirve para no volver a discutir lo mismo
dentro de seis meses, y para explicárselo al cliente si pregunta.

---

## Electron y no Tauri

Tauri genera instaladores de ~10 MB contra los ~150 MB de Electron, y usa menos
memoria. Pero el backend de Tauri se escribe en Rust.

Para este proyecto la app se instala a mano en dos o tres PCs de oficina, donde
el peso del instalador no le importa a nadie. Sumar Rust a un proyecto donde
JavaScript ya es terreno nuevo cambia un problema chico por uno grande.

Electron además trae Chromium adentro, y de ahí sale el PDF gratis (ver abajo).

## El dinero se guarda en centavos, como entero

`0.1 + 0.2` en JavaScript da `0.30000000000000004`. En una app de presupuestos
eso termina en un total que no cierra por un peso y en una llamada del cliente.

Todos los importes son enteros de centavos. Se divide por 100 únicamente al
mostrar. Toda la matemática vive en `src/shared/calculos.js`, en funciones puras,
y está cubierta por tests que corren sin levantar Electron.

## Las líneas de presupuesto congelan el precio

Este es el error más grave que tenía el prototipo: cada línea buscaba el ítem en
el catálogo para sacar el precio. Si en marzo subís el precio del bafle, todos
los presupuestos de enero cambian de total solos.

Ahora cada línea guarda su propia copia del nombre, la unidad y el precio al
momento de emitirse. Un presupuesto es un documento histórico: dice lo que se le
cotizó al cliente ese día, para siempre.

Los **combos** funcionan al revés a propósito: guardan solo referencias a ítems,
así se actualizan solos cuando cambia la lista de precios. Un combo es una
plantilla; un presupuesto es un documento.

## Tres reglas para poder sincronizar entre PCs más adelante

Aunque hoy la base es local, el esquema ya está preparado:

1. **Los `id` son UUID de texto, no autoincrementales.** Dos PCs generando
   `id = 5` al mismo tiempo sería un choque garantizado.
2. **Toda tabla lleva `created_at`, `updated_at` y `deleted_at`.**
3. **Nunca se borra: se marca `deleted_at`.** Un `DELETE` real no se puede
   propagar a la otra PC; una marca de borrado sí.

Nada de esto cuesta trabajo extra hoy y es imposible de agregar después sin
migrar todos los datos.

## Cómo compartir la base entre varias PCs, el día que haga falta

Un único archivo sabe dónde vive la base: `src/main/db/connection.js`. El resto
de la app llama funciones de los repos y no tiene idea de si los datos están
en un archivo local o en un servidor.

Para pasar a multi-PC se reemplaza `better-sqlite3` por `@libsql/client`
apuntando a Turso, que mantiene una copia local sincronizada contra el servidor:
cada PC sigue leyendo rápido y funcionando sin internet, y sincroniza cuando
hay conexión. El resto de la app no se entera.

El plan gratuito de Turso alcanza de sobra para esta escala.

**Lo que nunca hay que hacer:** poner el `.db` en Drive o en una carpeta de red
compartida. SQLite bloquea a nivel de archivo; esos servicios sincronizan
copiando el archivo entero. Es la forma clásica de perder todos los datos.

## El PDF no usa ninguna librería

Electron trae Chromium adentro. `webContents.printToPDF()` sobre una plantilla
HTML da el mismo resultado que "Imprimir a PDF" del navegador, con control total
del diseño vía CSS. Cero dependencias, cero peso, cero costo.

La plantilla está en `src/main/services/pdf.js`, es HTML común y se edita como
una página web.

## Excel con ExcelJS, no SheetJS

El prototipo usaba SheetJS, que exporta bien pero no da formato. ExcelJS permite
colores, bordes, anchos de columna y formato de moneda. El Excel es el archivo de
trabajo interno; al cliente se le manda el PDF.

## Las fuentes van autoalojadas

El prototipo las cargaba de Google Fonts por URL. En una app de escritorio que
puede estar sin internet, eso hace que la tipografía se rompa justo cuando el
cliente está mirando por encima del hombro. Los `.woff2` van en el proyecto
(ver `src/renderer/src/assets/fonts/README.md`). Las tres son licencia SIL Open
Font: se pueden distribuir dentro de una app comercial sin pagar nada.

## El splash es una ventana aparte con HTML plano

Si el splash fuera un componente de React, no aparecería hasta que React
terminara de cargar, que es justo lo que se quiere tapar. Al ser una ventana
separada con HTML + SVG + CSS puro, se dibuja en unos 50 ms.

Dura 1,4 segundos como mínimo y se puede apagar desde Ajustes. Una animación que
se ve cuatro veces por día es linda; cuarenta veces por día es un estorbo.

## Migraciones numeradas, nunca editadas

`src/main/db/migrations/` se aplica en orden, una sola vez cada archivo. Para
cambiar el esquema se agrega `003_...sql`, nunca se edita una migración ya
aplicada. Así la base en la PC del cliente se actualiza sola al instalar una
versión nueva, sin perder datos.
