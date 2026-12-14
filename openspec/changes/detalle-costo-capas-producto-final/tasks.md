# Tasks

> **Repos.**
> - **Backend:** `panacea-produccion-backend`. Una sola corrida de pytest a la vez, porque comparte la base.
> - **Frontend:** este repo. Lint y build con Node 22.

## 1. Backend: árbol de costo en el grafo

- [x] 1.1 En `costeo_grafo_service`:
  - agregar a `CostoArticulo` el campo `componentes` (semielaborados con su `CostoArticulo` interno, cantidad y factor; insumos directos como hojas con categoría) y el campo `proporcion_conjunta`;
  - completarlos en `costo_de_articulo` sin cambiar ningún importe existente.

  Verificar: los tests actuales de costeo por grafo pasan sin cambios.
- [x] 1.2 Implementar `arbol_de(costo)`: serializa los nodos con capa, cantidad, propio, aporte por unidad del producto final (factor acumulado y proporción conjunta) y pendientes, y agrega `capas` por profundidad (design D2 y D3).

  Verificar con tests de:
  - producto de dos capas;
  - masa compartida por dos ramas;
  - proceso con coproducto al 70 %.

  En los tres, la suma de los aportes de los nodos de proceso tiene que ser igual a `u_mp + u_empaque + u_mo + u_fab` ± 0,01.
- [x] 1.3 Implementar el árbol de un producto sin grafo (design D4): la raíz con MO y CIF de `tiempo_produccion`, y los insumos de receta en la capa 1. Verificar con un test que el árbol cuadra con `get_cost_by_product` usando `motor_grafo` apagado.

## 2. Backend: endpoint y naturaleza en los reportes

- [x] 2.1 Agregar `GET /costos/costeo-grafo/{producto_id}/arbol?periodo=` que devuelve `totales` (de `get_cost_del_mes`), `costeo_por_capas`, `arbol`, `capas`, `merma_general` y `diferencia` (design D5); devuelve 404 si el producto no existe.

  Verificar con tests:
  - mes abierto, con `diferencia` ≤ 0,01;
  - mes cerrado, con los totales de la foto;
  - producto inexistente, que devuelve 404.
- [x] 2.2 Agregar `naturaleza` a cada fila de `get_precio_productos` (SQL) y de `get_precios_sugeridos`, sin tocar `productos_del_reporte`.

  Verificar con tests:
  - un semielaborado con `is_producto = true` sale con `naturaleza = 'SEMIELABORADO'`;
  - el cierre del mes sigue incluyéndolo.
- [x] 2.3 Correr la suite completa del backend y verificar que pasa (unos 5:30 minutos).

## 3. Frontend: pantalla Detalle de costo por capas

- [x] 3.1 Crear `src/pages/reportes/CostoProductoCapasPage.jsx` y la ruta `/reportes/costo-producto/:id`. La pantalla:
  - lee `periodo` y `desde` de la query string;
  - usa `MesSelector`;
  - tiene el botón Volver al reporte de origen, con `periodo` e `intermedios`;
  - muestra los totales (MP, empaque, merma, MO, CIF, costo de fábrica, precio de fábrica, sugerido con y sin IVA);
  - muestra la lista de pendientes y el aviso de `diferencia` > 0,01.

  Verificar en el navegador que los totales coinciden con el renglón del reporte.
- [x] 3.2 Crear `src/components/costos/DiagramaCapas.jsx` (design D7):
  - columnas por capa, del insumo a la izquierda al producto final a la derecha;
  - curvas SVG de cada nodo a su padre, medidas con `ref`;
  - tarjetas con cantidad, aporte, porcentaje y franja por rubro;
  - nodo "Otros (n)" a partir de 8 insumos;
  - marca de incompleto.

  Verificar en el navegador con un producto de tres capas y con uno sin grafo.
- [x] 3.3 Agregar el gráfico de costo por capa: `BarChart` horizontal apilado de `recharts` con insumos, empaque, MO y CIF por capa, más la merma general, con los colores del diagrama. Debajo, la tabla de incidencia por insumo. Verificar en el navegador que la suma de las barras es igual al costo de fábrica.

## 4. Frontend: acceso y filtro de finales en los reportes

- [x] 4.1 En `PreciosSugeridosPage`:
  - el nombre del producto pasa a ser un enlace a `/reportes/costo-producto/:id?periodo=…&desde=precios-sugeridos`;
  - agregar el interruptor *Incluir intermedios*, apagado por defecto y guardado en `?intermedios=1`, que filtra `naturaleza === 'TERMINADO'`;
  - los intermedios visibles llevan la marca "Intermedio";
  - el conteo "por debajo del sugerido" y el export usan las filas filtradas.

  Verificar en el navegador que los semielaborados desaparecen y vuelven con el interruptor.
- [x] 4.2 Hacer lo mismo en `EstimacionesPage`, con `desde=estimaciones`. Verificar en el navegador que entrar al detalle y volver conserva el mes y el interruptor.
- [x] 4.3 Correr `npm run lint` y `npm run build` con Node 22. El build tiene que pasar y el lint no puede sumar problemas sobre la línea de base (14 problemas, 7 errores).

## Workflow follow-up

- Hacer commit en los dos repos: backend y frontend.
- Archivar el cambio con `/opsx:archive` cuando esté implementado y revisado.
