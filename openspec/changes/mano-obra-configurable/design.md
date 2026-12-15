# Design

## Context

- **Costeo clásico** (`costeo_service.get_cost_by_product`, el que corre en producción porque `MOTOR_GRAFO` está en `false` por defecto): `costo_mo = prod.tiempo_produccion × liquidacion["costo_hora"]`. La liquidación sale de `calcular_liquidacion(SUELDO_BRUTO=1.000.000, ART 5 %)`, y `costo_hora` divide el costo empresa por 220 horas (44 × 5). `tiempo_produccion` son horas por lote.
- **Costeo por procesos** (`costeo_grafo_service.costo_de_articulo`): la mano de obra es la suma de los minutos de las operaciones con `requiere_operario` más los minutos directos de la línea, × `CentroTrabajo.tarifa_hora` del responsable del proceso. Esa tarifa se carga a mano en `CentrosTrabajoPage`.
- `TOTAL_EMPLEADOS` y `TOTAL_HORAS_FABRICA_MENSUAL` también alimentan `lotes_mensuales` y el costo de fábrica clásico (`COSTO_FABRICA / TOTAL_HORAS_FABRICA_MENSUAL`). Eso es de la fase 4.
- No hay sección de configuración en el menú.

## Goals / Non-Goals

**Goals:**
- Un costo por hora de la planta por mes, calculado desde valores editables.
- Que los dos motores de costeo usen ese costo por hora.

**Non-Goals:**
- Sueldo por persona o costo por hora por centro: la tabla de personal deja lugar (`centro_trabajo_id`) pero no se usa.
- Costear un mes pasado con sus valores: se usa el mes en curso. El costo por mes es de la fase 6.
- Reemplazar `lotes_mensuales` y el costo de fábrica clásico (fase 4).
- Liquidación de sueldos: `calcular_liquidacion` queda solo para el valor por defecto de las cargas.

## Decisions

### D1. Tablas (migración `0037`)

- `costos_mano_obra_periodo`:
  - `periodo DATE PRIMARY KEY`, con `CHECK (periodo = date_trunc('month', periodo))`
  - `sueldo_bruto_promedio`
  - `pct_cargas`
  - `pct_sac`
  - `pct_vacaciones`
  - `actualizado_en`
- `costos_personal`:
  - `id`
  - `nombre`
  - `centro_trabajo_id` (nullable, sin uso)
  - `activo`
  - `creado_en`
- `costos_personal_horas`:
  - `personal_id` (FK, `ON DELETE CASCADE`)
  - `periodo`
  - `horas` (`>= 0`)
  - clave primaria `(personal_id, periodo)`

Los porcentajes se guardan como porcentaje (28,82), no como fracción, igual que `utilidad` en productos.

### D2. Resolución de un mes (`mano_obra_service.resolver(session, periodo)`)

- **Parámetros:** la fila del período, o la del último período anterior (`copiado = True`). Si no hay ninguna, se usan los valores por defecto: sueldo 0, cargas = suma de contribuciones de `calcular_liquidacion` con ART 5 % (28,82), SAC 8,33 y vacaciones 0. En ese caso `configurado = False`.
- **Personas que cuentan en el período:**
  - las que tienen fila de horas en el período (`copiado = False`);
  - las activas sin fila, con sus horas del último período anterior (`copiado = True`).

  Una persona inactiva sin fila en el período no cuenta.
- **Cálculo:**
  - `costo_empresa_persona = sueldo × (1 + (cargas + sac + vacaciones) / 100)`
  - `horas_totales = Σ horas`
  - `costo_hora = costo_empresa_persona × personas_con_horas_mayores_a_0 / horas_totales`
- `configurado = sueldo > 0 and horas_totales > 0`; si no, `costo_hora = 0`.

Devuelve un dataclass `ManoObraPeriodo` con todo lo anterior, más el detalle por persona.

*Alternativa descartada:* guardar `costo_hora` calculado. Se recalcula en cada consulta y no se desactualiza.

