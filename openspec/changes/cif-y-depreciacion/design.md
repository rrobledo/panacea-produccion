# Design

## Context

- Después de `mano-obra-configurable` (fase 3), existe `mano_obra_service.resolver(periodo)`, que devuelve horas productivas y costo por hora.
- **Costeo clásico:**
  - `costo_fab = tiempo_produccion × COSTO_FABRICA / TOTAL_HORAS_FABRICA_MENSUAL`;
  - `lotes_mensuales = TOTAL_HORAS_FABRICA_MENSUAL / tiempo_produccion`;
  - la utilidad mensual resta `COSTO_TOTAL_FABRICA`;
  - `get_precio_productos` calcula su propio `costo_unitario_fab` con `COSTO_TOTAL_FABRICA`.
- **Costeo por procesos:** `costo_maquina = Σ minutos de máquina ÷ 60 × Maquina.tarifa_hora`.
- **Compras:** `compras_compra_detalle` tiene `item_gasto_id` (FK a `compras_item_gasto`) e `importe_neto`. `centro_costo_id` es un entero sin tabla, así que no sirve para filtrar "Fábrica".

## Goals / Non-Goals

**Goals:**
- CIF y depreciación por mes, con tasa por hora normal de mano de obra.
- Absorción en los dos motores y eliminación de todas las constantes de fábrica.

**Non-Goals:**
- Reparto por kilos o por horas de máquina: el usuario eligió horas normales de mano de obra.
- Informe de capacidad ociosa: necesita las horas reales trabajadas, que el sistema no registra hoy. Queda para cuando existan.
- Filtrar la sugerencia por centro de costo: no hay tabla de centros de costo.
- Costear meses pasados (fase 6).

## Decisions

### D1. Tablas (migración `0038`)

- `costos_cif_item`: `id`, `nombre`, `categoria` (`INMUEBLE`, `SERVICIOS`, `MANTENIMIENTO`, `LIMPIEZA`, `PERSONAL_INDIRECTO`, `HABILITACIONES`, `OTROS`), `item_gasto_id` (FK nullable), `activo`, `orden`.
- `costos_cif_valor`: `cif_item_id` (FK, cascade), `periodo`, `importe` (`>= 0`), `actualizado_en`. Clave primaria `(cif_item_id, periodo)`.
- `costos_bien`:
  - `id`, `nombre`
  - `maquina_id` (FK nullable, `UNIQUE`, `ON DELETE SET NULL`)
  - `valor_compra`, `valor_residual`, con `CHECK (valor_residual <= valor_compra)`
  - `vida_util_meses` (`> 0`)
  - `fecha_alta`, `fecha_baja` (nullable, `>= fecha_alta`)
- `costos_parametros_periodo`: `periodo` (PK, primer día del mes), `horas_normales_mes` (nullable, `> 0`). La fase 5 le agrega columnas.

La migración siembra los ítems sugeridos por la propuesta, sin importes: Alquiler, Expensas, Energía eléctrica, Gas, Agua, Internet y teléfono, Mantenimiento de máquinas, Limpieza, Control de plagas, Tasas municipales.

### D2. `cif_service.resolver(session, periodo)`

- **Ítems:** por cada ítem, el importe es:
  - la fila del período (`estimado = False`);
  - si no hay y el ítem está activo, la última anterior (`estimado = True`);
  - si tampoco hay, 0.

  `total_cif` es la suma.
- **Sugerencias:** una consulta agregada sobre las compras del mes:

  ```sql
  SUM(d.importe_neto) GROUP BY d.item_gasto_id
  WHERE c.fecha >= periodo AND c.fecha < periodo + 1 mes
  ```

  Se asigna a cada ítem con `item_gasto_id`.
- **Depreciación:** un bien deprecia en el período si:
  - `mes(fecha_alta) <= periodo`;
  - `meses_entre(mes(fecha_alta), periodo) < vida_util_meses`;
  - y no tiene baja, o `periodo <= mes(fecha_baja)`.

  Importe: `(valor_compra - valor_residual) / vida_util_meses`.
- **Horas normales:** el valor guardado o, si no hay, `mano_obra_service.resolver(periodo).horas_totales` (`horas_normales_copiadas = True`).
- **Tasa:** `tasa_hora = (total_cif + total_depreciacion) / horas_normales`, o 0 sin horas.
- `configurado = (total_cif + total_depreciacion) > 0 and horas_normales > 0`.

