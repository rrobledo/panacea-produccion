# Tasks

## 1. Base de datos y modelo

- [x] 1.1 Migración `0037_mano_obra.sql` y su copia `docker/init-db/40_mano_obra.sql` (D1), y las tres tablas en `TRUNCATE_TABLES` de `tests/conftest.py`. Verificar aplicándola dos veces en la base de test y que el check rechace un período que no sea el primer día del mes.
- [x] 1.2 Modelos `ManoObraPeriodo`, `Personal` y `PersonalHoras`. Verificar importándolos en los tests de la tarea 2.1.

## 2. Servicio

- [x] 2.1 `mano_obra_service.resolver` (D2). Verificar con tests:
  - el ejemplo del spec: 1.645.560 de costo empresa y 10.284,75 por hora;
  - valores por defecto sin datos (28,82 / 8,33 / 0, no configurado);
  - copia del mes anterior;
  - persona desactivada;
  - costo por hora 0 sin horas.
- [x] 2.2 Usar el costo por hora en `costeo_service` y en `costeo_grafo_service`, y borrar las constantes y `_tarifas_de_centro` (D3). Verificar con tests:
  - motor clásico: 3 horas por lote de 100 → 308,54 por unidad;
  - motor de procesos: 48 minutos sobre 10 kg → 822,78 por kg;
  - pendiente "Mano de obra sin configurar";
  - actualizar los tests existentes de `test_costeo_grafo.py` y `test_productos_costeo.py` que dependían de la tarifa de centro o de las constantes.

## 3. API

- [x] 3.1 Endpoints de `/costos/configuracion/mano-obra` y de personal (D5). Verificar con tests de API: GET de un mes copiado, PUT que crea el mes sin tocar el anterior, alta y desactivación de personal, y 400 con período o porcentajes inválidos.
- [x] 3.2 Centros de trabajo con la tarifa calculada (D4). Verificar con tests de API: el GET devuelve el costo por hora y el PUT ignora `tarifa_hora`.
- [x] 3.3 README del backend: mano de obra configurable y fórmula. Verificar leyendo la sección.
- [x] 3.4 Correr la suite completa del backend (una sola corrida a la vez). Verificar que no hay fallas nuevas; la de `articulos_final` ya existía.

## 4. Frontend

- [x] 4.1 Sección de menú **Configuración de costos** y `ManoObraPage` (D6). Verificar en el navegador: cargar sueldo y horas de 2 personas, ver el costo por hora en vivo, guardar y volver a abrir el mes; el mes siguiente aparece copiado.
- [x] 4.2 `CentrosTrabajoPage` con la tarifa de solo lectura (D4, D6). Verificar en el navegador.
- [x] 4.3 `npm run lint` y `npm run build` con Node 22. Verificar que el lint no supera la línea de base (14) y que el build pasa.

## 5. Verificación integral

- [x] 5.1 Con backend y frontend locales: cargar el mes y verificar que el detalle de **Reportes → Costo Materia Prima** de un producto con 3 horas por lote muestra el Costo MO esperado, y sin configurar muestra el pendiente.
- [x] 5.2 `openspec validate mano-obra-configurable --strict`.
