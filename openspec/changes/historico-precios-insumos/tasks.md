# Tasks

## 1. Base de datos y modelo

- [x] 1.1 Escribir `migrations/0036_historico_precios_insumos.sql` (D1, D10) y su copia `docker/init-db/39_historico_precios_insumos.sql`. Verificar en la base de test: aplicarla dos veces sin error, que cada insumo con precio tenga exactamente una fila `MANUAL`/`APROBADO` vigente desde el primer día del mes, y que los constraints rechacen una presentación de 0 y un estado desconocido.
- [x] 1.2 Agregar el modelo `InsumoPrecio` con `precio_unitario` derivado, igual que en `Insumos`. Verificar con un test unitario de la propiedad.

## 2. Servicio de precios

- [x] 2.1 `insumo_precio_service`: `precio_vigente(insumo_id, fecha)`, `sincronizar_vigente` y `registrar_manual` (D1–D3). Verificar con tests: precio en una fecha pasada, empate por `id` con la misma fecha, filas propuestas y rechazadas ignoradas, y que una aprobación con fecha anterior no pisa un precio más nuevo.
- [x] 2.2 `proponer_desde_compra` (D5). Verificar con tests: propuesta con precio distinto (48000 vigente desde la fecha de la compra, sin tocar el insumo), sin propuesta a igual precio, descuento (2 × 50000 − 4000 → 48000), una sola pendiente por insumo (la de fecha más nueva), e insumo sin precio vigente.
- [x] 2.3 `aprobar` y `rechazar` (D7). Verificar con tests: aprobar actualiza el insumo, aprobar con correcciones, 409 sobre una fila no pendiente, 400 con fecha futura y 400 sin presentación.

## 3. API

- [x] 3.1 Dependencia `usuario_opcional` (D4). Verificar con tests: token válido devuelve el usuario; sin token o con token inválido devuelve `None` sin 401.
- [x] 3.2 Alta y edición de insumos registran el historial (D3). Verificar con tests de API: el alta crea una fila con el usuario del token, cambiar el precio agrega una fila y conserva la anterior, y cambiar solo el stock no agrega nada.
- [x] 3.3 Compras: llamar a `proponer_desde_compra` en `create_compra` y `add_detalle`, y borrar las propuestas pendientes en `delete_compra` (D5, D6). Verificar con tests de API sobre `/costos/compras`: crear la compra genera la propuesta y borrarla la elimina, pero conserva una aprobada sin vínculo.
- [x] 3.4 Endpoints `GET /costos/insumos/{id}/precios`, `GET /costos/insumos/precios-propuestos`, `POST …/precios/{id}/aprobar` y `…/rechazar`, más `precio_propuesto_pendiente` en el listado (D7, D8). Verificar con tests de API, incluida la variación porcentual y que `/precios-propuestos` no choca con `/{insumo_id}`.
- [x] 3.5 README del backend: historial, propuestas desde compras y que el precio del insumo es sin IVA. Verificar leyendo la sección.
- [x] 3.6 Correr la suite completa del backend (`pytest tests/unit -q`, una sola corrida a la vez). Verificar que no hay fallas nuevas; la de `articulos_final` ya existía.

## 4. Frontend

- [x] 4.1 Tarjeta "Historial de precios" en `InsumoEditPage` (D9). Verificar en el navegador con un insumo con al menos una fila manual y una desde compra.
- [x] 4.2 `PreciosPropuestosPage` con ruta, entrada de menú y modal de aprobación (D9). Verificar en el navegador: aprobar con una corrección de presentación cambia el precio unitario del insumo y rechazar no lo cambia.
- [x] 4.3 Badge "Precio propuesto" en `InsumosPage` (D9). Verificar en el navegador que aparece solo en el insumo con propuesta pendiente y desaparece al resolverla.
- [x] 4.4 Correr `npm run lint` y `npm run build` con Node 22. Verificar que el lint no suma problemas a la línea de base (14) y que el build pasa.

## 5. Verificación integral

- [x] 5.1 Con backend y frontend locales: cargar una compra de un insumo a un precio distinto, verificar que el precio del insumo no cambió y que aparece en "Precios propuestos"; aprobarla y verificar que el precio del insumo, su historial y el reporte Costo Materia Prima reflejan el nuevo precio.
- [x] 5.2 Correr `openspec validate historico-precios-insumos --strict` y verificar que pasa.
