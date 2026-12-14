import { useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { MesSelector } from '../../components/costos/MesCostos';
import { CostoPorCapa } from '../../components/costos/CostoPorCapa';
import { DiagramaCapas } from '../../components/costos/DiagramaCapas';
import { urlReporte } from '../../components/costos/reporteCostos';
import { mesActual } from '../configuracion-costos/manoObra';
import { PageLoader, ErrorState } from '../../components/ui';
import { useFetch } from '../../hooks';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';

// detalle-costo-capas-producto-final: de qué está hecho el costo de fábrica
// de un producto, capa por capa. Se entra desde Precios sugeridos o
// Estimaciones y Volver regresa con el mismo mes y filtro.

const Stat = ({ label, value, fuerte }) => (
  <div>
    <div className="form-label">{label}</div>
    <div style={{ fontSize: fuerte ? 18 : 16, fontWeight: 600 }}>{value}</div>
  </div>
);

const nombresPorCapa = (arbol) => {
  const nombres = {};
  const visitar = (n) => {
    if (n.tipo === 'INSUMO') return;
    (nombres[n.capa] ||= []).push(n.nombre);
    n.hijos.forEach(visitar);
  };
  visitar(arbol);
  return Object.fromEntries(Object.entries(nombres).map(([c, l]) => [c, [...new Set(l)].join(', ')]));
};

const pendientesDe = (arbol) => {
  const lista = [];
  const visitar = (n) => {
    lista.push(...(n.pendientes || []));
    n.hijos.forEach(visitar);
  };
  visitar(arbol);
  return [...new Set(lista)];
};

export const CostoProductoCapasPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const periodo = sp.get('periodo') || mesActual();
  const intermedios = sp.get('intermedios') === '1';
  const desde = sp.get('desde') || 'precios-sugeridos';
  const { data, loading, error, refetch } = useFetch(`/costos/costeo-grafo/${id}/arbol?periodo=${periodo}`);

  const nombres = useMemo(() => (data ? nombresPorCapa(data.arbol) : {}), [data]);
  const pendientes = useMemo(() => (data ? pendientesDe(data.arbol) : []), [data]);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const t = data.totales;
  const costoFabrica = t.costo_unitario_fabrica;
  const detalle = t.detalle_costo || [];
  const cambiarMes = (p) => {
    const siguiente = new URLSearchParams(sp);
    siguiente.set('periodo', p);
    setSp(siguiente, { replace: true });
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">{t.producto_nombre}</div>
          <div className="page-subtitle">
            {data.costeo_por_capas
              ? 'Costo de fábrica por capas: de los insumos al producto final, por unidad y sin IVA'
              : 'Se costea por receta, sin procesos: una sola capa con sus insumos'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <MesSelector periodo={periodo} onChange={cambiarMes} cerrado={data.cerrado} />
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(urlReporte(desde, { periodo, intermedios }))}>
            Volver
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body grid-4">
          <Stat label="Materia prima" value={formatCurrencyARS(t.costo_unitario_mp)} />
          <Stat label="Empaque" value={formatCurrencyARS(t.costo_unitario_empaque)} />
          <Stat label={`Merma general (${formatPercent(t.pct_merma_general)})`} value={formatCurrencyARS(t.costo_unitario_merma)} />
          <Stat label="Mano de obra" value={formatCurrencyARS(t.costo_unitario_mo)} />
          <Stat label="CIF" value={formatCurrencyARS(t.costo_unitario_fab)} />
          <Stat label="Costo de fábrica" value={formatCurrencyARS(costoFabrica)} fuerte />
          <Stat label={`Precio de fábrica (+${formatPercent(t.pct_fabrica)})`} value={formatCurrencyARS(t.precio_fabrica)} />
          <Stat label={`Sugerido local (+${formatPercent(t.pct_locales)})`} value={formatCurrencyARS(t.precio_local_sugerido)} />
          <Stat label={`Sugerido local con IVA (${formatPercent(t.pct_iva)})`} value={formatCurrencyARS(t.precio_local_sugerido_iva)} fuerte />
        </div>
      </div>

      {Math.abs(data.diferencia) > 0.01 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: '3px solid var(--warning)' }}>
          <div className="card-body">
            <AlertTriangle size={14} style={{ verticalAlign: 'middle', color: 'var(--warning)' }} />{' '}
            Las capas suman {formatCurrencyARS(costoFabrica - data.diferencia)} y el costo de fábrica
            {data.cerrado ? ' guardado al cerrar el mes' : ''} es {formatCurrencyARS(costoFabrica)}.
            {data.cerrado && ' Algo cambió después del cierre que el cálculo del mes no fija.'}
          </div>
        </div>
      )}

      {pendientes.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: '3px solid var(--warning)' }}>
          <div className="card-body">
            <p style={{ marginTop: 0 }}>El costo puede estar incompleto. Falta esto:</p>
            <ul style={{ margin: 0, paddingLeft: '1.2em' }}>
              {pendientes.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Dependencias por capa</h3>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
              Cada tarjeta muestra lo que ese componente le cuesta a una unidad del producto final, con todo lo que trae adentro.
              Pasá el mouse para ver el camino y el desglose.
            </p>
          </div>
        </div>
        <div className="card-body">
          <DiagramaCapas arbol={data.arbol} costoFabrica={costoFabrica} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Costo por capa</h3>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
              Cada capa con sus insumos directos, su mano de obra y su CIF, por unidad del producto final
            </p>
          </div>
        </div>
        <div className="card-body">
          <CostoPorCapa capas={data.capas} merma={data.merma_general} total={costoFabrica} nombres={nombres} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Incidencia por insumo (por lote de {t.lote_produccion})</h3>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Insumo</th><th>Cantidad</th><th>Costo</th><th>% del total</th></tr></thead>
            <tbody>
              {detalle.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--gray-400)' }}>Sin datos</td></tr>
              ) : detalle.map((d, i) => (
                <tr key={i}>
                  <td>
                    {d.insumo_nombre}
                    {d.categoria === 'EMPAQUE' && <span className="badge badge-primary" style={{ marginLeft: 8 }}>Empaque</span>}
                  </td>
                  <td>{d.cantidad}</td>
                  <td>{formatCurrencyARS(d.costo_individual)}</td>
                  <td>{formatPercent(d.porcentaje_del_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
