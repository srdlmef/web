# Disponibilidad de las casas

## Por qué

Cada encargada de casa dice a la responsable qué días se pueden reservar. Hoy la única forma de cerrar días es crear ocupaciones ficticias. La responsable necesita marcar en un calendario qué días se pueden pedir desde la web, ir rápido con acciones por rango y corregir errores con facilidad.

## Decisiones tomadas

- **Cerrado por defecto**: en una casa que se solicita por la web solo se pueden pedir los días que la responsable ha abierto.
- **Un día = un registro** (enfoque 1). Tabla `disponibilidad (casa_id, dia)` con clave primaria compuesta y `on delete cascade` sobre la casa. Si el día está en la tabla, está abierto.

## Enfoques considerados

1. **Calendario por días** (elegido): lo que se ve es lo que hay guardado; corregir es tocar el día otra vez.
2. Rangos de fechas abiertas: corregir un día suelto obliga a partir rangos.
3. Reglas fijas más excepciones: escribe poco, pero cuesta saber por qué un día está abierto o cerrado. Va contra «cada pantalla del panel se usa sin explicación».

## Qué cambia

**Panel**
- Botón «Disponibilidad» en cada casa con «Se solicita por esta web». Lleva a `/panel/casas/[id]/disponibilidad`, una pantalla propia y no un modal, para que el calendario quepa en el móvil.
- Calendario mensual basado en `MesGrid`: tocar un día futuro lo abre o lo cierra. El editor solo muestra abierto o cerrado; las reservas se consultan en «Ocupación» (en una misma celda no caben bien los dos estados).
- Barra de acciones: `[Abrir | Cerrar] [todos los días | fines de semana | entre semana] del [fecha] al [fecha] [Aplicar]`. Fin de semana = viernes, sábado y domingo.
- Los cambios se acumulan en pantalla y se guardan con «Guardar cambios», que envía en una sola operación los días que se abren y los que se cierran. Si se sale con cambios sin guardar, se avisa.
- Los días pasados no se pueden editar.
- En la lista de casas, una etiqueta «Abierta hasta el {último día abierto}» o «Sin días abiertos», para que no se olvide abrir los meses siguientes.

**Web pública**
- Los días no abiertos cuentan como bloqueados en todos los sitios donde hoy cuentan los ocupados: `estadoDias` / `diasBloqueados` (calendario de la ficha, selector de fechas y validación en el servidor al enviar). Se añade el estado `'cerrado'` a `EstadoDia`, que se pinta como «No disponible», con su entrada en la leyenda.
- El filtro «libre en estas fechas» del listado de casas exige además que todos los días del rango estén abiertos.

## Fuera de alcance

- La disponibilidad **no** limita lo que la responsable apunta desde el panel (ocupaciones y actividades); solo limita lo que se pide desde la web.
- Cerrar un día no toca las reservas que ya existen en él.
- Nada de reglas que se repiten solas (por ejemplo, «todos los fines de semana para siempre»).

## Importación inicial

La disponibilidad de partida sale de `.import/recursos/Calendario Actividades.xlsx`, el mismo Excel que ya lee `scripts/importar.ts` para las reservas.

- Cada fila (salvo las de estado «Anulado») abre todos sus días, desde FECHA_INICIO hasta FECHA_FIN, en su casa, siempre que la casa se solicite por la web.
- En **Los Fresnos y Azuqueca**, un viernes, sábado o domingo del Excel abre su semana entera (de lunes a domingo); un día de lunes a jueves abre solo ese día. Así, un puente de viernes a martes abre su semana y el lunes y martes siguientes, pero no la semana siguiente entera salvo que su fin de semana también esté en el Excel. En **Molino Pb**, solo los días del Excel.
- Se abren tanto los **huecos** (filas sin ACTIVIDAD: disponibles y sin pedir, confirmado por la responsable) como las filas con reserva, para que el día vuelva a poderse pedir si la reserva se anula.
- Las filas de Molino Pb del 19 al 21 y del 26 al 28 de marzo de 2027 (con la nota «Semana Santa») están disponibles: se importan como cualquier hueco.
- La importación se puede repetir sin duplicar nada (inserción idempotente sobre la clave `(casa_id, dia)`).
- El Excel cubre hasta el 16/05/2027; a partir de ahí todo queda cerrado hasta que la responsable abra días.
- **Airaga** se oculta (`visible: false`), porque en el Excel no tiene huecos.

## Lo que decide quien lo construya

- Estilos de los estados nuevos, dentro del sistema visual actual («Credencial»).
- Cómo se cargan los meses en el editor (todo el rango abierto de una vez o mes a mes).
