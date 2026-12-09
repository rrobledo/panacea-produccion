# Proposal

## Why

El costo de mano de obra de cada producto sale de valores fijos en el código: un sueldo bruto de $1.000.000, cargas calculadas con `calcular_liquidacion` y 44 horas por 5 semanas (`costeo_service`). Con el motor de procesos, en cambio, sale de una tarifa por hora que se carga a mano en cada centro de trabajo, sin ninguna fuente que la justifique. Ninguno de los dos refleja lo que cuesta de verdad el personal, y cambiar un sueldo obliga a desplegar código.

Es la fase 3 de la propuesta de costos (https://claude.ai/artifact/ADnsjk44aLHMtizR2SLzwA, sección 2). Va antes de los costos indirectos porque éstos se reparten por horas de mano de obra.

## What Changes

- Parámetros de mano de obra por mes:
  - sueldo bruto promedio;
  - % de cargas patronales (por defecto, el que hoy calcula `calcular_liquidacion` con ART 5 %: 28,82 %);
  - % de SAC (8,33 %);
  - % de vacaciones y presentismo (0 % por defecto, configurable).
- Tabla de personal directo (nombre y activo) con las horas productivas de cada persona por mes.
- Costo por hora de la planta: Σ costo empresa mensual ÷ Σ horas productivas del mes. Es uno solo para toda la planta.
- Si un mes no tiene valores cargados, se usan los del último mes que los tenga, marcados como copiados. Guardar un mes nunca modifica los demás.
- El costeo usa ese costo por hora del mes en curso:
  - **costeo clásico:** horas de producción del lote × costo por hora (reemplaza `SUELDO_BRUTO`, `ALICUOTA_ART` y la división fija por 220 horas);
  - **costeo por procesos:** minutos de operario × costo por hora (reemplaza la tarifa de cada centro de trabajo).
- **BREAKING:** la tarifa por hora de los centros de trabajo deja de editarse y de usarse. La pantalla Centros de Trabajo la muestra como el costo por hora calculado.
- Nueva sección de menú **Configuración de costos**, con la pantalla **Mano de obra**: elegir el mes, editar parámetros y horas por persona, y ver el costo empresa y el costo por hora resultantes.

## Capabilities

### New Capabilities
- `costos-mano-obra`: parámetros mensuales de mano de obra, personal directo con horas productivas, costo por hora de la planta y su uso en el costeo.

### Modified Capabilities

## Impact

- **Backend:**
  - Migración `0037`: tablas `costos_mano_obra_periodo`, `costos_personal` y `costos_personal_horas`, más su copia en `docker/init-db/`.
  - Modelos nuevos y `mano_obra_service`.
  - Endpoints bajo `/costos/configuracion/mano-obra`.
  - Cambios en `costeo_service.get_cost_by_product`, en `costeo_grafo_service` (tarifa de centro) y en el router de centros de trabajo.
  - Se borran las constantes `SUELDO_BRUTO` y `ALICUOTA_ART`. `TOTAL_EMPLEADOS` y `TOTAL_HORAS_FABRICA_MENSUAL` siguen, solo para `lotes_mensuales` y el costo de fábrica clásico, hasta que la fase 4 (`cif-y-depreciacion`) los reemplace.
- **Frontend:**
  - nueva sección de menú y página `ManoObraPage`;
  - `CentrosTrabajoPage` pasa a ser de solo lectura en la tarifa.
- **Datos:** sin parámetros cargados, el costo por hora es 0 y los reportes avisan "Mano de obra sin configurar". No se migra ningún valor inventado.
