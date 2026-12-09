# Proposal

## Why

Con las fases 1 a 4 cada componente del costo ya sale de datos reales, pero el sistema todavía no los junta en un costo de fábrica ni calcula a qué precio vender. Los reportes Precio Productos y Estimaciones arman el precio de fábrica como costo ÷ 0,70 y el precio sugerido de los locales como ese valor ÷ 0,60, con números fijos en el código. Tampoco distinguen el empaque, no consideran la merma general de la planta y, con el motor de procesos, no muestran cuánto pesa cada insumo cuando está escondido dentro de una masa.

Es la fase 5 de la propuesta de costos (https://claude.ai/artifact/ADnsjk44aLHMtizR2SLzwA, secciones 1 y 6). Depende de `mano-obra-configurable` y `cif-y-depreciacion`.

## What Changes

- **Costo de fábrica por unidad** = materia prima (con merma general) + empaque + mano de obra + CIF (que incluye la depreciación).
- **Insumos con categoría** Materia prima o Empaque (por defecto Materia prima). El empaque se suma al costo pero se informa en un renglón aparte.
- **Merma general de planta:** un porcentaje sobre la materia prima, sin el empaque, que cubre pérdidas que no están en las recetas.
- **Precios:**
  - **Precio de fábrica** = costo de fábrica × (1 + % fábrica).
  - **Precio sugerido local** = precio de fábrica × (1 + % locales), sin IVA, y también con IVA (21 %, configurable).
  - Opcionalmente, el precio con IVA se redondea hacia arriba a un múltiplo configurable.
- **Porcentajes por mes** con un valor general, que se puede sobrescribir por categoría de producto y por producto. Gana el más específico.
- La pantalla muestra que los porcentajes son markup sobre el costo y, al lado, el margen equivalente sobre el precio (50 % de markup = 33,3 % de margen).
- **Incidencia por insumo en todo el grafo:** con el motor de procesos, el detalle de costo de un producto lista cada insumo puro con su importe y su porcentaje, aunque esté varios procesos atrás, en lugar de mostrar la masa como un renglón.
- **Nuevo reporte Reportes → Precios sugeridos:** por producto, muestra:
  - materia prima, empaque, mano de obra, CIF y costo de fábrica;
  - precio de fábrica y precio sugerido local, sin y con IVA;
  - precio actual en los locales (VA y CP) y su diferencia con el sugerido.

  Resalta los productos vendidos por debajo del sugerido.
- **Estimaciones y Precio Productos** dejan los divisores fijos 0,70 y 0,60 y usan los porcentajes configurados.
- **Nueva pantalla Configuración de costos → Parámetros:** % fábrica, % locales, % merma general, % IVA y redondeo del mes, más los porcentajes por categoría y por producto.

## Capabilities

### New Capabilities
- `costos-producto`: costo de fábrica completo por producto, merma general, empaque, incidencia por insumo, porcentajes de fábrica y de locales con sus excepciones, precios sugeridos con y sin IVA y el reporte que los compara con el precio de venta.

### Modified Capabilities

## Impact

- **Backend:**
  - Migración `0039`:
    - `costos_insumos.categoria`;
    - columnas nuevas en `costos_parametros_periodo`;
    - tabla `costos_porcentaje_override`.
  - `precio_sugerido_service`.
  - Cambios en `costeo_service` (`get_cost_by_product` y `get_precio_productos`) y en `costeo_grafo_service` (desglose por insumo).
  - Endpoints `/costos/configuracion/parametros` y `/costos/precios-sugeridos`.
  - Schemas de insumo con `categoria`.
- **Frontend:**
  - `ParametrosCostosPage` y `PreciosSugeridosPage`;
  - categoría en `InsumoForm`;
  - el detalle de Costo Materia Prima con los renglones de empaque, merma y costo de fábrica;
  - Estimaciones con los precios nuevos.
- **Datos:** sin porcentajes cargados, % fábrica y % locales valen 0, y el reporte avisa "Porcentajes sin configurar".
