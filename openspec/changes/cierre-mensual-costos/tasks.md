# Tasks

## 1. Base de datos y modelo

- [x] 1.1 Migración `0040_cierre_mensual_costos.sql` y su copia `docker/init-db/43_cierre_mensual_costos.sql` (D1); tablas nuevas en `TRUNCATE_TABLES`. Verificar aplicándola dos veces en la base de test.
- [x] 1.2 Modelos `CierrePeriodo` y `CierreProducto`. Verificar con los tests de la tarea 2.3.

## 2. Servicio

- [x] 2.1 Contexto de período y precios de insumos por fecha (D2, D3); los costeos usan `contexto.precios`. Verificar con tests: el ejemplo del spec (45.000 en octubre y 48.000 en noviembre), mano de obra de octubre, y que el costo del mes en curso no cambia respecto de la fase 5.
- [x] 2.2 Procesos por fecha en el grafo (D4). Verificar con un test con dos versiones de un proceso.
- [x] 2.3 `cierre_service`: cerrar, reabrir, guardia y lectura de la foto (D5). Verificar con tests:
  - cerrar guarda una foto por producto habilitado;
  - cerrar con pendientes;
  - 400 con un mes futuro y 409 al cerrar dos veces;
  - un precio aprobado después del cierre no cambia el mes;
  - reabrir descarta la foto;
  - 409 al guardar configuración de un mes cerrado.
- [x] 2.4 Resumen con variación por componente (D6). Verificar con un test: de 200 a 220 → +20 (+10 %), +15 MP y +5 MO.

## 3. API

- [x] 3.1 Endpoints de cierre y resumen, y `periodo` en los endpoints de costo (D7). Verificar con tests de API, incluido que un mes cerrado devuelve `cerrado: true` con las mismas claves que el cálculo en vivo.
- [x] 3.2 README del backend: costeo por mes, cierre y reapertura. Verificar leyendo la sección.
- [ ] 3.3 Correr la suite completa del backend. Verificar que no hay fallas nuevas.

## 4. Frontend

- [ ] 4.1 Página **Cierre del mes** (D8). Verificar en el navegador: cerrar un mes, ver el resumen con la variación y reabrirlo.
- [ ] 4.2 `MesSelector` en los reportes y solo lectura en las pantallas de configuración de un mes cerrado (D8). Verificar en el navegador.
- [x] 4.3 `npm run lint` y `npm run build` con Node 22. Verificar que el lint no supera la línea de base y que el build pasa.

## 5. Verificación integral

- [ ] 5.1 Con backend y frontend locales:
  1. cerrar el mes anterior;
  2. aprobar un precio de insumo con vigencia en ese mes;
  3. verificar que Precios sugeridos de ese mes no cambia y el del mes en curso sí;
  4. reabrirlo y verificar que ahora sí cambia.
- [ ] 5.2 `openspec validate cierre-mensual-costos --strict`.
