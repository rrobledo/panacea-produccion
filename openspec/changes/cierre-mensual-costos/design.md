# Design

## Context

- **Fases 3 a 5:** `mano_obra_service.resolver(periodo)`, `cif_service.resolver(periodo)` y `precio_sugerido_service.parametros(periodo)` ya reciben un período, pero el costeo siempre les pasa el mes en curso.
- **Precios de insumos:** el costeo los lee de `costos_insumos` (la copia del vigente hoy). El historial de la fase 2 permite `precio_vigente(insumo, fecha)` para uno solo.
- **Procesos:** están versionados (`vigente_desde` / `vigente_hasta`) y `costeo_grafo_service` toma siempre `vigente_hasta IS NULL`.
- **Recetas clásicas:** `costos_costos` no tiene versiones.

## Goals / Non-Goals

**Goals:**
- Un único punto que decide los valores de un mes: el contexto de período.
- Una foto inmutable por producto al cerrar, y reapertura explícita.

**Non-Goals:**
- Versionar las recetas clásicas.
- Cerrar automáticamente a fin de mes.
- Roles para cerrar o reabrir: cualquier usuario, como en la aprobación de precios.
- Exportar el resumen a planilla: el `DataGrid` ya exporta a CSV.

## Decisions

### D1. Tablas (migración `0040`)

- `costos_cierre_periodo`:
  - `periodo` (PK)
  - `estado` (`CERRADO`; un mes sin fila está abierto)
  - `cerrado_en`, `cerrado_por`
  - `reabierto_en`, `reabierto_por`, con la última reapertura
  - `veces_reabierto`

  Al reabrir, la fila pasa a `estado = 'ABIERTO'` y conserva los datos del último cierre.
- `costos_cierre_producto`:
  - `periodo`, `producto_id` (PK compuesta)
  - `producto_nombre`, `categoria`
  - `mp`, `empaque`, `merma`, `mo`, `cif`, `costo_fabrica`
  - `precio_fabrica`, `precio_local_sugerido`, `precio_local_sugerido_iva`
  - `pct_fabrica`, `pct_locales`
  - `costo_hora_mo`, `tasa_cif_hora`
  - `detalle_insumos` (JSONB), `pendientes` (JSONB)
  - `resultado` (JSONB): la respuesta completa del costo, para que un mes cerrado devuelva las mismas claves que el cálculo en vivo
  - `motor` (`CLASICO` / `GRAFO`)

  Todo por unidad.

### D2. Contexto de período

`costeo_contexto.para(session, periodo)` devuelve un `ContextoCosteo` con:
- `periodo` y `fecha_corte`: el último día del mes, o hoy si el mes es el actual o posterior;
- `mano_obra`, `cif` y `parametros` resueltos;
- `precios`: un lector de precios de insumos.

`get_cost_by_product`, `costo_de_articulo`, `get_all_cost`, `get_precio_productos` y el endpoint de precios sugeridos reciben `contexto`. Cuando no lo reciben, construyen el del mes en curso: los resultados de hoy no cambian. Las resoluciones de "mes en curso" de las fases 3 a 5 se reemplazan por este contexto.

### D3. Precios de insumos por fecha

`PreciosInsumo.cargar(session, fecha_corte)` hace una sola consulta con `DISTINCT ON (insumo_id)` sobre `costos_insumo_precio`:

```sql
estado = 'APROBADO' AND vigente_desde <= fecha_corte
ORDER BY insumo_id, vigente_desde DESC, id DESC
```

Devuelve `precio_unitario(insumo)`. Un insumo sin historial a esa fecha usa los valores actuales del insumo. Para el mes en curso es equivalente a leer el insumo, porque la fase 2 los mantiene sincronizados.

Los costeos dejan de leer `insumo.precio_unitario` directamente: `_costo_insumo` y el diccionario `precios` del grafo usan `contexto.precios`.

### D4. Procesos por fecha

