# costos-detalle-producto Specification

## Purpose

Explica el costo de fábrica de un producto final mostrando las capas que lo forman. Para eso presenta el árbol de semielaborados e insumos del que depende, con el aporte de cada nodo y de cada capa, y es accesible desde los reportes de precios.

## Requirements

### Requirement: Árbol de costo de un producto
El sistema SHALL devolver el árbol de costo de un producto para un mes. La raíz es el producto, en la capa 0, y cada semielaborado que consume es un hijo en la capa siguiente, hasta llegar a los insumos puros, que son hojas.

Cada nodo SHALL informar estos datos:
- nombre y naturaleza;
- capa;
- cantidad consumida por su padre;
- costo propio: insumos directos, mano de obra y CIF;
- aporte por unidad del producto final.

#### Scenario: Producto de dos capas
- **GIVEN** una medialuna que consume 0,05 kg de masa, y una masa que consume harina y manteca
- **WHEN** se pide el árbol de la medialuna
- **THEN** la medialuna SHALL estar en la capa 0, la masa en la capa 1 con cantidad 0,05, y la harina y la manteca en la capa 2 como insumos

#### Scenario: Semielaborado compartido por dos ramas
- **WHEN** un producto consume la misma masa a través de dos semielaborados distintos
- **THEN** la masa SHALL aparecer una vez bajo cada semielaborado, con el aporte que le corresponde a cada camino

#### Scenario: Producto sin procesos
- **WHEN** un producto se costea por receta y no por el grafo de procesos
- **THEN** el árbol SHALL tener solo la raíz y sus insumos de receta en la capa 1

### Requirement: El árbol cuadra con el costo de fábrica
La suma de los aportes de los nodos de proceso (el producto y sus semielaborados, cada uno con sus insumos directos), más la merma general del mes, SHALL ser igual al costo de fábrica por unidad del producto en ese mes, con una diferencia de hasta $0,01 por redondeo. Esto incluye el reparto del costo conjunto entre coproductos.

#### Scenario: Suma de aportes
- **WHEN** el costo de fábrica de un producto es $1.250,40
- **THEN** la suma de los aportes de los nodos de proceso de su árbol más la merma general SHALL dar $1.250,40 ± $0,01

#### Scenario: Proceso con coproducto
- **WHEN** un producto sale de un proceso con un coproducto que se lleva el 30 % del peso útil
- **THEN** el aporte de los nodos de ese proceso SHALL ser solo el 70 % que le corresponde al producto

### Requirement: Pantalla de detalle de costo por capas
El sistema SHALL ofrecer una pantalla de detalle de costo de un producto para un mes elegido. Debe mostrar:
- los totales: materia prima, empaque, merma general, mano de obra, CIF, costo de fábrica, precio de fábrica y precio sugerido con y sin IVA;
- un diagrama de dependencias con una columna por capa;
- un gráfico de costo por capa dividido en insumos, empaque, mano de obra y CIF;
- la incidencia de cada insumo.

#### Scenario: Diagrama de dependencias
- **WHEN** un usuario abre el detalle de un producto de tres capas
- **THEN** la pantalla SHALL mostrar tres columnas de nodos unidas por líneas de cada nodo a su padre, y cada nodo SHALL indicar su cantidad, su aporte en pesos y su porcentaje del costo de fábrica

#### Scenario: Costo por capa
- **WHEN** un usuario abre el detalle de un producto
- **THEN** el gráfico de costo por capa SHALL mostrar, para cada capa, la suma de los aportes de sus nodos de proceso, con sus insumos directos, dividida en insumos, empaque, mano de obra y CIF

#### Scenario: Costo incompleto
- **WHEN** algún nodo del árbol tiene pendientes de costeo, como un insumo sin presentación o un proceso faltante
- **THEN** ese nodo SHALL marcarse como incompleto y la pantalla SHALL listar los pendientes

#### Scenario: Mes cerrado
- **WHEN** el mes elegido está cerrado
- **THEN** los totales SHALL ser los de la foto del cierre, y si la suma del árbol difiere de ellos en más de $0,01, la pantalla SHALL avisarlo

### Requirement: Acceso al detalle desde los reportes de precios
Los reportes Precios sugeridos y Estimaciones SHALL permitir abrir el detalle de costo de cada producto con el mes elegido en el reporte. El detalle SHALL ofrecer volver al reporte de origen sin perder ese mes.

#### Scenario: Entrar desde Precios sugeridos
- **WHEN** un usuario está en Precios sugeridos con noviembre de 2026 elegido y hace clic en un producto
- **THEN** el sistema SHALL abrir el detalle de ese producto para noviembre de 2026

#### Scenario: Volver al reporte
- **WHEN** un usuario entró al detalle desde Estimaciones y pulsa Volver
- **THEN** el sistema SHALL mostrar Estimaciones con el mismo mes

### Requirement: Precios sugeridos muestra solo productos finales
El reporte Precios sugeridos SHALL mostrar por defecto solo los productos de naturaleza Terminado y SHALL ofrecer la opción *Incluir intermedios* para mostrar también los semielaborados. El conteo de productos por debajo del sugerido y la exportación SHALL considerar solo los productos visibles.

#### Scenario: Lista por defecto
- **WHEN** un usuario abre Precios sugeridos
- **THEN** los productos de naturaleza Semielaborado SHALL quedar fuera de la lista

#### Scenario: Incluir intermedios
- **WHEN** un usuario activa *Incluir intermedios*
- **THEN** la lista SHALL mostrar también los semielaborados, marcados como intermedios
