# Design

## Context

- Después de `separar-precio-insumo-del-stock`, `costos_insumos` tiene `precio` (de la presentación), `presentacion_cantidad` y el derivado `precio_unitario`. Los tres costeos leen esos campos del insumo.
- Las compras (`compras_compra` / `compras_detalle`) se crean con su detalle en `compra_service.create_compra` o se amplían con `add_detalle`. Cada línea de tipo `INSUMO` tiene `insumo_id`, `cantidad`, `precio_unitario`, `descuento` e `importe_neto` (sin IVA). Las líneas no se editan; borrar la compra las borra en cascada.
- Las rutas de `/costos` no exigen autenticación. El frontend manda igual `Authorization: Bearer <jwt>`. `panacea-compras` crea compras e insumos contra este backend sin token.
- No hay roles aplicados en producción, y el usuario eligió que cualquiera pueda aprobar.

## Goals / Non-Goals

**Goals:**
- Historial inmutable de precios por insumo, con el precio vigente en cualquier fecha.
- Las compras proponen precios y nunca los cambian solas.
- El costeo actual no cambia de comportamiento.

**Non-Goals:**
- Costear por mes con el precio de cada fecha. Es la fase de costo completo o de cierre mensual; acá solo queda disponible el servicio `precio_vigente`.
- Precios con vigencia futura y su aplicación programada.
- Restringir quién aprueba.
- Convertir unidades de compra a unidades de presentación: se asume que se compra por presentación (ver Riesgos).
- Editar o borrar filas del historial.

## Decisions

### D1. Tabla `costos_insumo_precio`; el insumo guarda una copia del precio vigente

Columnas:
- `id`
- `insumo_id` (FK, `ON DELETE CASCADE`)
- `precio`
- `presentacion_cantidad` (nullable, `> 0`)
- `vigente_desde` (date)
- `origen`: `MANUAL` / `COMPRA`
- `estado`: `PROPUESTO` / `APROBADO` / `RECHAZADO`
- `compra_detalle_id` (FK nullable, `ON DELETE SET NULL`)
- `usuario_id` (FK a `users`, nullable)
- `creado_en`
- `resuelto_en` (nullable)

Índice en `(insumo_id, estado, vigente_desde)`.

`precio_unitario` no se guarda: se deriva igual que en el insumo, para que no pueda quedar inconsistente.

`costos_insumos.precio` y `presentacion_cantidad` se mantienen como copia del precio vigente hoy. Un servicio (`insumo_precio_service.sincronizar_vigente`) los recalcula después de cada alta, aprobación o cambio manual.

*Alternativa descartada:* que el costeo lea siempre del historial. Toca los tres costeos y su SQL, y no cambia ningún resultado mientras no se costee por fecha. Queda para cuando exista el costo mensual.

### D2. Precio vigente

`precio_vigente(insumo_id, fecha)`:

```sql
estado = 'APROBADO' AND vigente_desde <= fecha
ORDER BY vigente_desde DESC, id DESC
LIMIT 1
```

`sincronizar_vigente` lo usa con la fecha de hoy. Si no hay ninguno, deja el insumo como está; solo puede pasar con datos previos a la migración.

### D3. Cambios manuales desde la API de insumos

- **POST:** crea la fila `MANUAL`/`APROBADO` con `vigente_desde = hoy`, después de resolver la presentación por defecto de la fase 1.
- **PUT:** compara el precio y la presentación resultantes con los anteriores. Si alguno cambió, crea la fila y sincroniza.

El insumo se escribe directamente, igual que hoy, y la fila nueva es la vigente. No se acepta `vigente_desde` manual en esta fase: el formulario no lo pide.

### D4. Usuario opcional

Se agrega una dependencia `usuario_opcional`:
- Si viene un `Authorization: Bearer` válido, devuelve el `User`.
- Si no viene, devuelve `None`.
- Si el token es inválido, también devuelve `None`, en lugar de 401, para no romper a clientes que mandan tokens vencidos a rutas hoy abiertas.

La usan el alta y la edición de insumos, aprobar y rechazar. Las propuestas desde compras se crean sin usuario.

### D5. Propuestas desde compras

`compra_service` llama a `insumo_precio_service.proponer_desde_compra(session, compra, filas)` después de crear las filas de detalle, tanto en `create_compra` como en `add_detalle`, y en la misma transacción.

Por cada línea con `insumo_id` y `cantidad > 0`:
- `precio = importe_neto / cantidad`, es decir, sin IVA y neto de descuento.
- Si difiere en más de $0,01 del `precio` vigente en `compra.fecha`, se registra una propuesta.
- Si el insumo no tiene precio vigente en esa fecha, siempre se propone.
- La propuesta lleva `presentacion_cantidad` = la actual del insumo (puede ser NULL) y `vigente_desde = compra.fecha`.

Unicidad de la propuesta pendiente: una por insumo.
- Si ya hay una pendiente con fecha anterior o igual, esa pasa a `RECHAZADO` (con `resuelto_en` y sin usuario) y la nueva queda pendiente.
- Si la pendiente es posterior, la nueva se registra directamente como `RECHAZADO`.

Así queda rastro de todas las compras y solo hay una propuesta para decidir.

