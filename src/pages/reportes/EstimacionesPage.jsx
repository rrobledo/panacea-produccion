import { useNavigate } from 'react-router-dom';
import { DataGrid } from '../../components/grid/DataGrid';
import { ErrorState } from '../../components/ui';
import { useFetch } from '../../hooks';
import { formatCurrencyARS } from '../../utils/format';
import { MesSelector } from '../../components/costos/MesCostos';
import { filtrarFinales, urlDetalleCosto, useFiltroReporte } from '../../components/costos/reporteCostos';
import { IncluirIntermedios, NombreProducto } from '../../components/costos/FiltroFinales';
import { getErrorMessage } from '../../utils/errorMessage';

const money = { cell: ({ getValue }) => formatCurrencyARS(getValue()) };

export const EstimacionesPage = () => {
  // El mes fija el plan y el costo (cierre-mensual-costos D7).
  const navigate = useNavigate();
  const { periodo, setPeriodo, intermedios, setIntermedios } = useFiltroReporte();
  const { data, loading, error, refetch } = useFetch(`/costos/precio_productos?periodo=${periodo}`);
  const cerrado = (data || []).some(f => f.cerrado);

  // Solo los productos finales, salvo que se pidan los intermedios
  // (detalle-costo-capas-producto-final D6).
  const filas = filtrarFinales(data || [], intermedios);

  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const columns = [
    {
      accessorKey: 'producto_nombre', header: 'Producto',
      cell: ({ row }) => <NombreProducto fila={row.original} />,
    },
    { accessorKey: 'costo_unitario_mp', header: 'Costo MP', ...money },
    { accessorKey: 'costo_unitario_mo', header: 'Costo MO', ...money },
    // Costo de fábrica = CIF absorbido por horas de mano de obra
    // (cif-y-depreciacion); ya no reparte 15.000.000 fijos.
    { accessorKey: 'costo_unitario_fab_new', header: 'Costo Fabricación', ...money },
    { accessorKey: 'costo_total_new', header: 'Costo Total', ...money },
    { accessorKey: 'precio_sugerido', header: 'Precio Fabricación', ...money },
    { accessorKey: 'precio_sugerido_final', header: 'Precio Sugerido Local', ...money },
    { accessorKey: 'precio_va', header: 'Precio Local', ...money },
    { accessorKey: 'plan', header: 'Plan' },
    { accessorKey: 'ganancia_fab_new', header: 'Ganancia Fabricación', ...money },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Estimaciones</div>
          <div className="page-subtitle">Costos y precios estimados por producto</div>
        </div>
        <MesSelector periodo={periodo} onChange={setPeriodo} cerrado={cerrado} />
      </div>

      <DataGrid
        columns={columns} data={filas} loading={loading} title="Estimaciones" showExport
        rowKey="producto_id" emptyText="No hay estimaciones disponibles"
        actions={<IncluirIntermedios value={intermedios} onChange={setIntermedios} />}
        onRowClick={f => navigate(urlDetalleCosto(f.producto_id, { periodo, intermedios, desde: 'estimaciones' }))}
      />
    </div>
  );
};
