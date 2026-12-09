# Tasks

## 1. Base de datos y modelo

- [x] 1.1 Migración `0038_cif_y_depreciacion.sql` y su copia `docker/init-db/41_cif_y_depreciacion.sql` (D1); tablas nuevas en `TRUNCATE_TABLES`. Verificar aplicándola dos veces en la base de test, que siembra los ítems una sola vez y que los checks rechazan una vida útil de 0 y un residual mayor que el valor.
- [x] 1.2 Modelos `CifItem`, `CifValor`, `Bien` y `ParametrosPeriodo`. Verificar con los tests de la tarea 2.1.

## 2. Servicio

- [x] 2.1 `cif_service.resolver` (D2). Verificar con tests:
  - total 6.500.000;
  - importe estimado y ítem desactivado;
  - sugerencia 1.500.000 desde dos compras del mes (y no las de otro mes);
  - horno de 12.000.000 en 120 meses: 100.000 en marzo de 2026 y en febrero de 2036, 0 en marzo de 2036 y 0 después de la baja;
  - tasa 5.507,81;
  - horas normales por defecto desde la mano de obra.
- [x] 2.2 CIF en `costeo_service` y en `costeo_grafo_service`; quitar el costo de máquina y las constantes (D3). Verificar con tests:
  - motor clásico: 3 horas por lote de 100 → 165,23 por unidad;
  - la tarifa de máquina no cambia el costo;
  - lotes mensuales con horas normales;
  - pendiente "Costos de fábrica sin configurar";
  - actualizar los tests existentes que usaban las constantes o `costo_unitario_maquina`.

## 3. API

- [x] 3.1 Endpoints de CIF y de bienes (D5). Verificar con tests de API: guardar importes y horas normales, volver al valor por defecto con `null`, alta, edición y desactivación de ítems, alta y baja de bienes, y 400 con datos inválidos.
- [x] 3.2 Máquinas ignoran `tarifa_hora` y devuelven `bien_id` (D4). Verificar con tests de API.
- [x] 3.3 README del backend: CIF, depreciación, tasa y absorción. Verificar leyendo la sección.
- [x] 3.4 Correr la suite completa del backend. Verificar que no hay fallas nuevas.

## 4. Frontend

- [x] 4.1 Página **Costos de fábrica** (D6). Verificar en el navegador: cargar importes, usar una sugerencia de compras, cambiar las horas normales y ver la tasa; el mes siguiente aparece estimado.
- [x] 4.2 Página **Bienes y depreciación** (D6). Verificar en el navegador: alta de un horno vinculado a una máquina y depreciación del mes; baja del bien.
- [x] 4.3 `MaquinaForm` sin tarifa y detalle de Costo Materia Prima con "Costo de fábrica (CIF)" (D4, D6). Verificar en el navegador.
- [x] 4.4 `npm run lint` y `npm run build` con Node 22. Verificar que el lint no supera la línea de base (14) y que el build pasa.

## 5. Verificación integral

- [x] 5.1 Con backend y frontend locales: cargar mano de obra, CIF y un bien, y verificar que el detalle de Costo Materia Prima de un producto con 3 horas por lote muestra el CIF esperado, y que Precio Productos y Estimaciones ya no usan los 15.000.000.
- [x] 5.2 `openspec validate cif-y-depreciacion --strict`.
