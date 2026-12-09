# Proposal

## Why

El costo de un insumo hoy se deduce de dos campos que significan cosas distintas según quién los lea. `costos_insumos.precio` es el precio de una presentación de compra (por ejemplo, una bolsa de 25.000 g), y el costeo calcula el costo por unidad como `precio / cantidad`. Pero desde `ordenes-produccion-stock` el mismo campo `cantidad` pasó a ser el stock, y los ajustes y consumos lo fueron modificando: cada movimiento cambió el costo unitario de ese insumo sin que nadie tocara su precio. Además, el costeo por grafo usa otra fórmula (`cantidad de la línea × precio`, sin dividir), así que el mismo producto da costos distintos según el motor.

Es la fase 1 de la propuesta de costos y va primero porque todas las fases siguientes (histórico de precios, mano de obra, CIF, cierre mensual) necesitan un precio por unidad confiable.

## What Changes

- Se agrega a cada insumo su **presentación** (`presentacion_cantidad`): cuántas unidades de su unidad de medida trae la presentación a la que corresponde el precio.
- El **precio unitario** (`precio_unitario = precio / presentacion_cantidad`) se expone en la API y es la única base de cálculo del costo de un insumo.
- `cantidad` queda solo como stock: deja de intervenir en cualquier cálculo de costo.
- Una migración carga la presentación de cada insumo existente a partir de su movimiento de apertura en `stock_movimientos`, que guardó la cantidad original antes de que el stock la alterara. Si no hay apertura, usa la cantidad actual.
- Los tres cálculos de costo usan el precio unitario: el costeo de materia prima (`costeo_service`), el costeo por grafo (`costeo_grafo_service`) y los reportes de producción con costo de insumos (`analytics_service`).
- **BREAKING** (resultados): el costo de los productos cambia para todo insumo cuya `cantidad` haya sido modificada por stock, y para todo producto costeado con el motor del grafo, que hoy no divide por la presentación.
- Frontend: el formulario de insumo pide la presentación y muestra el precio unitario; el listado agrega ambas columnas y rotula `cantidad` como stock.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `insumos`: el insumo pasa a tener presentación y precio unitario, y el listado, el alta y la edición los muestran y piden; `cantidad` se presenta como stock.
- `reportes-costos`: los reportes de costo calculan el costo de cada insumo con su precio unitario, con una sola fórmula en todos los motores, y señalan los insumos sin presentación.

## Impact

- **Backend** (`panacea-produccion-backend`): migración `0035`, modelo y schemas de `Insumos`, `routers/insumos.py`, `costeo_service.py`, `costeo_grafo_service.py`, `analytics_service.py`, y sus tests.
- **Frontend** (`panacea-produccion`): `InsumoForm.jsx`, `InsumosPage.jsx`.
- **API**: `GET/POST/PUT /costos/insumos` suman `presentacion_cantidad` y `precio_unitario` (solo lectura). Los clientes que no mandan `presentacion_cantidad` siguen funcionando: al crear se toma la `cantidad`, al editar se conserva la presentación.
- **Datos**: los costos reportados cambian después del despliegue; conviene revisar los insumos que la migración marque sin presentación.
- **Fuera de este repo**: el backend Django viejo (`panacea-backend`) y `panacea-ai` leen `precio / cantidad` de la misma tabla y no se tocan en este cambio.
