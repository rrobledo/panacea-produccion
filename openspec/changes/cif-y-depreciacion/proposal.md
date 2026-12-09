# Proposal

## Why

Los gastos de la fábrica que no son de un producto en particular (alquiler, luz, gas, mantenimiento, limpieza) entran al costo hoy con números fijos en el código: `COSTO_FABRICA = 4.800.000` repartido por horas en el costeo clásico, y `COSTO_TOTAL_FABRICA = 15.000.000` en el reporte de precios. El costeo por procesos usa además una tarifa por hora de máquina que se carga a mano. La depreciación de hornos, amasadoras y cámaras no se considera en ningún lado.

Es la fase 4 de la propuesta de costos (https://claude.ai/artifact/ADnsjk44aLHMtizR2SLzwA, secciones 3 y 4). Depende de la fase 3, `mano-obra-configurable`, porque el reparto es por horas de mano de obra.

## What Changes

- **Ítems de costos indirectos (CIF):** listado editable con nombre, categoría, ítem de gasto de compras (opcional) y activo, y su importe por mes. Si un mes no tiene importe para un ítem activo, se toma el último conocido, marcado como estimado.
- **Sugerencia desde compras:** para cada ítem vinculado a un ítem de gasto, el sistema muestra la suma neta (sin IVA) de las compras del mes imputadas a ese ítem. Quien carga la acepta o la corrige; ninguna compra modifica un importe por sí sola.
- **Bienes:** máquinas u otros bienes con valor de compra, valor residual, vida útil en meses, fecha de alta, fecha de baja opcional y máquina vinculada opcional. La depreciación es lineal desde el mes de alta, durante la vida útil, y se corta con la baja.
- **Horas normales del mes:** la capacidad habitual de mano de obra. Por defecto son las horas productivas del mes (fase 3) y se pueden fijar a mano.
- **Tasa CIF por hora** = (total CIF + depreciación del mes) ÷ horas normales. Cada producto absorbe sus horas de mano de obra × tasa:
  - **costeo clásico:** horas de producción del lote × tasa;
  - **costeo por procesos:** minutos de operario ÷ 60 × tasa.
- **BREAKING:** el costo de máquina por tarifa manual deja de existir. La tarifa por hora de las máquinas deja de editarse y de usarse, porque el costo de las máquinas entra por su depreciación. En los reportes, "Costo Máquina" se reemplaza por "Costo de fábrica (CIF)".
- Se borran `COSTO_FABRICA`, `COSTO_TOTAL_FABRICA`, `TOTAL_EMPLEADOS` y `TOTAL_HORAS_FABRICA_MENSUAL`. Los lotes mensuales usan las horas normales, y la utilidad mensual resta el CIF y la depreciación del mes en lugar de 15.000.000.
- Dos pantallas nuevas en **Configuración de costos**:
  - **Costos de fábrica:** ítems e importes del mes, la sugerencia desde compras, el total, las horas normales y la tasa.
  - **Bienes y depreciación:** bienes y depreciación del mes.

## Capabilities

### New Capabilities
- `costos-indirectos`: ítems de CIF con importe mensual y sugerencia desde compras, bienes con depreciación lineal, horas normales, tasa CIF por hora y su absorción en el costo de cada producto.

### Modified Capabilities

## Impact

- **Backend:**
  - Migración `0038`: `costos_cif_item`, `costos_cif_valor`, `costos_bien` y `costos_parametros_periodo` (con `horas_normales_mes`, a la que la fase 5 le suma columnas).
  - `cif_service`.
  - Endpoints bajo `/costos/configuracion/cif`, `/costos/configuracion/bienes` y `/costos/configuracion/parametros`.
  - Cambios en `costeo_service` (costo de fábrica, lotes mensuales, utilidad mensual, `get_precio_productos`), en `costeo_grafo_service` (sin costo de máquina) y en el schema y la API de máquinas (`tarifa_hora` ignorada).
- **Frontend:**
  - dos páginas nuevas;
  - `MaquinaForm` sin tarifa;
  - el detalle de Costo Materia Prima con "Costo de fábrica (CIF)";
  - los reportes Precio Productos y Estimaciones con el costo de fábrica nuevo.
- **Datos:** sin ítems ni bienes cargados, el CIF es 0 y los reportes avisan "Costos de fábrica sin configurar".