*Alternativa descartada:* dejar varias propuestas pendientes por insumo. Obliga a quien aprueba a elegir entre facturas, y aprobar una vieja después de una nueva no tendría efecto (D2).

### D6. Borrado de compras

`delete_compra` borra las filas `PROPUESTO` cuyo `compra_detalle_id` pertenece a la compra, y después borra la compra.

Las filas `APROBADO` y `RECHAZADO` quedan: el `ON DELETE SET NULL` les quita el vínculo. Un precio aprobado no desaparece porque se anule la factura; si hay que corregirlo, se carga otro precio a mano.

### D7. Aprobar y rechazar

- `POST /costos/insumos/precios/{id}/aprobar`, con body opcional `{precio, presentacion_cantidad, vigente_desde}`:
  - Valida que la fila esté `PROPUESTO` (si no, 409).
  - Valida que la presentación resultante sea > 0 (si no, 400: una propuesta para un insumo sin presentación hay que completarla al aprobar).
  - Valida que `vigente_desde <= hoy` (si no, 400).
  - Aplica las correcciones, marca `APROBADO` con usuario y `resuelto_en`, y sincroniza el insumo.
- `POST /costos/insumos/precios/{id}/rechazar`: valida `PROPUESTO` (si no, 409) y marca `RECHAZADO` con usuario.

### D8. Endpoints de lectura

- `GET /costos/insumos/{id}/precios`: historial del insumo, ordenado por `vigente_desde DESC, id DESC`. Incluye el nombre o email del usuario y, si vino de una compra, `compra_id`, proveedor, número y fecha.
- `GET /costos/insumos/precios-propuestos`: propuestas pendientes con:
  - el insumo;
  - la compra;
  - el precio unitario vigente y el propuesto;
  - la variación porcentual del precio unitario. Si falta alguno de los dos, la variación va en null.
- `GET /costos/insumos` agrega `precio_propuesto_pendiente: bool`, con una sola consulta agregada (no una por insumo).

Las rutas fijas (`/precios-propuestos`, `/precios/{id}/…`) se declaran antes de `/{insumo_id}` en el router.

### D9. Frontend

- `InsumoEditPage` agrega una tarjeta "Historial de precios" con un `DataGrid` del historial. El estado se muestra con badge; si vino de una compra, se muestran proveedor, número y fecha de la compra, como texto: este frontend no tiene una pantalla de compras a la que enlazar (las facturas usan `ctacteprov`).
- La nueva página `PreciosPropuestosPage` (`/insumos/precios-propuestos`, en el menú Proveedores → "Precios propuestos") muestra la grilla de pendientes y dos acciones:
  - **Aprobar** abre un modal con precio, presentación y vigente desde precargados, y el precio unitario recalculado en vivo.
  - **Rechazar** pide confirmación.
- `InsumosPage` muestra un badge "Precio propuesto" junto al nombre del insumo que tiene una propuesta pendiente, con enlace a la página de propuestos.

### D10. Migración `0036`

- Crea la tabla con sus constraints e índice.
- Inserta una fila `MANUAL`/`APROBADO` por insumo con `precio IS NOT NULL` y sin filas en el historial: precio y presentación actuales, `vigente_desde = date_trunc('month', current_date)`, sin usuario.

Es idempotente: `CREATE TABLE IF NOT EXISTS` y el insert filtra con `NOT EXISTS`. Tiene una copia en `docker/init-db/39_historico_precios_insumos.sql`.

## Risks / Trade-offs

- [El precio de la línea de compra es por unidad comprada, no necesariamente por presentación. Si se compra por kilo y la presentación es de 25000 g, la propuesta saldría mal.] → La propuesta nunca se aplica sola. Al aprobar se puede corregir el precio o la presentación, y la pantalla muestra la variación porcentual, que delata un error de unidad. Una conversión automática queda para cuando las compras registren unidad.
- [El precio de compra es sin IVA; si los precios cargados a mano hasta hoy incluían IVA, la primera propuesta de cada insumo va a mostrar una baja de alrededor del 17 % (el 21 % de IVA quitado).] → Se documenta en el README que el precio del insumo es sin IVA. La variación porcentual en la pantalla lo hace visible antes de aprobar.
- [Si `panacea-compras` además actualiza el precio del insumo con un PUT al cargar una factura, el precio sigue cambiando solo.] → Ese PUT queda registrado en el historial como `MANUAL` sin usuario, con lo que al menos se ve cuándo y de dónde vino. Si aparece, se resuelve en `panacea-compras`.
- [Sin usuario cuando no viene un token.] → `usuario_id` es nullable y se muestra "—". No se exige login para no romper `/costos`.
- [`sincronizar_vigente` toma "hoy" del servidor.] → Se usa la fecha del servidor en la zona horaria de la aplicación, igual que el resto de los filtros por mes.

## Migration Plan

1. Correr `0036` en la base: primero en seco, con `BEGIN` … `ROLLBACK`, y después de verdad. Es aditiva y el backend anterior la ignora.
2. Desplegar el backend y después el frontend.
3. Rollback: volver a desplegar la versión anterior del backend; la tabla nueva queda sin uso. Si hace falta, `DROP TABLE costos_insumo_precio`.
