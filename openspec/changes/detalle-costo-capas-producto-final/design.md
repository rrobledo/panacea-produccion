# Design

## Context

- **Costeo por grafo.** `costeo_grafo_service.costo_de_articulo` (backend) recorre el grafo de procesos de forma recursiva. Para cada semielaborado calcula su `CostoArticulo` y lo suma al padre con estas reglas:
  - `importe = costo_unitario × cantidad`;
  - aplana los insumos puros en `insumos` con el factor `cantidad / cantidad_buena`;
  - acumula la mano de obra y el CIF de los niveles internos en `mano_obra_anidada` y `cif_anidado`.

  Los costos de los hijos se calculan, pero no se guardan: en `detalle` queda solo una línea por semielaborado, con su nombre e importe.
- **Costo de fábrica.** `costeo_service.get_cost_by_product` arma el costo de fábrica por unidad: `u_mp + u_merma + u_empaque + u_mo + u_fab`.
  - Con el flag `motor_grafo` activo y el grafo sin bloqueos (`costeo_por_capas = true`), los números salen del grafo.
  - Si no, salen de la receta (`Costos`) y de `tiempo_produccion`.
  - La merma general se aplica en todos los casos sobre la materia prima del producto final, nunca dentro del grafo.
- **Mes cerrado.** `get_cost_del_mes` devuelve la foto del cierre cuando el mes está cerrado. Con el mes abierto calcula en vivo con el `ContextoCosteo` del mes.
- **Listas de los reportes.** Precios sugeridos usa `productos_del_reporte`, que también usa el cierre. Estimaciones usa el SQL de `get_precio_productos`. Las dos filtran por `is_producto = true`, y hay semielaborados con ese valor en `true`.
- **Naturaleza del producto.** `Productos.naturaleza` toma los valores `INSUMO | SEMIELABORADO | TERMINADO | RESIDUO` y por defecto vale `TERMINADO`.
- **Frontend.** El front ya tiene `recharts`. No tiene ninguna librería de grafos. La pantalla Costeo por Capas (`CosteoGrafoPage`) muestra un solo nivel en un modal.

## Goals / Non-Goals

**Goals:**
- Un árbol de costo que cuadre al centavo con el costo de fábrica que muestra el reporte de origen, con el mes elegido y también con el mes cerrado.
- Un diagrama legible con cuatro o cinco capas y unas decenas de nodos, sin agregar dependencias.
- Que el filtro de finales no cambie qué productos cierra o costea el mes.

**Non-Goals:**
- Editar recetas o procesos desde el diagrama: es de solo lectura.
- Reemplazar Costeo por Capas o el detalle de Costo Materia Prima: siguen como están.
- Simular cambios de precio de insumos o de porcentajes.
- Guardar el árbol en la foto del cierre: se recalcula con el contexto del mes (ver Riesgos).

## Decisions

### D1. El árbol se arma en la misma recursión que ya costea

`CostoArticulo` suma el campo `componentes: list[Componente]`. Al costear un semielaborado, la recursión guarda en ese campo el `CostoArticulo` interno, con la cantidad consumida y el factor `cantidad / cantidad_buena`. Los insumos directos del proceso también se guardan como componentes hoja, con su categoría.

Cuando hay coproductos, el reparto multiplica por `proporcion` el costo del proceso. Ese mismo factor se guarda en el `CostoArticulo` (`proporcion_conjunta`), para que el aporte de los componentes también quede reducido.

*Alternativa descartada:* una segunda función que recorra el grafo solo para el árbol. Duplicaría la lógica de versiones vigentes, el reparto conjunto y los pendientes, y tarde o temprano no cuadraría con el costo.

### D2. Aporte por unidad del producto final, calculado al serializar

Un nodo de la capa *n* aporta su costo propio (insumos directos, MO y CIF del proceso, ya con la proporción conjunta) multiplicado por el **factor acumulado**. El factor acumulado es el producto de `cantidad / cantidad_buena` a lo largo del camino hasta la raíz, dividido por la `cantidad_buena` de la raíz.

El serializador `arbol_de(costo)` recorre los componentes con ese factor y devuelve por cada nodo:

- `id`, `nombre`, `tipo` (`PRODUCTO | SEMIELABORADO | INSUMO`), `naturaleza`, `categoria` (solo los insumos), `capa` y `cantidad`;
- `propio`: MO y CIF del proceso, por lote;
- `aporte`: por unidad del producto final, con insumos, empaque, MO, CIF y total;
- `pendientes` e `hijos`.

**Qué nodos suman.** Solo suman los nodos de proceso: el producto y los semielaborados. El `aporte` de un nodo de proceso es su MO, su CIF y sus insumos directos, con el insumo y el empaque separados. Los insumos puros son hojas del nodo que los consume:
- muestran su propio `aporte`, para el diagrama y el porcentaje;
- no se vuelven a sumar.

Así, la capa de una masa incluye sus insumos, igual que en Costeo por Capas.

**Invariante.** La suma de `aporte.total` de los nodos de proceso es igual a `u_mp + u_empaque + u_mo + u_fab`. Un test la verifica.

### D3. Un semielaborado compartido se repite por camino (árbol, no DAG)

