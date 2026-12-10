# Disponibilidad de las casas — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que en las casas que se solicitan por la web solo se puedan pedir los días que la responsable ha abierto, con un editor de calendario en el panel y una importación inicial desde el Excel.

**Architecture:** Tabla `disponibilidad (casa_id, dia)`: si el día está en la tabla, está abierto. Las lecturas y escrituras viven en `src/lib/disponibilidad.ts`. La web pública trata los días no abiertos como bloqueados en la ficha, en el selector, en la validación y en el filtro del listado. El panel tiene una pantalla propia con `MesGrid` en modo edición. `scripts/importar.ts` rellena la tabla desde el Excel.

**Tech Stack:** Next.js 16.5 (App Router, server actions), Drizzle + Postgres, Vitest (unit + db), Playwright, exceljs, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-10-disponibilidad-casas-design.md`

## Global Constraints

- Antes de escribir código de Next, leer la guía correspondiente en `node_modules/next/dist/docs/` (AGENTS.md).
- Trabajar en la rama `feat/disponibilidad-casas`, creada desde `main`. **Ni commit ni push sin permiso explícito de la usuaria**; al final de cada tarea, proponer el mensaje (Conventional Commits en inglés, sin trailer Co-authored-by).
- Antes de `db:migrate` o `importar`, comprobar a qué base apunta `.env.local` (puede ser Neon de producción) y confirmarlo con la usuaria.
- Sin comentarios en el código salvo que sean imprescindibles.
- Textos visibles en español. Estado nuevo: «No disponible». Mensaje de validación: `'Esas fechas incluyen días en que la casa no está disponible.'`
- Fin de semana = viernes, sábado y domingo.
- La disponibilidad solo limita las solicitudes web; `guardarOcupacion` y `guardarActividad` no cambian.

## Review Focus

1. **Servidor con datos manipulados**: `abrir`/`cerrar` con fechas mal formadas, pasadas o miles de valores. Debe rechazarse sin escribir nada (test en la Task 5).
2. **Rango del selector que cruza un día cerrado** (del viernes abierto al lunes cerrado): debe avisar con `MENSAJES.cerrado`, tanto en el cliente como en la acción del servidor (tests en las Tasks 2 y 3).
3. **`?desde=` en la URL de solicitar apuntando a un día cerrado**: no debe preseleccionarse (test en la Task 3).
4. **Importación repetida**: lanzar `importar` dos veces no duplica filas ni falla (test en la Task 6).
5. **Borrar una casa o vaciar la BD de tests**: `disponibilidad` cae en cascada (`on delete cascade`). `limpiarBD` y el `TRUNCATE` de e2e siguen funcionando (cubierto por la Task 1 y por la suite completa).

---

### Task 1: Tabla y funciones de disponibilidad

**Files:**
- Modify: `src/db/esquema.ts`
- Create: `drizzle/0003_*.sql` (con `pnpm db:generate`)
- Create: `src/lib/disponibilidad.ts`
- Modify: `tests/helpers/bd.ts`
- Test: `tests/db/disponibilidad.test.ts`

**Interfaces:**
- Produces:
  - Tabla `disponibilidad` en el esquema: `casaId: integer('casa_id').notNull().references(() => casas.id, { onDelete: 'cascade' })`, `dia: date('dia', { mode: 'string' }).notNull()`, `primaryKey({ columns: [casaId, dia] })`.
  - `diasAbiertos(casaId: number, desde: string): Promise<string[]>`: días ≥ `desde`, ordenados.
  - `guardarDisponibilidad(casaId: number, abrir: string[], cerrar: string[]): Promise<void>`: en una transacción, borra `cerrar` e inserta `abrir` con `onConflictDoNothing`.
  - `ultimosDiasAbiertos(): Promise<Record<number, string>>`: `max(dia)` por casa.
  - Helper de test `abrirDias(casaId: number, desde: string, hasta: string): Promise<void>`.

- [ ] **Step 1:** Crear la rama `feat/disponibilidad-casas` desde `main`.
- [ ] **Step 2: Tests que fallan** en `tests/db/disponibilidad.test.ts`:
  - `guardarDisponibilidad abre y cierra días`: abrir `['2027-03-05','2027-03-06','2027-03-07']`, cerrar `['2027-03-06']` → `diasAbiertos(c.id, '2027-01-01')` da `['2027-03-05','2027-03-07']`.
  - `abrir un día ya abierto no falla ni duplica`: dos veces `abrir ['2027-03-05']` → un solo día.
  - `diasAbiertos filtra por desde y por casa`: dos casas; solo salen los de la casa pedida y ≥ `desde`.
  - `ultimosDiasAbiertos da el último día por casa`: casa A con 05/03 y 20/05 → `{ [A.id]: '2027-05-20' }`; la casa B sin días no aparece.
  - `borrar la casa borra su disponibilidad`: `db.delete(casas)` → 0 filas en `disponibilidad`.
- [ ] **Step 3:** `pnpm test tests/db/disponibilidad.test.ts` → FAIL (no existe el módulo).
- [ ] **Step 4:** Añadir la tabla al esquema (con el tipo exportado `Disponibilidad`). Ejecutar `pnpm db:generate` y revisar que el SQL generado crea la tabla con PK compuesta y FK en cascada. Añadir `disponibilidad` al `TRUNCATE` de `limpiarBD` y de `e2e/sembrar.ts` (el cascade ya lo cubre, pero así queda explícito). Implementar `src/lib/disponibilidad.ts` y `abrirDias` (usa `diasEntre`).
- [ ] **Step 5:** `pnpm test tests/db/disponibilidad.test.ts` → PASS. Proponer commit `feat: add per-day house availability table`.

### Task 2: Utilidades de fechas y validación

**Files:**
- Modify: `src/lib/fechas.ts`, `src/lib/validacion.ts`
- Test: `tests/unit/fechas.test.ts`, `tests/unit/validacion.test.ts`

**Interfaces:**
- Produces:
  - `type FiltroDias = 'todos' | 'finde' | 'entre'`
  - `diasDelRango(desde: string, hasta: string, filtro: FiltroDias): string[]`. `finde` = días de la semana UTC 5, 6 y 0; `entre` = de lunes a jueves; un rango vacío (`hasta < desde`) da `[]`.
  - `rangoAbierto(desde: string, hasta: string, abiertos: Set<string>): boolean`
  - `MENSAJES.cerrado = 'Esas fechas incluyen días en que la casa no está disponible.'`
  - `validarSolicitud(d, ctx: { hoy: string; bloqueados: Set<string>; abiertos: Set<string> })`: después de comprobar `ocupado`, si `!rangoAbierto(...)` devuelve `errores.desde = MENSAJES.cerrado`.

- [ ] **Step 1: Tests que fallan:**
  - `diasDelRango('2027-03-01','2027-03-14','finde')` → `['2027-03-05','2027-03-06','2027-03-07','2027-03-12','2027-03-13','2027-03-14']`.
  - `diasDelRango('2027-03-01','2027-03-07','entre')` → `['2027-03-01','2027-03-02','2027-03-03','2027-03-04']`.
  - `diasDelRango('2027-03-02','2027-03-01','todos')` → `[]`.
  - `rangoAbierto` es true si todos los días están en el set y false si falta uno.
  - Validación: con `abiertos` que tiene 05/03–07/03, el rango 05/03–08/03 da `errores.desde === MENSAJES.cerrado`, y 05/03–07/03 es válido. Los tests que ya existen pasan a llevar `abiertos` con los días que usan.
- [ ] **Step 2:** `pnpm test tests/unit` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `pnpm test tests/unit` → PASS. `pnpm exec tsc --noEmit` mostrará errores en los usos de `validarSolicitud`; se arreglan en la Task 3. Proponer commit al terminar la Task 3.

### Task 3: Web pública — ficha y solicitud

**Files:**
- Modify: `src/components/MesGrid.tsx`, `src/app/globals.css` (junto a `.d-pend`, en los dos bloques: líneas ~146 y ~307), `src/app/casas/[slug]/page.tsx`, `src/app/casas/[slug]/solicitar/{page.tsx,FormularioSolicitud.tsx,SelectorFechas.tsx,acciones.ts}`, `e2e/sembrar.ts`
- Test: `tests/db/accion-solicitar.test.ts`, `e2e/solicitud.spec.ts`

**Interfaces:**
- Consumes: `diasAbiertos` (Task 1), `rangoAbierto` y `MENSAJES.cerrado` (Task 2).
- Produces: nuevas props de `MesGrid`: `abiertos?: Set<string>` y `editable?: boolean`.
  - Con `abiertos`, un día futuro sin estado en `dias` y que no está en `abiertos` lleva la clase `d-cerr` y el texto `'no disponible'`. Sin `editable` es un `<span>` o un `<button disabled>`, nunca un `Link`. La leyenda añade «No disponible».
  - Con `editable`, todos los días futuros son botones activos, `aria-pressed = abiertos.has(s)` y no se usa `seleccion`. Lo consume la Task 5.

- [ ] **Step 1: Tests que fallan** en `accion-solicitar.test.ts`:
  - `rango con un día cerrado → error cerrado`: `abrirDias(c.id, dia(10), dia(11))`, solicitar `dia(10)`–`dia(12)` → `errores.desde === MENSAJES.cerrado` y 0 reservas.
  - `?desde= en un día cerrado no se preselecciona`: la página `Solicitar` con `desde: dia(20)` sin abrir no pasa `desde` al formulario (mismo patrón que el test que ya existe para `desde` ocupado).
  - Los tests que ya existen hacen `abrirDias(c.id, dia(0), dia(60))` tras `crearCasa()`.
- [ ] **Step 2:** `pnpm test tests/db/accion-solicitar.test.ts` → FAIL.
- [ ] **Step 3: Implementar:**
  - `acciones.ts` pasa `abiertos: new Set(await diasAbiertos(casa.id, hoy))` a `validarSolicitud`.
  - `solicitar/page.tsx` carga `diasAbiertos` en paralelo, solo preselecciona `desde` si está abierto y pasa `abiertos: string[]` a `FormularioSolicitud`, que lo convierte en `Set` con `useMemo` y lo pasa a la validación local y a `SelectorFechas`.
  - `SelectorFechas`: en `elegir`, un día cerrado o un rango que no cumple `rangoAbierto` da el aviso `MENSAJES.cerrado`. Pasa `abiertos` a `MesGrid`.
  - Ficha `casas/[slug]/page.tsx`: si la casa es solicitable, carga `diasAbiertos(c.id, hoy)` y pasa `abiertos` a `MesGrid`.
  - CSS: `.d-cerr` y `.lg-cerr` con el mismo tratamiento apagado que `.d-pasado`, para que se lea como «no se puede».
  - `e2e/sembrar.ts` abre todos los días de `mes` en la casa E2E.
- [ ] **Step 4:** `pnpm test` → PASS. `pnpm exec tsc --noEmit` y `pnpm lint` limpios. `pnpm e2e` → PASS. Proponer commit `feat: only allow requesting open days`.

### Task 4: Filtro «libre en estas fechas» del listado

**Files:**
- Modify: `src/lib/consultas.ts` (la función `buscarCasas`, condición `libre`)
- Test: `tests/db/consultas-casas.test.ts`

- [ ] **Step 1: Test que falla:** `una casa sin todos los días abiertos no sale como libre`. La casa tiene abiertos 05/03–06/03; buscar 05/03–07/03 da 0 `solicitables`, y buscar 05/03–06/03 da 1. Los tests que ya existen con `desde`/`hasta` abren sus días con `abrirDias`.
- [ ] **Step 2:** `pnpm test tests/db/consultas-casas.test.ts` → FAIL.
- [ ] **Step 3:** Añadir a `libre` la condición `(select count(*) from disponibilidad where casa_id = casas.id and dia between desde and hasta) = diasEntre(desde, hasta).length`.
- [ ] **Step 4:** PASS. Proponer commit `feat: house search requires open days`.

### Task 5: Editor de disponibilidad en el panel

**Files:**
- Create: `src/app/panel/(privado)/casas/[id]/disponibilidad/page.tsx`, `.../EditorDisponibilidad.tsx`, `.../acciones.ts`
- Modify: `src/app/panel/(privado)/casas/page.tsx`, `src/components/IconosAccion.tsx` (añadir `ICONO.disponibilidad`, un trazo de calendario)
- Test: `tests/db/panel-disponibilidad.test.ts`

**Interfaces:**
- Consumes: `diasAbiertos`, `guardarDisponibilidad`, `ultimosDiasAbiertos` (Task 1); `diasDelRango` (Task 2); `MesGrid` con `editable` (Task 3).
- Produces: `guardarDisponibilidadAccion(_: EstadoForm, fd: FormData): Promise<EstadoForm>` con los campos `id`, `abrir` y `cerrar` (fechas separadas por comas).
  - `requireAdmin('/panel/casas')`. La casa debe existir y ser `solicitable`; si no, `{ errores: { form: 'Esta casa no existe.' } }`.
  - Cada fecha cumple `esFechaValida` y es ≥ `hoyMadrid()`, y entre las dos listas hay como mucho 1000 fechas. Si algo falla: `{ errores: { form: 'Hay fechas no válidas.' } }`, sin escribir nada.
  - Si todo va bien: `revalidatePath` de `/panel/casas`, `/casas` y `/casas/<slug>`, y devuelve `{ ok: true }`.

- [ ] **Step 1: Tests que fallan** (mocks como en `panel-casas-centros.test.ts`):
  - `sin sesión → no escribe` (lanza la redirección de `requireAdmin`).
  - `abre y cierra`: `abrir=dia(5),dia(6)` y `cerrar=` → 2 días abiertos; luego `cerrar=dia(5)` → 1.
  - `fecha pasada, mal formada o más de 1000 → error y nada escrito` (tres casos).
  - `casa no solicitable → error`.
- [ ] **Step 2:** `pnpm test tests/db/panel-disponibilidad.test.ts` → FAIL.
- [ ] **Step 3: Implementar la acción.**
- [ ] **Step 4: Implementar la página y el editor:**
  - `page.tsx` (server, `dynamic = 'force-dynamic'`): `requireAdmin`; `notFound()` si la casa no existe o no es solicitable. Pasa `casa`, `hoy` y `abiertos: string[]` al editor. Título «Disponibilidad · {nombre}» y enlace «‹ Casas».
  - `EditorDisponibilidad` (client): estado `abiertos: Set<string>` con el inicial guardado; navegación por meses como en `SelectorFechas` (sin meses pasados); `MesGrid` con `editable`; tocar un día lo cambia.
  - Barra de acciones: `select` Abrir/Cerrar, `select` «todos los días / fines de semana / entre semana», dos `input type="date"` (mínimo `hoy`) y botón «Aplicar», que usa `diasDelRango` filtrando los días ≥ `hoy`.
  - Formulario con `abrir` y `cerrar` ocultos (la diferencia frente al inicial), `useActionState` + `conAviso(avisar, …, 'Disponibilidad guardada')`. Tras guardar, el estado actual pasa a ser el inicial.
  - Contador «N cambios sin guardar» y `beforeunload` mientras haya cambios.
- [ ] **Step 5: Lista de casas:** en cada casa `solicitable`, un `EnlaceIcono` a `/panel/casas/${c.id}/disponibilidad` con la etiqueta «Disponibilidad», y una etiqueta `tag` que dice «Abierta hasta el {fmtLargo(último)}» o «Sin días abiertos» (el valor sale de `ultimosDiasAbiertos()`, y si el último día es anterior a hoy también cuenta como «Sin días abiertos»).
- [ ] **Step 6:** `pnpm test`, `tsc` y `lint` → PASS. Probar en el navegador con `pnpm dev`, en móvil y en escritorio: abrir los fines de semana de un rango, cerrar un día tocándolo, guardar y comprobar que la ficha pública lo refleja. Proponer commit `feat: availability editor in panel`.

### Task 6: Importación desde el Excel y Airaga oculta

**Files:**
- Modify: `scripts/excel.ts`, `scripts/importar.ts`, `scripts/datos/casas.ts`
- Test: `tests/unit/excel.test.ts`, `tests/db/importar.test.ts`

**Interfaces:**
- Produces:
  - `diasDisponibles(filas: FilaExcel[]): { casa: string; dia: string }[]`, con `casa` = slug. Incluye todas las filas cuyo `estado` no sea `'Anulado'` (con o sin actividad) y cuyo `lugar` sea una casa de `CASAS` con `solicitable: true`. Las filas de casas no solicitables o desconocidas se ignoran sin lanzar error.
  - `Resumen.disponibilidad: number` (días nuevos insertados), que también se imprime.

- [ ] **Step 1: Tests que fallan:**
  - Unit: una fila hueco de Azuqueca del 18/12 al 20/12 da 3 días; una fila «Anulado» da 0; una fila de Torreciudad da 0; un hueco de Molino Pb con la observación «Semana Santa» sí cuenta.
  - DB (`importar.test.ts`, con su helper `excel(filas)`): un hueco de Azuqueca más una reserva confirmada de Los Fresnos; tras `importar`, `disponibilidad` tiene esos días. Una segunda llamada da `resumen.disponibilidad === 0` y el mismo número de filas.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar. En `importar`, insertar `{ casaId, dia }` con `onConflictDoNothing` solo para casas que en la BD tengan `solicitable = true`. Poner `visible: false` a Airaga en `scripts/datos/casas.ts`.
- [ ] **Step 4:** PASS. Proponer commit `feat: import house availability from spreadsheet`.

### Task 7: Aplicar en la base de datos real

- [ ] **Step 1:** Comprobar a qué base apunta `.env.local` y confirmarlo con la usuaria.
- [ ] **Step 2:** Con su permiso: `pnpm db:migrate` y después `pnpm importar`. Revisar el resumen: los días de Los Fresnos, Azuqueca y Molino Pb deben llegar hasta el 16/05/2027.
- [ ] **Step 3:** Ocultar Airaga en esa base desde el panel (botón Ocultar), porque `importar` no actualiza casas existentes.
- [ ] **Step 4:** Comprobar en el navegador una ficha pública (huecos abiertos, resto «No disponible») y la etiqueta «Abierta hasta…» en el panel.
