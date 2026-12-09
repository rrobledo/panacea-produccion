# Design

## Context

- Después de las fases 3 y 4, `get_cost_by_product` devuelve por unidad `costo_unitario_mp`, `costo_unitario_mo` y `costo_unitario_fab` (CIF), con `pendientes_costeo`. Hay dos motores:
  - el **clásico**, con recetas planas en `costos_costos`;
  - el **de procesos**, `costeo_grafo_service`, cuyo detalle muestra el semielaborado como un renglón.
- `get_precio_productos` arma:
  - `precio_sugerido = costo_total_new / 0.70`;
  - `precio_sugerido_final = precio_sugerido / 0.60`;
  - el precio actual de los locales desde `articulos_final` (VA: `idarticulo < 2000`; CP: `>= 2000`), vía `costos_productosref`.

  Esos precios de `articulos_final` son los de venta al público, con IVA.
- `costos_parametros_periodo` existe desde la fase 4, con `horas_normales_mes`.

## Goals / Non-Goals

**Goals:**
- Costo de fábrica completo, precios de fábrica y de locales configurables y un reporte comparativo.
- Desglose por insumo puro con el motor de procesos.

**Non-Goals:**
- Precios por canal además de los locales propios (mayoristas, delivery).
- Actualizar precios de venta en los locales: el reporte solo sugiere.
- Costear meses pasados o congelarlos (fase 6).
- Historial de las excepciones de porcentajes: las excepciones no tienen período. El cierre mensual de la fase 6 guarda los porcentajes aplicados a cada producto.

## Decisions

### D1. Migración `0039`

- `costos_insumos.categoria VARCHAR(20) NOT NULL DEFAULT 'MATERIA_PRIMA'`, con `CHECK IN ('MATERIA_PRIMA', 'EMPAQUE')`.
- `costos_parametros_periodo` suma columnas, todas nullable: `pct_fabrica`, `pct_locales`, `pct_merma_general`, `pct_iva`, `redondeo_precio`. Así una fila guardada solo con horas normales sigue copiando los porcentajes del mes anterior.
- `costos_porcentaje_override`:
  - `id`;
  - `categoria` o `producto_id`, exactamente uno (`CHECK`);
  - `pct_fabrica` y `pct_locales`, nullable: un null no sobrescribe;
  - `UNIQUE (categoria)` y `UNIQUE (producto_id)`.

### D2. Resolución de parámetros (`precio_sugerido_service.parametros(session, periodo)`)

- Cada campo se resuelve por separado: el valor del período, o el del último período anterior que lo tenga (`copiado`). Si no hay ninguno, el valor por defecto: fábrica 0, locales 0, merma 0, IVA 21 y sin redondeo.
- `configurado = pct_fabrica is not None and pct_locales is not None` (en algún período).
- `porcentajes_de(producto)` toma `override_producto.campo`, si no `override_categoria.campo`, si no el general.

### D3. Costo de fábrica

`get_cost_by_product` separa la materia prima por categoría de insumo:

- **Motor clásico:** suma por `d.insumo.categoria`.
- **Motor de procesos:** el desglose de D4 lleva la categoría de cada insumo.

Agrega a la respuesta:
- `costo_unitario_empaque`;
- `costo_unitario_merma` = `costo_unitario_mp` × `pct_merma_general` / 100;
- `costo_unitario_fabrica` = mp + merma + empaque + mo + fab;
- `precio_fabrica`;
- `precio_local_sugerido` y `precio_local_sugerido_iva`;
- `pct_fabrica` y `pct_locales` aplicados.

`costo_unitario_mp` pasa a ser solo materia prima, sin empaque. Los campos actuales no cambian de nombre.

Redondeo: `ceil(precio_iva / paso) × paso` si hay paso. El precio sin IVA no se redondea.

### D4. Incidencia por insumo en el grafo

`CostoArticulo` agrega `insumos: dict[int, ImporteInsumo]`, con importe por unidad de salida y categoría:

- Una línea de insumo directo suma `cantidad × precio_unitario / cantidad_buena`.
- Una línea de semielaborado toma el `insumos` del semielaborado (ya por unidad) y lo multiplica por `cantidad / cantidad_buena` del proceso actual.
- Con coproductos se aplica el mismo factor de reparto por peso que ya se usa para el importe.

`get_cost_by_product`, con el motor de procesos, arma `detalle_costo` desde `insumos`: nombre, importe por unidad, % sobre la materia prima y categoría. El detalle actual por línea (con el semielaborado como renglón) queda en `detalle_procesos`, para no perderlo.

### D5. API

- `/costos/configuracion/parametros`:
  - `GET ?periodo=`: los campos con `copiado`, más las excepciones.
  - `PUT ?periodo=`: los campos del mes.
  - `PUT /overrides`: reemplaza la lista completa de excepciones, `[{categoria | producto_id, pct_fabrica, pct_locales}]`.
- `GET /costos/precios-sugeridos`: una fila por producto habilitado e `is_producto`, con los campos de D3, `precio_va` y `precio_cp` (de `articulos_final`, como en `get_precio_productos`, con IVA), `dif_va_pct` y `dif_cp_pct` contra `precio_local_sugerido_iva`, `debajo_sugerido` y `pendientes`.
  - Calcula mano de obra, CIF y parámetros una sola vez.
  - Los productos con `lote_produccion <= 1` se incluyen igual.
- `get_precio_productos` (Estimaciones y Precio Productos):
  - `precio_sugerido` = `precio_fabrica`;
  - `precio_sugerido_final` = `precio_local_sugerido_iva`.

  Se borran los divisores 0,70 y 0,60.

### D6. Frontend

- **Configuración de costos → Parámetros** (`/configuracion-costos/parametros`):
  - selector de mes y campos del mes, con el margen equivalente al lado de cada markup: `markup / (1 + markup)`;
  - grilla de excepciones por categoría (las categorías de producto existentes) y por producto (con buscador), con alta y baja.
- **Reportes → Precios sugeridos** (`/reportes/precios-sugeridos`):
  - `DataGrid` con las columnas de D5;
  - filas por debajo del sugerido con fondo de alerta;
  - icono de pendientes con tooltip.
- `InsumoForm`: selector de categoría. `InsumosPage`: columna de categoría.
- `CostosMateriaPrimaDetailPage` suma los renglones Empaque, Merma general, Costo de fábrica, Precio de fábrica y Precio sugerido local (sin y con IVA). El detalle de insumos muestra la categoría.

## Risks / Trade-offs

- [Los precios de `articulos_final` pueden no incluir IVA en algún local.] → El reporte rotula la comparación "con IVA". Si un local carga precios sin IVA, se ve como una diferencia grande, y es un dato a corregir en el origen.
- [El desglose del grafo con coproductos depende del reparto por peso actual.] → Se reutiliza el mismo factor, y un test compara la suma del desglose con `costo_insumos`.
- [Sin porcentajes cargados, los precios sugeridos son iguales al costo.] → Pendiente "Porcentajes sin configurar" en el reporte.

## Migration Plan

1. Correr `0039`: primero en seco y después de verdad. Es aditiva, y todos los insumos quedan como Materia prima.
2. Desplegar el backend y el frontend.
3. Cargar los porcentajes del mes en **Configuración de costos → Parámetros** y marcar como Empaque los insumos que correspondan.
4. **Rollback:** volver a la versión anterior. Las columnas y tablas nuevas quedan sin uso.