Si una masa llega por dos caminos, aparece dos veces, cada una con su aporte. Así cada nodo tiene un solo padre, la suma por capa es directa y el layout es trivial.

*Alternativa descartada:* fusionar nodos y dibujar un DAG. Se ve más compacto, pero el aporte de un nodo con dos padres es ambiguo y el layout necesita algo como dagre o elk, que serían una dependencia nueva.

### D4. Producto sin grafo: árbol de una capa con la receta

Cuando `costeo_por_capas = false`, el árbol se arma con estos datos:
- la raíz lleva la MO y el CIF que salen de `tiempo_produccion`;
- los insumos de la receta van en la capa 1, con los importes por unidad de `get_cost_by_product`.

La respuesta trae `costeo_por_capas` para que la pantalla lo indique.

### D5. Endpoint único para la pantalla

`GET /costos/costeo-grafo/{producto_id}/arbol?periodo=YYYY-MM` devuelve:

```
{
  totales: { ... },   // misma forma que get_cost_del_mes: foto si el mes está cerrado
  costeo_por_capas: bool,
  arbol: Nodo,
  capas: [ { capa, insumos, empaque, mo, cif, total } ],
  merma_general: float,  // u_merma, se suma aparte a la capa 0
  diferencia: float      // totales.costo_unitario_fabrica − (Σ aportes + merma_general)
}
```

El árbol se calcula con el `ContextoCosteo` del mes, que es el mismo que usó el cierre. `capas` se agrega en el backend para que el gráfico y el export no repitan la suma.

### D6. Filtro de finales en el frontend, con `naturaleza` en las filas

`get_precio_productos` y `get_precios_sugeridos` agregan `naturaleza` a cada fila. Cada pantalla filtra `naturaleza === 'TERMINADO'`, salvo que *Incluir intermedios* esté activo. La preferencia se guarda en la query string (`?intermedios=1`), así que se conserva al volver del detalle.

El conteo "por debajo del sugerido" y el export del `DataGrid` usan las filas ya filtradas.

*Alternativa descartada:* filtrar en `productos_del_reporte`. Esa función también la usa el cierre mensual, y filtrar ahí dejaría de costear y congelar los semielaborados.

### D7. Pantalla y diagrama

**Archivos.** `CostoProductoCapasPage.jsx`; en `components/costos/`: `DiagramaCapas.jsx`, `CostoPorCapa.jsx`, `rubrosCosto.js` (colores de rubro, validados con el validador de paletas), `reporteCostos.js` (mes, filtro y URLs en la query string) y `FiltroFinales.jsx`.

**Ruta.** La pantalla es `/reportes/costo-producto/:id?periodo=&desde=precios-sugeridos|estimaciones`. `desde` decide a dónde lleva Volver, que conserva `periodo` e `intermedios`. En las dos listas, el nombre del producto pasa a ser un enlace al detalle.

**Diagrama.**
- Es un componente propio, `DiagramaCapas`: una grilla CSS con una columna por capa, de la más profunda a la izquierda al producto final a la derecha, y un `<svg>` superpuesto que dibuja curvas de cada nodo a su padre.
- Las posiciones salen de medir los nodos con `ref` después del render.
- Cada tarjeta muestra el nombre, la cantidad, el aporte en pesos, el porcentaje del costo de fábrica y una franja con los colores de sus rubros.
- Los insumos de un nodo se agrupan y, si son más de ocho, se muestran los siete mayores y un nodo "Otros (n)" con el resto.
- Cada tarjeta muestra el costo **acumulado** del nodo: su aporte más el de todo lo que trae adentro, que es lo que ese componente le cuesta a una unidad del producto final. La suma para cuadrar (D2) sigue siendo la de los aportes propios.
- Pasar el mouse sobre una tarjeta resalta su camino hasta el producto y lo que tiene adentro, y atenúa el resto.

**Gráfico por capa.** Es un `BarChart` horizontal apilado de `recharts`, con insumos, empaque, MO y CIF, y una barra extra para la merma general. Usa los mismos colores que el diagrama.

**Tabla.** La tabla de incidencia por insumo reutiliza `totales.detalle_costo`.

## Risks / Trade-offs

- **[Intermedios mal clasificados]** El valor por defecto de `naturaleza` es `TERMINADO`, así que una masa vieja sin corregir sigue apareciendo como final. → Se muestra la naturaleza en el detalle. La corrección se hace en Productos, y cada intermedio que aparezca es un dato a corregir, no un bug del filtro.
- **[Mes cerrado vs árbol recalculado]** La foto del cierre guarda totales, no el árbol. Si después del cierre cambió algo que el contexto del mes no fija, el árbol puede no cuadrar con la foto. → La respuesta trae `diferencia` y la pantalla avisa cuando supera $0,01.
- **[Árboles grandes]** Una masa compartida por muchas ramas multiplica los nodos. → La profundidad ya está limitada por `PROFUNDIDAD_MAXIMA`, los insumos se agrupan en "Otros" (D7) y el diagrama tiene scroll horizontal; en vertical crece con la página, para que las curvas se midan sobre un solo contenedor.
- **[Costo de recursión]** El endpoint costea un solo producto, igual que el detalle actual. No hay impacto en los listados.
