# Manual de uso

_(Borrador. Se completa con capturas cuando la interfaz esté terminada; va
impreso o en PDF para quien use la app.)_

## Armar un presupuesto

1. Entrá en **Armar presupuesto**.
2. Cargá el cliente, el nombre del evento y la fecha.
3. Agregá equipos desde el **Catálogo** con el botón `+`, o cargá varios de una
   con un **Combo**.
4. Ajustá cantidad y días en cada línea.
5. Sumá descuento, operadores o flete si corresponde.
6. **Exportar PDF** para mandarle al cliente, **Excel** para uso interno.

## Dónde se guardan los exports

En **Ajustes → Exportación** podés fijar la carpeta a la que van los PDF y los
Excel: se escribe la ruta a mano o se elige con **Examinar…**. Al exportar, el
diálogo de guardado se abre directo ahí, y siempre podés cambiar la carpeta o el
nombre del archivo antes de confirmar.

Si el campo queda vacío —o la carpeta ya no existe, por ejemplo un pendrive
desconectado— se usa **Documentos**.

## Combos

Un combo es un conjunto de equipos que se usan siempre juntos (por ejemplo el
armado de sonido para un casamiento chico). Se cargan de una sola vez.

Los combos guardan los equipos, no los precios: si actualizás la lista de
precios, los combos quedan al día solos.

## Stock

Cada equipo del catálogo tiene un campo **Disponible**: cuántas unidades tenés.
Debajo del nombre vas viendo cuántas quedan libres a medida que armás el
presupuesto (`4 de 6 libres`).

Si pedís más de las que hay, la app te avisa y **te deja seguir igual**: pintar
la línea de rojo y sumar `2 equipos sin stock suficiente` arriba del total. Es a
propósito — subalquilar lo que falta es una decisión tuya, no del programa.

Un equipo con el campo vacío no lleva la cuenta y nunca avisa nada. Sirve para
cables, fichas o lo que no valga la pena contar.

Ojo con lo que todavía **no** hace: la cuenta es sobre el presupuesto que estás
armando en pantalla, no cruza fechas contra otros presupuestos. Si el sábado ya
tenés los seis bafles comprometidos en otro evento, la app no lo sabe.

## Precios

Los precios de los presupuestos ya emitidos **no cambian** cuando actualizás el
catálogo. Cada presupuesto guarda los precios del día en que se hizo.

## Copias de seguridad

La app hace una copia automática cada vez que se abre y guarda los últimos 30
días. Están en Ajustes → Abrir carpeta de backups.

Conviene copiar esa carpeta a un pendrive o a Drive de vez en cuando.
