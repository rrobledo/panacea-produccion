import { useSearchParams } from 'react-router-dom';
import { mesActual } from '../../pages/configuracion-costos/manoObra';

// detalle-costo-capas-producto-final (D6 y D7): mes, filtro de intermedios y
// enlace al detalle por capas, compartidos por Precios sugeridos y
// Estimaciones. Viven en la query string para que Volver los conserve.

export const RUTA_REPORTE = {
  'precios-sugeridos': '/reportes/precios-sugeridos',
  estimaciones: '/reportes/estimaciones',
};

const query = ({ periodo, intermedios }) => {
  const sp = new URLSearchParams({ periodo });
  if (intermedios) sp.set('intermedios', '1');
  return sp.toString();
};

export const urlDetalleCosto = (productoId, { periodo, intermedios, desde }) =>
  `/reportes/costo-producto/${productoId}?${query({ periodo, intermedios })}&desde=${desde}`;

export const urlReporte = (desde, { periodo, intermedios }) =>
  `${RUTA_REPORTE[desde] || RUTA_REPORTE['precios-sugeridos']}?${query({ periodo, intermedios })}`;

export const useFiltroReporte = () => {
  const [sp, setSp] = useSearchParams();
  const periodo = sp.get('periodo') || mesActual();
  const intermedios = sp.get('intermedios') === '1';
  const actualizar = (cambios) => {
    const siguiente = { periodo, intermedios, ...cambios };
    setSp(query(siguiente), { replace: true });
  };
  return {
    periodo,
    intermedios,
    setPeriodo: (p) => actualizar({ periodo: p }),
    setIntermedios: (v) => actualizar({ intermedios: v }),
  };
};

export const esFinal = (fila) => fila.naturaleza === 'TERMINADO';

export const filtrarFinales = (filas, intermedios) => (intermedios ? filas : filas.filter(esFinal));
