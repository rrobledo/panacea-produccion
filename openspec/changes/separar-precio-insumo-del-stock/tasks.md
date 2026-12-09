# Tasks

Backend: `../panacea-produccion-backend`. Frontend: este repo.

## 1. Migración y modelo (backend)

- [x] 1.1 Escribir `migrations/0035_presentacion_insumos.sql`: agrega `presentacion_cantidad DOUBLE PRECISION NULL` con `CHECK (presentacion_cantidad > 0)`, la completa según design D3 (primera `Apertura`, después `cantidad`, si no `NULL`) y termina con los dos `SELECT` de revisión (sin presentación; presentación distinta de `cantidad`). Header con los comandos de ensayo y de aplicación, como las migraciones anteriores. Verificar corriéndola dos veces en la base de tests dentro de `BEGIN; … ROLLBACK;` sin errores.
- [x] 1.2 Copiar la parte de esquema a `docker/init-db/38_presentacion_insumos.sql` para que la base de tests la tenga. Verificar recreando el contenedor de la base de tests y comprobando que la columna existe.
- [x] 1.3 Agregar `presentacion_cantidad` al modelo `Insumos` y la propiedad `precio_unitario` (`precio / presentacion_cantidad`, `None` si no hay presentación). Verificar con un test unitario de la propiedad: 45000 / 25000 = 1,8 y `None` sin presentación.

## 2. API de insumos (backend)

- [x] 2.1 Schemas: `InsumoRead` con `presentacion_cantidad` y `precio_unitario`; `InsumoCreate` la acepta (> 0) y, si falta, usa `cantidad` cuando es > 0; `InsumoUpdate` la acepta opcional (si no viene, se conserva). Verificar con tests de API: alta con presentación, sin ella (toma `cantidad`) y con 0 (rechazada), edición con y sin presentación, y que cambiar `cantidad` no cambia `precio_unitario`.
- [x] 2.2 Actualizar en el README la descripción de `/costos/insumos` (campos nuevos y que `cantidad` es solo stock). Verificar leyendo la sección.

## 3. Costeo con precio unitario (backend)

- [x] 3.1 `costeo_service`: el costo de cada insumo es `cantidad_receta × lotes × precio_unitario`; si falta la presentación, costo 0 y el insumo se suma a `pendientes_costeo`; se elimina el `costo_individual: 1` inventado. Verificar con tests: el ejemplo del spec (6000 GR × 1,8 = 10800), un insumo sin presentación, y que modificar `cantidad` no cambia el costo.
- [x] 3.2 `costeo_grafo_service`: usar `precio_unitario` para las entradas de insumo; si falta, costo 0 y pendiente. Verificar con un test en el que el mismo producto da el mismo costo de materia prima con el motor clásico y con el del grafo, y ajustar los tests existentes del grafo que asumían `cantidad × precio`.
- [x] 3.3 `analytics_service`: reemplazar `/ ci.cantidad * ci.precio` por `* COALESCE(ci.precio / NULLIF(ci.presentacion_cantidad, 0), 0)` en las dos consultas. Verificar con un test del reporte de Producción que el costo planeado y el usado salen del precio unitario.
- [x] 3.4 Buscar en `app/` cualquier otra cuenta con `insumo.precio` o `insumo.cantidad` (`grep -rn "precio\|\.cantidad" app/services app/routers`) y confirmar que no queda ninguna que use `cantidad` para costear. Verificar dejando el resultado del grep en la descripción del commit.
- [x] 3.5 Correr la suite completa del backend (`pytest tests/unit -q`, una sola corrida a la vez) y verificar que pasa.

## 4. Frontend

- [x] 4.1 `InsumoForm.jsx`: campo Presentación obligatorio y mayor que cero junto a Unidad de medida; `cantidad` rotulada como Stock; Precio unitario de solo lectura, recalculado en vivo. Verificar en el navegador: alta y edición guardan la presentación, el precio unitario se actualiza al escribir y el formulario rechaza una presentación de 0.
- [x] 4.2 `InsumosPage.jsx`: columnas Presentación, Precio, Precio unitario y Stock; el precio unitario faltante se muestra como tal. Verificar en el navegador con un insumo con presentación y uno sin ella.
- [x] 4.3 Correr `npm run lint` y `npm run build` con Node 22 y verificar que el lint no suma problemas a la línea de base (14) y que el build pasa.

## 5. Integración

- [x] 5.1 Con backend y frontend locales, crear un insumo de Presentación 25000 GR a $45000, usarlo en un producto con 6000 GR y verificar que el reporte Costo Materia Prima muestra $10800 para ese insumo.
- [x] 5.2 Correr `openspec validate separar-precio-insumo-del-stock --strict` y verificar que pasa.

## Workflow follow-up

- Antes de desplegar: ensayar `0035` contra la base real en un rollback y revisar las dos listas que imprime.
- Aplicar `0035`, desplegar el backend y después el frontend (design, Migration Plan).
- Archivar el cambio una vez desplegado.
