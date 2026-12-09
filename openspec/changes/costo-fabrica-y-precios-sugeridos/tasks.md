# Tasks

## 1. Base de datos y modelo

- [x] 1.1 Migración `0039_costo_fabrica_y_precios.sql` y su copia `docker/init-db/42_costo_fabrica_y_precios.sql` (D1); tabla nueva en `TRUNCATE_TABLES`. Verificar aplicándola dos veces, que los insumos existentes quedan como Materia prima y que el check de excepciones rechaza una fila con categoría y producto a la vez.
- [x] 1.2 Modelos: `categoria` en `Insumos` y en sus schemas, columnas de `ParametrosPeriodo` y `PorcentajeOverride`. Verificar con un test de API que el alta de un insumo sin categoría lo deja como Materia prima.

## 2. Servicio

- [x] 2.1 `precio_sugerido_service.parametros` y `porcentajes_de` (D2). Verificar con tests: copia por campo desde el mes anterior, valores por defecto, excepción por categoría y por producto.
- [x] 2.2 Costo de fábrica y precios en `get_cost_by_product` (D3). Verificar con tests: el ejemplo 229,24 → 298,01 / 536,42 / 649,07, redondeo a 650, merma del 5 % sobre la materia prima y no sobre el empaque, y empaque separado en el motor clásico.
- [x] 2.3 Incidencia por insumo en el grafo (D4). Verificar con tests: la manteca de la medialuna a 75,79 por unidad, la suma del desglose igual a `costo_insumos`, y un caso con coproductos.
- [x] 2.4 `get_precio_productos` sin los divisores fijos (D5). Verificar con tests y actualizar los existentes.

## 3. API

- [x] 3.1 Endpoints de parámetros y excepciones (D5). Verificar con tests de API: guardar un mes, que el siguiente aparezca copiado, reemplazar excepciones y 400 con porcentajes negativos.
- [x] 3.2 `GET /costos/precios-sugeridos` (D5). Verificar con tests de API: un producto por debajo del sugerido (−7,69 %), los pendientes por producto y que las consultas por request no crecen con la cantidad de productos para mano de obra, CIF y parámetros.
- [x] 3.3 README del backend: costo de fábrica, porcentajes y reporte. Verificar leyendo la sección.
- [x] 3.4 Correr la suite completa del backend. Verificar que no hay fallas nuevas.

## 4. Frontend

- [x] 4.1 Página **Parámetros** (D6). Verificar en el navegador: guardar porcentajes del mes, ver el margen equivalente, y agregar una excepción por categoría y otra por producto.
- [x] 4.2 Reporte **Precios sugeridos** (D6). Verificar en el navegador con un producto por debajo y otro por encima del sugerido.
- [x] 4.3 Categoría en insumos y renglones nuevos en el detalle de Costo Materia Prima (D6). Verificar en el navegador.
- [x] 4.4 `npm run lint` y `npm run build` con Node 22. Verificar que el lint no supera la línea de base y que el build pasa.

## 5. Verificación integral

- [x] 5.1 Con backend y frontend locales, y con mano de obra, CIF y porcentajes cargados: verificar que un producto con una bolsa de empaque muestra el mismo costo de fábrica y los mismos precios sugeridos en su detalle, en Precios sugeridos y en Estimaciones.
- [x] 5.2 `openspec validate costo-fabrica-y-precios-sugeridos --strict`.
