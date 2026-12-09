# Design

## Context

`costos_insumos` tiene `cantidad` y `precio`. Ver proposal.md (Why) para el problema. Lo que condiciona el diseño:

- **Tres lugares calculan el costo de un insumo, con fórmulas distintas.** `costeo_service.get_cost_by_product` (motor clásico) usa `precio / cantidad × cantidad_receta × lotes`. `costeo_grafo_service.costo_de_articulo` (motor del grafo, detrás de `MOTOR_GRAFO`) usa `cantidad_linea × precio`, sin dividir. `analytics_service` (reporte de Producción) usa `/ ci.cantidad * ci.precio` en SQL.
- **La presentación original está guardada.** La migración `0023` insertó un `AJUSTE` con referencia `Apertura` por cada insumo, con su `cantidad` de ese momento, cuando `cantidad` todavía era solo la presentación. Los insumos creados después registran la misma apertura al darse de alta (`stock_service.registrar_apertura`). Los ajustes y consumos posteriores modificaron `cantidad`, pero no esa fila.
- **Desde el último cambio, nada modifica `cantidad` de forma automática**: solo se edita a mano. El ajuste de stock y el consumo al iniciar órdenes ya no existen.
- **Otros consumidores de la tabla**: el backend Django (`panacea-backend`) y `panacea-ai` leen `precio / cantidad` directamente.

## Goals / Non-Goals

**Goals:**
- Un único precio por unidad, independiente del stock, usado por los tres cálculos.
- Recuperar la presentación correcta de los insumos existentes sin carga manual.

**Non-Goals:**
- Histórico de precios: es la fase 2. Este cambio no guarda versiones del precio.
- Conversión de unidades entre la línea de receta o proceso y el insumo (por ejemplo, una línea en GR contra un insumo en KG). Se mantiene el supuesto actual: la cantidad de la línea está en la unidad de medida del insumo.
- Cambiar el backend Django o `panacea-ai`.
- Volver a dar significado operativo al stock (`cantidad`); queda como un número editable a mano.

## Decisions

### D1. Guardar la presentación, derivar el precio unitario

Se agrega `presentacion_cantidad DOUBLE PRECISION NULL` con `CHECK (presentacion_cantidad > 0)`. El precio unitario se calcula al leer: una propiedad del modelo para Python y `precio / NULLIF(presentacion_cantidad, 0)` en SQL.

*Alternativa descartada:* guardar `precio_unitario` como columna. Duplica un dato derivado y abre la puerta a que precio, presentación y precio unitario no coincidan.

### D2. `precio` sigue siendo el precio de la presentación

Se mantiene `precio` con su significado actual (lo que cuesta la bolsa, la caja o el bidón), porque es el número que aparece en la factura y el que la gente carga. La fase 2 va a guardar en el histórico precio y presentación juntos.

*Alternativa descartada:* convertir `precio` en precio por unidad. Obligaría a recalcular todos los precios cargados y a cargar números como 1,8 $/g, fáciles de equivocar.

### D3. Presentación inicial desde la apertura

La migración `0035` completa `presentacion_cantidad` con:

1. La cantidad del primer movimiento `AJUSTE` con referencia `Apertura` del insumo (por fecha y luego por id), si es mayor que cero.
2. Si no hay, la `cantidad` actual, si es mayor que cero.
3. Si tampoco, queda `NULL`.

Al final la migración lista dos grupos para revisar a mano: los insumos sin presentación y los insumos cuya presentación difiere de su `cantidad` actual, que son los que el stock había alterado.

*Alternativa descartada:* copiar la `cantidad` actual para todos. Consolidaría el error que este cambio viene a corregir.

### D4. Insumo sin presentación: costo cero y pendiente

Los tres cálculos tratan un precio unitario `NULL` como cero y lo informan como pendiente, en lugar de fallar o dividir por cero. El motor del grafo ya tiene una lista `pendientes`; el motor clásico la expone en el campo `pendientes_costeo` que ya devuelve, y el SQL de `analytics_service` usa `COALESCE(..., 0)`.

Hoy el motor clásico devuelve `costo_individual: 1` cuando no puede dividir. Ese valor inventado desaparece.

### D5. API

- `InsumoRead` suma `presentacion_cantidad` y `precio_unitario`, este último solo de lectura.
- `InsumoCreate` acepta `presentacion_cantidad` (> 0 si viene). Si no viene, se usa `cantidad` cuando es > 0, con la misma regla que la migración (D3): para un cliente viejo, `cantidad` es la presentación. Así `panacea-compras`, que también da de alta insumos contra este backend y no manda el campo, sigue funcionando. El formulario de este repo la pide igual como obligatoria.
- `InsumoUpdate` acepta `presentacion_cantidad` opcional, con el mismo criterio que `cantidad`: si no viene, se conserva. Así no se rompe ningún cliente que todavía no lo manda.

### D6. Frontend

En el formulario, la presentación va junto a la unidad de medida y al precio, y el precio unitario se recalcula en vivo mientras se escribe, como ayuda para detectar errores de carga. `cantidad` se rotula como **Stock**. El listado muestra Presentación, Precio, Precio unitario y Stock.

## Risks / Trade-offs

- **[Riesgo] Los costos de los productos cambian de un día para el otro.** Es el objetivo, pero puede confundir. → La lista de insumos con presentación distinta de su cantidad que produce la migración explica la mayoría de los cambios; revisarla antes de desplegar.
- **[Riesgo] Una apertura puede no ser la presentación real**, por ejemplo si alguien creó el insumo cargando su stock en lugar de la presentación. → Se revisa con la misma lista; la presentación se puede corregir desde el formulario.
- **[Trade-off] El motor del grafo cambia más que el clásico**: hoy no divide por nada, así que sus costos de materia prima bajan en un factor igual a la presentación. Ese motor está detrás de `MOTOR_GRAFO`, apagado por defecto.
- **[Riesgo] Django y `panacea-ai` siguen usando `precio / cantidad`.** Como `cantidad` ya solo cambia a mano, siguen dando lo mismo que hoy, que para los insumos alterados por el stock ya está mal. → Queda anotado en el proposal; se corrige si esos sistemas siguen en uso.

## Migration Plan

1. Ensayar `0035` en un rollback (`BEGIN; … ROLLBACK;`, como indica el README) contra la base real y revisar las dos listas que imprime.
2. Aplicarla con `psql -1`.
3. Desplegar el backend. Es compatible con el frontend actual: la presentación es opcional al editar.
4. Desplegar el frontend.

**Rollback:** la columna es aditiva. Basta con revertir el código; la columna puede quedar o borrarse con `ALTER TABLE costos_insumos DROP COLUMN presentacion_cantidad`.
