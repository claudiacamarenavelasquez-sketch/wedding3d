# Wedding 3D · Asientos en Google Sheets

El mismo `index.html` funciona en modo local al abrirlo como HTML y en modo compartido al servirlo desde la app web de Google Apps Script. En el modo compartido, la hoja es la fuente de las asignaciones. Usa **Actualizar desde Sheets** para ver los cambios de otro dispositivo.

## Activar el modo compartido

1. En https://script.google.com/ crea un proyecto independiente con la cuenta personal propietaria de la hoja. Copia `apps-script/Code.gs` a `Code.gs` y el contenido de `index.html` a un archivo HTML llamado `Index`. Activa la opción para mostrar `appsscript.json` en la configuración y copia el manifiesto de este repositorio. Debe aparecer **Google Sheets API** como servicio. Con un proyecto de Google Cloud estándar, habilita también la API en Cloud Console.
2. En **Configuración del proyecto → Propiedades de secuencia de comandos**, define `SPREADSHEET_ID` con el ID de la hoja de asientos (la parte entre `/d/` y `/edit`), y `EDITOR_EMAILS` con los correos autorizados separados por comas. Empieza con el correo de la cuenta propietaria.
3. Publica como **Aplicación web**, ejecutada como **Usuario que accede a la aplicación web**, con acceso para usuarios con una cuenta de Google. La lista del paso anterior restringe el render y sus operaciones. Si solo usará la app quien la despliega, selecciona **Solo yo**. Abre la URL `/exec` e inicia sesión para autorizar. Para habilitar a otra persona, agrégala explícitamente a la lista y comparte la hoja con esa cuenta como editora. Mantén **Acceso general → Restringido**. Trabaja desde el render y usa la hoja para consulta, ya que las ediciones manuales pueden saltarse el bloqueo y el respaldo.
4. Exporta **Guardar JSON** desde el render anterior, en cada navegador y dirección donde haya asignaciones. En la URL `/exec`, usa **Migrar asignaciones existentes (JSON)**. La importación conserva IDs, omite los nombres iguales que ya están guardados y se detiene si encuentra un asiento ocupado con otro nombre o un nombre duplicado. Revisa cualquier discrepancia antes de resolverla desde el render.
5. Para probar la conexión, abre dos sesiones autorizadas, guarda un nombre temporal en un asiento libre y confirma que aparece en Sheets y al actualizar la segunda sesión. Intenta guardar desde una sesión que aún tenga la versión anterior y confirma que se pide revisar el cambio. Libera el asiento y confirma que se agregó un respaldo. Prueba el acceso desde una cuenta fuera de la lista.

## Conflictos y respaldos

Cada guardado comprueba la versión de la distribución bajo un bloqueo del proyecto. Si la versión cambió aunque fuera en otro asiento, vuelve a cargar la hoja y pide revisar el nombre antes de reintentar. Una única operación de la API de Sheets guarda el cambio y una copia JSON del estado anterior en **Respaldos**. Conserva además exportaciones JSON o CSV en una ubicación privada como copias independientes. Para recuperar un estado completo, revisa primero las diferencias y usa el historial de versiones de Google Sheets durante una pausa de edición, o recupera asignaciones individuales desde el render consultando el JSON del respaldo.

GitHub conserva el código. Para publicar una actualización del render compartido, copia el HTML actualizado a Apps Script y crea una nueva versión de la implementación existente. La URL de GitHub o una copia estática del HTML sigue operando en modo local.


## Lounge Box 1 y 2 (actualización 11 de diciembre de 2026)

La pestaña `Asientos` del archivo privado **Wedding List** incluye ahora 200 cupos asignables: 144 en mesas curvas (`M1`–`M6`), 24 en mesas altas (`A1`–`A4`) y 32 en las dos zonas lounge (`L1` y `L2`, 16 cada una). Se copiaron los nombres de la pestaña `Hoja 5`, se dejó sin nombre cada acompañante no identificado y se agregó una referencia en la columna H. Las posiciones de lounge son **cupos conceptuales** y no certifican 16 sillas físicas por lounge.

No subir los nombres ni exportaciones del Google Sheet a GitHub (repositorio público). La pestaña privada `Asientos` es la fuente de verdad. Se mantienen las repeticiones preexistentes de nombre hasta que los organizadores las revisen.
