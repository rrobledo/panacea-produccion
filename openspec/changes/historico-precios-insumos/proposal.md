# Proposal

## Why

Hoy un insumo tiene un solo precio: cada cambio pisa el anterior y no queda registro de cuándo cambió, cuánto, ni quién lo cambió. Eso impide reconstruir el costo de un mes pasado y hace imposible saber de dónde salió un precio que "cambió solo". Además, el precio que trae cada factura de compra no se aprovecha: o se ignora o alguien lo copia a mano.

Es la fase 2 de la propuesta de costos (https://claude.ai/artifact/ADnsjk44aLHMtizR2SLzwA, sección 5). Va ahora porque la fase 1 (`separar-precio-insumo-del-stock`) ya separó precio, presentación y stock, y las fases siguientes (costo mensual y cierre) necesitan saber qué precio estaba vigente en cada fecha.

## What Changes

- Nueva tabla de historial de precios de insumos: una fila por cada precio, con precio de la presentación, presentación, fecha de vigencia, origen (manual o compra), estado (propuesto, aprobado, rechazado), usuario y, si vino de una compra, la línea de compra.
- El precio vigente de un insumo en una fecha es el del último precio aprobado con vigencia anterior o igual a esa fecha. `precio` y `presentacion_cantidad` del insumo pasan a ser una copia del precio vigente hoy, que el sistema mantiene al aprobar; el costeo sigue leyéndolos como hasta ahora.
- Dar de alta un insumo o cambiarle el precio o la presentación a mano registra una fila aprobada en el historial, con el usuario que lo hizo.
- Cargar una compra con una línea de insumo cuyo precio difiere del vigente **propone** un precio nuevo (sin IVA, neto de descuento, con la fecha de la compra), que queda pendiente. Ninguna compra cambia el precio de un insumo por sí sola.
- Cualquier usuario puede aprobar una propuesta (opcionalmente corrigiendo precio, presentación o fecha) o rechazarla. Una propuesta nueva para el mismo insumo reemplaza a la pendiente anterior. Borrar la compra borra su propuesta pendiente.
- Frontend: historial de precios en la edición del insumo, pantalla "Precios propuestos" para aprobar o rechazar, y aviso en el listado de insumos que tienen una propuesta pendiente.
- Migración `0036`: crea el historial y le carga a cada insumo existente una fila aprobada con su precio y presentación actuales, vigente desde el primer día del mes en curso.

## Capabilities

### New Capabilities
- `insumos-precios`: historial de precios de cada insumo con fecha de vigencia, precio vigente en una fecha, propuestas de precio desde compras y su aprobación o rechazo.

### Modified Capabilities

## Impact

- Backend (`../panacea-produccion-backend`):
  - Modelo y migración nuevos (`0036`, más su copia en `docker/init-db/`).
  - Servicio de precios de insumos.
  - Endpoints nuevos bajo `/costos/insumos`.
  - Cambios en el alta y edición de insumos (`app/routers/insumos.py`) y en el alta y borrado de compras (`app/services/compra_service.py`).
  - Un helper que lee el usuario del JWT si viene, sin exigirlo: las rutas de `/costos` no requieren login, y `panacea-compras` no manda token.
- Frontend: `InsumoEditPage`, `InsumosPage`, nueva página de precios propuestos, ruta y entrada de menú.
- `panacea-compras` sigue funcionando sin cambios: sus compras pasan a generar propuestas en vez de no hacer nada con el precio.
- El costeo (`costeo_service`, `costeo_grafo_service`, `analytics_service`) no cambia: sigue usando el precio vigente hoy. El costo por mes con el precio de cada fecha es de una fase posterior.
