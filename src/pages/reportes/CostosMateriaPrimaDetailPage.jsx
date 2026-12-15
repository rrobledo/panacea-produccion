import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MesSelector } from '../../components/costos/MesCostos';
import { mesActual } from '../configuracion-costos/manoObra';
import { PageLoader, ErrorState } from '../../components/ui';
import { useFetch } from '../../hooks';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';

const Stat = ({ label, value }) => (
  <div>
    <div className="form-label">{label}</div>
    <div style={{ fontSize: 16, fontWeight: 600 }}>{value}</div>
  </div>
);

export const CostosMateriaPrimaDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const periodo = searchParams.get('periodo') || mesActual();
  const { data, loading, error, refetch } = useFetch(`/costos/costos_materia_prima/${id}?periodo=${periodo}`);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const detalle = data?.detalle_costo || [];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">{data?.producto_nombre}</div>
          <div className="page-subtitle">
            {data?.costeo_por_capas
              ? 'Costo por procesos: cada insumo con su incidencia, aunque esté dentro de una masa'
              : 'Detalle de costo de materia prima'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <MesSelector periodo={periodo} onChange={p => setSearchParams({ periodo: p })} cerrado={data?.cerrado} />
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/reportes/costo-materia-prima')}>Volver</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body grid-3">
          <Stat label="Lote Producción" value={data?.lote_produccion} />
          <Stat label="Tiempo Producción (min)" value={data?.tiempo_produccion} />
          <Stat label="Precio Actual" value={formatCurrencyARS(data?.precio_actual)} />
          <Stat label="Costo MP" value={formatCurrencyARS(data?.costo_unitario_mp)} />
          <Stat label="Costo MO" value={formatCurrencyARS(data?.costo_unitario_mo)} />
          <Stat label="Costo de fábrica (CIF)" value={formatCurrencyARS(data?.costo_unitario_fab)} />
          <Stat label="Margen Utilidad MP" value={formatPercent(data?.margen_utilidad)} />
          <Stat label="Costo Empaque" value={formatCurrencyARS(data?.costo_unitario_empaque)} />
          <Stat
            label={`Merma general (${formatPercent(data?.pct_merma_general)})`}
            value={formatCurrencyARS(data?.costo_unitario_merma)}
          />
          <Stat label="Costo Lote Producción" value={formatCurrencyARS(data?.costo_lote_mp)} />
          <Stat label="Venta Estimada Mensual" value={formatCurrencyARS(data?.venta_estimada_mensual)} />
          <Stat label="Costo Estimado Mensual" value={formatCurrencyARS(data?.costo_estimado_mensual)} />
          <Stat label="Utilidad Mensual" value={formatPercent(data?.utilidad_mensual)} />
        </div>
      </div>

      {/* costo-fabrica-y-precios-sugeridos: costo completo y precios, por unidad y sin IVA salvo indicación. */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3 className="card-title">Costo de fábrica y precios sugeridos</h3></div>
        <div className="card-body grid-3">
          <Stat label="Costo de fábrica" value={formatCurrencyARS(data?.costo_unitario_fabrica)} />
          <Stat
            label={`Precio de fábrica (+${formatPercent(data?.pct_fabrica)})`}
            value={formatCurrencyARS(data?.precio_fabrica)}
          />
          <Stat
            label={`Precio sugerido local (+${formatPercent(data?.pct_locales)})`}
            value={formatCurrencyARS(data?.precio_local_sugerido)}
          />
          <Stat
            label={`Precio sugerido local con IVA (${formatPercent(data?.pct_iva)})`}
            value={formatCurrencyARS(data?.precio_local_sugerido_iva)}
          />
        </div>
      </div>

      {data?.pendientes_costeo?.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderLeft: '3px solid var(--warning, #B26B15)' }}>
          <div className="card-body">
            <p style={{ marginTop: 0 }}>
              El costo puede estar incompleto. Falta esto:
            </p>
            <ul style={{ margin: 0, paddingLeft: '1.2em' }}>
              {data.pendientes_costeo.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            {data?.costeo_por_capas ? 'Composición del costo' : 'Detalle de Insumos'}
          </h3>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Concepto</th><th>Cantidad</th><th>Costo</th><th>% del Total</th></tr></thead>
            <tbody>
              {detalle.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--gray-400)' }}>Sin datos</td></tr>
              ) : detalle.map((d, i) => (
                <tr key={i}>
                  <td>
                    {d.insumo_nombre}
                    {d.tipo === 'SEMIELABORADO' && (
                      <span className="badge badge-warning" style={{ marginLeft: 8 }}>Semielaborado</span>
                    )}
                    {d.categoria === 'EMPAQUE' && (
                      <span className="badge badge-primary" style={{ marginLeft: 8 }}>Empaque</span>
                    )}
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