### D3. Uso en el costeo

- `costeo_service.get_cost_by_product`:
  - `mo = await mano_obra_service.resolver(session, periodo_actual())`
  - `costo_mo = prod.tiempo_produccion / 60 × mo.costo_hora` (`tiempo_produccion` son minutos por lote)
  - Si `not mo.configurado`, se agrega `"Mano de obra sin configurar"` a `pendientes_costeo`.
  - `get_all_cost` y `get_precio_productos` resuelven el mes una sola vez y se lo pasan (parámetro opcional `mano_obra`), para no repetir la consulta por producto.
- `costeo_grafo_service.costo_de_articulo` recibe el `costo_hora`, una sola vez por llamada raíz y propagado en la recursión, en lugar de `_tarifas_de_centro`. Si la mano de obra no está configurada, agrega el mismo pendiente.
- Se borran `SUELDO_BRUTO`, `ALICUOTA_ART` y `_tarifas_de_centro`.

`periodo_actual()` es el primer día del mes de `date.today()`, en una función aparte para poder fijarla en los tests.

### D4. Centros de trabajo

- `GET /costos/centros-trabajo` devuelve `tarifa_hora` = costo por hora de la planta del mes en curso, para todos los centros.
- `PUT` ignora `tarifa_hora` y sigue aceptando `horas_turno` y `habilitado`.

La columna queda en la tabla, sin uso. Se elimina más adelante, cuando ningún cliente la lea.

### D5. API `/costos/configuracion/mano-obra`

- `GET ?periodo=YYYY-MM` devuelve:
  - los parámetros, con `copiado` y `configurado`;
  - las personas, con `horas`, `copiado` y `activo`;
  - `costo_empresa_persona`, `horas_totales` y `costo_hora`.
- `PUT ?periodo=YYYY-MM` con `{sueldo_bruto_promedio, pct_cargas, pct_sac, pct_vacaciones, horas: [{personal_id, horas}]}`. Hace upsert de la fila del período y de las horas enviadas, en una transacción.
- `POST /personal {nombre}` y `PUT /personal/{id} {nombre, activo}`. No hay borrado, para no perder la historia: solo se desactiva.

Validaciones: porcentajes entre 0 y 200, sueldo y horas ≥ 0, y período con formato `YYYY-MM`.

### D6. Frontend

- Nueva sección de menú **Configuración de costos** (icono `Settings`) con la entrada **Mano de obra** (`/configuracion-costos/mano-obra`).
- La página tiene:
  - un selector de mes (por defecto, el actual);
  - una tarjeta de parámetros;
  - una grilla de personal con horas editables, que marca en gris las copiadas;
  - un botón para agregar una persona y un switch de activo;
  - un panel de resultado (costo empresa por persona, horas totales, costo por hora) que se recalcula en vivo con la misma fórmula del backend.
- Un solo botón **Guardar mes**.
- `CentrosTrabajoPage` muestra la tarifa como texto de solo lectura, con un enlace a Mano de obra.

## Risks / Trade-offs

- [Hasta que alguien cargue sueldo y horas, el costo de mano de obra pasa de un valor inventado a 0.] → Los reportes muestran el pendiente "Mano de obra sin configurar". El README y el resumen del cambio piden cargar el mes antes de desplegar, o enseguida después.
- [Un costo por hora único no distingue centros con sueldos distintos.] → Decisión del usuario. La tabla de personal ya tiene `centro_trabajo_id` para abrirlo más adelante.
- [Copiar el mes anterior puede arrastrar valores viejos sin que nadie los revise.] → La pantalla marca lo copiado; guardar el mes lo confirma.

## Migration Plan

1. Correr `0037` en la base: primero en seco y después de verdad. Solo crea tablas.
2. Desplegar el backend y el frontend.
3. Cargar en **Configuración de costos → Mano de obra** el sueldo y las horas del mes en curso.
4. **Rollback:** volver a la versión anterior del backend. Las tablas quedan sin uso.
