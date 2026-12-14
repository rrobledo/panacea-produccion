import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { MesSelector } from '../../components/costos/MesCostos';
import { filtrarFinales, urlDetalleCosto, useFiltroReporte } from '../../components/costos/reporteCostos';
import { IncluirIntermedios, NombreProducto } from '../../components/costos/FiltroFinales';
import { DataGrid } from '../../components/grid/DataGrid';
import { ErrorState } from '../../components/ui';
import { useFetch } from '../../hooks';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';

// costo-fabrica-y-precios-sugeridos (D6): costo de fábrica, precios sugeridos
// y comparación con el precio actual de los locales (con IVA).

const money = { cell: ({ getValue }) => formatCurrencyARS(getValue()) };

const Diferencia = ({ value }) => {
  if (value == null) return '—';
  const color = value < 0 ? 'var(--danger)' : 'var(--success)';
  return <span style={{ color, fontWeight: 600 }}>{value > 0 ? '+' : ''}{formatPercent(value)}</span>;
};

const precioLocal = (precio) => (precio == null ? '—' : formatCurrencyARS(precio));

export const PreciosSugeridosPage = () => {
  const navigate = useNavigate();
  const { periodo, setPeriodo, intermedios, setIntermedios } = useFiltroReporte();
  const { data, loading, error, refetch } = useFetch(`/costos/precios-sugeridos?periodo=${periodo}`);

  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  // Solo los productos finales, salvo que se pidan los intermedios
  // (detalle-costo-capas-producto-final D6); el conteo y el export, sobre lo visible.
  const filas = filtrarFinales(data || [], intermedios);
  const debajo = filas.filter(f => f.debajo_sugerido).length;
  const cerrado = filas.some(f => f.cerrado);

  const columns = [
    {
      accessorKey: 'producto_nombre', header: 'Producto',
      cell: ({ row }) => (
        <span>
          <NombreProducto
            fila={row.original}
            style={row.original.debajo_sugerido ? { color: 'var(--danger)', fontWeight: 600 } : undefined}
          />
          {row.original.pendientes.length > 0 && (
            <span title={row.original.pendientes.join('\n')} style={{ marginLeft: 6, color: 'var(--warning)' }}>
              <AlertTriangle size={14} style={{ verticalAlign: 'middle' }} />
            </span>
          )}
        </span>
      ),
    },
    { accessorKey: 'categoria', header: 'Categoría' },
    { accessorKey: 'costo_unitario_mp', header: 'MP', ...money },
    { accessorKey: 'costo_unitario_empaque', header: 'Empaque', ...money },
    { accessorKey: 'costo_unitario_mo', header: 'MO', ...money },
    { accessorKey: 'costo_unitario_fab', header: 'CIF', ...money },
    { accessorKey: 'costo_unitario_fabrica', header: 'Costo fábrica', ...money },
    { accessorKey: 'precio_fabrica', header: 'Precio fábrica', ...money },
    { accessorKey: 'precio_local_sugerido', header: 'Sugerido local', ...money },
    {
      accessorKey: 'precio_local_sugerido_iva', header: 'Sugerido c/IVA',
      cell: ({ getValue }) => <strong>{formatCurrencyARS(getValue())}</strong>,
    },
    { accessorKey: 'precio_va', header: 'Precio VA', cell: ({ getValue }) => precioLocal(getValue()) },
    { accessorKey: 'dif_va_pct', header: 'Dif. VA', cell: ({ getValue }) => <Diferencia value={getValue()} /> },
    { accessorKey: 'precio_cp', header: 'Precio CP', cell: ({ getValue }) => precioLocal(getValue()) },
    { accessorKey: 'dif_cp_pct', header: 'Dif. CP', cell: ({ getValue }) => <Diferencia value={getValue()} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Precios sugeridos</div>
          <div className="page-subtitle">
            Costo de fábrica y precios con los porcentajes del mes, comparados con el precio de los locales (con IVA)
            {debajo > 0 && <> · <strong style={{ color: 'var(--danger)' }}>{debajo} producto(s) por debajo del sugerido</strong></>}
          </div>
        </div>
        <MesSelector periodo={periodo} onChange={setPeriodo} cerrado={cerrado} />
      </div>
      <DataGrid
        columns={columns} data={filas} loading={loading} rowKey="producto_id"
        title="Precios sugeridos" showExport emptyText="No hay productos habilitados"
        actions={<IncluirIntermedios value={intermedios} onChange={setIntermedios} />}
        onRowClick={f => navigate(urlDetalleCosto(f.producto_id, { periodo, intermedios, desde: 'precios-sugeridos' }))}
      />
    </div>
  );
};