### D3. Uso en el costeo

- **Costeo clásico:**
  - `costo_fab = tiempo_produccion / 60 × cif.tasa_hora` (`tiempo_produccion` son minutos por lote);
  - `lotes_mensuales = int(horas_normales / (tiempo_produccion / 60))` (0 si alguno es 0);
  - `total_utilidad_mensual = prod_utilidad_mensual - (total_cif + total_depreciacion)`;
  - `utilidad_mensual` usa el mismo total.
- **Costeo por procesos:** `CostoArticulo.costo_maquina` pasa a `costo_cif = minutos_operario ÷ 60 × tasa_hora`. `_minutos_de_maquina` deja de sumar costo; se conserva solo para la carga de máquinas.
- **Respuesta de `get_cost_by_product`:**
  - `costo_unitario_fab` y `costo_lote_fab` pasan a ser el CIF;
  - se quita `costo_unitario_maquina`;
  - se agregan `tasa_cif_hora` y `horas_mo_lote`.
- `get_precio_productos` usa `cost["costo_unitario_fab"]` para `costo_unitario_fab` y `costo_unitario_fab_new`, y deja de dividir `COSTO_TOTAL_FABRICA`.
- **Pendientes:** "Costos de fábrica sin configurar" si `not cif.configurado`.

`cif_service.resolver` se calcula una vez por request y se pasa, igual que la mano de obra en la fase 3.

### D4. Máquinas

- `MaquinaCreate`/`MaquinaUpdate` siguen aceptando `tarifa_hora`, para no romper clientes, pero el servicio lo ignora: no lo guarda y lo devuelve en 0.
- `MaquinaRead` agrega `bien_id`, si hay un bien vinculado.

### D5. API

- `/costos/configuracion/cif`:
  - `GET ?periodo=`: ítems con importe, estimado y sugerido; `total_cif`; depreciación; horas normales; tasa; configurado.
  - `PUT ?periodo=`: `{importes: [{cif_item_id, importe}], horas_normales_mes}`. `horas_normales_mes: null` vuelve al valor por defecto.
  - `POST /items` y `PUT /items/{id}`: alta y edición, incluido desactivar.
- `/costos/configuracion/bienes`:
  - `GET ?periodo=`: los bienes, cada uno con `depreciacion_mes` y `meses_restantes`.
  - `POST` y `PUT /{id}`. Sin borrado: se da de baja con `fecha_baja`.

### D6. Frontend

- **Configuración de costos → Costos de fábrica** (`/configuracion-costos/cif`):
  - selector de mes;
  - grilla de ítems agrupada por categoría, con importe editable, chip "Estimado" y un botón "Usar $X de compras" cuando hay sugerencia;
  - alta y edición de ítems en un modal;
  - campo de horas normales con el valor por defecto como placeholder;
  - resumen con total CIF, depreciación (con enlace a Bienes), horas normales y tasa por hora.
- **Configuración de costos → Bienes y depreciación** (`/configuracion-costos/bienes`): grilla de bienes y modal de alta y edición con selector de máquina. Muestra la depreciación del mes elegido.
- `MaquinaForm` quita el campo Tarifa.
- `CostosMateriaPrimaDetailPage` reemplaza "Costo Máquina" por "Costo de fábrica (CIF)", que muestra `costo_unitario_fab`.

## Risks / Trade-offs

- [Al desplegar sin cargar nada, el costo de fábrica pasa de un número fijo a 0 y los productos parecen más baratos.] → Pendiente visible en los reportes. El plan de migración pide cargar al menos el mes en curso.
- [Con horas normales mal cargadas, la tasa se distorsiona.] → Por defecto se usan las horas productivas de la fase 3, y la pantalla muestra la tasa resultante antes de guardar.
- [La sugerencia de compras depende de que las compras se imputen al ítem de gasto correcto.] → Es solo una sugerencia; el importe lo confirma una persona.

## Migration Plan

1. Correr `0038`: primero en seco y después de verdad. Crea tablas y siembra ítems sin importes.
2. Desplegar el backend y el frontend.
3. Cargar en **Configuración de costos** los importes del mes en curso y los bienes principales.
4. **Rollback:** volver a la versión anterior del backend. Las tablas quedan sin uso.
