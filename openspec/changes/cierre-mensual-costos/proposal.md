# Proposal

## Why

Después de la fase 5, el costo de un producto se recalcula en cada consulta con los valores de hoy: si mañana se corrige un precio o un sueldo, el costo de los meses anteriores cambia y no hay manera de saber cuánto costaba un producto en octubre ni por qué cambió de un mes a otro. Para comparar meses y tomar decisiones de precio hace falta poder costear un mes con sus propios valores y congelarlo al cerrarlo.

Es la fase 6 y última de la propuesta de costos (https://claude.ai/artifact/ADnsjk44aLHMtizR2SLzwA, sección 5). Depende de las fases 2 a 5.

## What Changes

- **Costeo de cualquier mes:** el costo de un producto se puede calcular para un mes con:
  - la mano de obra, el CIF, la depreciación y los porcentajes de ese mes;
  - el precio de cada insumo vigente el último día de ese mes, o hoy si el mes está en curso;
  - la versión de cada proceso vigente en esa fecha.
- **Estado de cada mes:** abierto o cerrado. Mientras está abierto se recalcula en cada consulta.
- **Cerrar un mes** guarda una foto por producto con todos sus componentes, los precios sugeridos, los porcentajes aplicados, el desglose por insumo y los pendientes. Un mes cerrado no cambia aunque después se corrija un valor, y su configuración (mano de obra, CIF, parámetros) queda de solo lectura.
- **Reabrir un mes** es una acción explícita que descarta la foto. Queda registrado quién y cuándo lo cerró y lo reabrió.
- **Resumen mensual:** costo de fábrica de cada producto en el mes, la variación contra el mes anterior separada por componente, y la comparación del sugerido con el precio de venta actual.
- Los reportes Costo Materia Prima (detalle), Precios sugeridos y Estimaciones aceptan un mes. Un mes cerrado se muestra desde la foto, marcado como cerrado.
- **Nueva pantalla Configuración de costos → Cierre del mes:** estado, cerrar y reabrir con confirmación, y el resumen.

## Capabilities

### New Capabilities
- `costos-cierre-mensual`: costeo de un mes con sus valores vigentes, estado abierto o cerrado, foto por producto al cerrar, reapertura controlada, solo lectura de un mes cerrado y resumen con variación contra el mes anterior.

### Modified Capabilities

## Impact

- **Backend:**
  - Migración `0040`: `costos_cierre_periodo` y `costos_cierre_producto`.
  - `cierre_service`.
  - Un contexto de período que reemplaza las resoluciones de "mes en curso" de las fases 3 a 5 en `costeo_service` y `costeo_grafo_service`, más un lector de precios de insumos por fecha sobre el historial de la fase 2 y la selección de la versión de proceso por fecha.
  - Parámetro `periodo` en los endpoints de costo.
  - Endpoints de configuración que rechazan cambios en un mes cerrado (409).
- **Frontend:**
  - `CierreMesPage`;
  - selector de mes en el detalle de Costo Materia Prima, Precios sugeridos y Estimaciones;
  - las pantallas de Configuración de costos de solo lectura en un mes cerrado.
- **Limitación:** las recetas del costeo clásico (`costos_costos`) no tienen versiones, así que un mes pasado abierto se costea con la receta actual. Por eso conviene cerrar cada mes al terminarlo.