`costeo_grafo_service` filtra con:

```sql
vigente_desde <= fecha_corte AND (vigente_hasta IS NULL OR vigente_hasta > fecha_corte)
```

en lugar de `vigente_hasta IS NULL`. Para hoy da lo mismo.

### D5. Cierre (`cierre_service`)

- `estado(periodo)`.
- `cerrar(periodo, usuario)`:
  - 400 si el período es posterior al mes en curso;
  - 409 si ya está cerrado;
  - construye el contexto y calcula cada producto habilitado con `is_producto`, con el mismo código del reporte de precios sugeridos;
  - inserta las fotos y marca `CERRADO`, todo en una transacción.
- `reabrir(periodo, usuario)`: 409 si no está cerrado; borra las fotos y marca `ABIERTO`.
- Guardia `exigir_abierto(periodo)`: la usan los `PUT` de mano de obra, CIF, bienes no (los bienes no son mensuales) y parámetros. Devuelve 409 con "El mes está cerrado".
- Lectura por mes: si el período está cerrado, los endpoints de costo devuelven la foto con `cerrado: true`, con las mismas claves que el cálculo en vivo. Si no, calculan con el contexto.

### D6. Resumen

`GET /costos/cierre/{periodo}/resumen` devuelve, por producto:
- los componentes del mes y del mes anterior (de la foto si está cerrado; si no, calculados);
- la diferencia total y por componente, absoluta y en %;
- `precio_local_sugerido_iva`;
- `precio_va` y `precio_cp` actuales.

Más los totales y el estado de los dos meses.

### D7. API

- `GET /costos/cierre/{periodo}`: estado, quién y cuándo, cantidad de productos y cantidad con pendientes.
- `POST /costos/cierre/{periodo}/cerrar` y `POST …/reabrir`: usuario opcional, como en la fase 2.
- `GET /costos/cierre/{periodo}/resumen`.
- Parámetro `periodo=YYYY-MM` en:
  - `GET /costos/costos_materia_prima/{id}`;
  - `GET /costos/precios-sugeridos`;
  - `GET /costos/precio_productos`, donde ya existe `mes` para el plan, que pasa a tomar también el período: `anio` + `mes`.

### D8. Frontend

- **Configuración de costos → Cierre del mes** (`/configuracion-costos/cierre`):
  - selector de mes y estado (badge, quién y cuándo);
  - **Cerrar mes** con confirmación, que indica cuántos productos tienen pendientes;
  - **Reabrir** con confirmación, que advierte que se descarta la foto;
  - grilla del resumen con la variación por componente, coloreada.
- Un `MesSelector` compartido en los reportes Costo Materia Prima (detalle), Precios sugeridos y Estimaciones, con un badge "Mes cerrado".
- Las páginas Mano de obra, Costos de fábrica y Parámetros muestran un aviso y deshabilitan la edición cuando el mes está cerrado. Usan el mismo `GET /costos/cierre/{periodo}`.

## Risks / Trade-offs

- [Un mes pasado abierto usa las recetas clásicas actuales.] → Está documentado. Se recomienda cerrar cada mes al terminar, y la pantalla de cierre lo indica.
- [Cerrar recalcula todos los productos en un request, que puede tardar.] → Mano de obra, CIF, parámetros y precios se cargan una sola vez por contexto. Si hiciera falta, se puede pasar a una tarea en segundo plano sin cambiar la API.
- [Reabrir descarta la foto anterior.] → Queda registrado quién y cuándo reabrió y cuántas veces. Volver a cerrar genera una foto nueva con los valores corregidos, que es lo buscado al reabrir.

## Migration Plan

1. Correr `0040`: primero en seco y después de verdad. Es aditiva.
2. Desplegar el backend y el frontend.
3. Cerrar el primer mes completo con los valores ya cargados.
4. **Rollback:** volver a la versión anterior. Las tablas quedan sin uso y el costeo vuelve a ser solo del mes en curso.
