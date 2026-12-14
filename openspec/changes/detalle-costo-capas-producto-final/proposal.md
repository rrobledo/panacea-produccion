# Proposal

## Why

Los reportes **Precios sugeridos** y **Estimaciones** dan el costo de fábrica y el precio de cada producto, pero no explican de dónde sale. Hoy no hay forma de ver, desde ahí, qué semielaborados forman el producto, de qué está hecho cada uno y cuánto aporta cada capa al costo. La pantalla Costeo por Capas tiene el desglose, pero solo un nivel y separada de los precios.

Además, las dos listas mezclan productos finales con intermedios (masas, rellenos y otros semielaborados marcados como producto). Eso agranda la lista con renglones que no tienen precio de venta propio y tapa los productos que importan para fijar precios.

## What Changes

- **Nueva pantalla Detalle de costo del producto** (`/reportes/costo-producto/:id`). Se abre al hacer clic en un producto de Precios sugeridos o de Estimaciones y conserva el mes elegido. Muestra:
  - Los totales del producto: materia prima, empaque, merma general, mano de obra, CIF, costo de fábrica, precio de fábrica y precio sugerido con y sin IVA. Son los mismos números del renglón desde el que se entró.
  - **Gráfico de dependencias por capas**:
    - el producto final, los semielaborados que consume y los semielaborados de esos semielaborados, hasta los insumos puros;
    - organizado en columnas, una por capa;
    - cada nodo indica qué cantidad usa, cuánto aporta por unidad de producto final y qué porcentaje del costo representa.
  - **Gráfico de costo por capa**: una barra por capa, dividida en insumos, empaque, mano de obra y CIF. Es el mismo criterio de capas de la pantalla Costeo por Capas, extendido a todos los niveles.
  - La tabla de incidencia por insumo que ya existe.
  - Un botón **Volver** al reporte de origen, con el mismo mes.
- **Nuevo endpoint** con el árbol de costo de un producto en un mes. Cada nodo trae:
  - su capa;
  - la cantidad consumida;
  - su costo propio (insumos directos, mano de obra y CIF);
  - su aporte por unidad del producto final.
- **Solo productos finales en Precios sugeridos y Estimaciones:** por defecto, las dos listas muestran únicamente los productos de naturaleza Terminado. Un interruptor **Incluir intermedios** vuelve a mostrar los semielaborados.
- Los dos endpoints de esos reportes informan la `naturaleza` de cada producto. El cierre mensual sigue costeando todos los productos, como hasta ahora.

## Capabilities

### New Capabilities
- `costos-detalle-producto`:
  - detalle de costo de un producto armado por capas;
  - árbol de dependencias hasta los insumos puros;
  - aporte de cada capa y de cada nodo al costo de fábrica;
  - acceso desde Precios sugeridos y Estimaciones;
  - filtro de productos finales en Precios sugeridos.

### Modified Capabilities
- `reportes-costos`: el requisito *Estimaciones Report* agrega el filtro de productos finales (con la opción de incluir intermedios) y el acceso al detalle de costo de cada producto.

## Impact

- **Backend** (`panacea-produccion-backend`):
  - `costeo_grafo_service` registra los componentes en cada paso de la recursión, para armar el árbol;
  - endpoint `GET /costos/costeo-grafo/{id}/arbol?periodo=`;
  - `naturaleza` en las filas de `get_precio_productos` y de `get_precios_sugeridos`;
  - tests nuevos.
- **Frontend** (este repo):
  - `CostoProductoCapasPage` y su ruta;
  - componente del diagrama de dependencias, hecho en SVG propio, sin dependencias nuevas;
  - barra apilada por capa con `recharts`, que ya está instalado;
  - enlaces e interruptor *Incluir intermedios* en `PreciosSugeridosPage` y `EstimacionesPage`.
- **Datos:** sin migraciones. El filtro depende de que `naturaleza` esté bien cargada: un intermedio que todavía tiene el valor por defecto `TERMINADO` sigue apareciendo hasta que se lo corrija en Productos.
