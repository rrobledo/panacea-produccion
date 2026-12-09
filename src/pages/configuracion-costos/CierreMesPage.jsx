import { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { DataGrid } from '../../components/grid/DataGrid';
import { ConfirmDialog, ErrorState, PageLoader } from '../../components/ui';
import { MesSelector } from '../../components/costos/MesCostos';
import { useConfirm, useFetch, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';
import { mesActual } from './manoObra';

// cierre-mensual-costos (D8): estado del mes, cerrar y reabrir, y el resumen
// con la variación contra el mes anterior.

const nombreMes = (periodo) => {
  const [anio, mes] = String(periodo).split('-').map(Number);
  return new Date(anio, mes - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
};

const fechaHora = (v) => (v ? new Date(v).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

// Más caro en rojo, más barato en verde.
const Variacion = ({ value, pct }) => {
  if (value == null) return <span style={{ color: 'var(--gray-400)' }}>—</span>;
  if (value === 0) return <span style={{ color: 'var(--gray-500)' }}>0</span>;
  const color = value > 0 ? 'var(--danger)' : 'var(--success)';
  return (
    <span style={{ color, fontWeight: 600 }}>
      {value > 0 ? '+' : ''}{formatCurrencyARS(value)}
      {pct != null && <> ({value > 0 ? '+' : ''}{formatPercent(pct)})</>}
    </span>
  );
};

const money = { cell: ({ getValue }) => formatCurrencyARS(getValue()) };
const variacion = { cell: ({ getValue }) => <Variacion value={getValue()} /> };

const Resumen = ({ periodo, version }) => {
  const { data, loading, error, refetch } = useFetch(`/costos/cierre/${periodo}/resumen`, {}, [version]);
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const columns = [
    { accessorKey: 'producto_nombre', header: 'Producto' },
    { accessorKey: 'categoria', header: 'Categoría' },
    { accessorKey: 'costo_fabrica_anterior', header: 'Mes anterior', ...money },
    { accessorKey: 'costo_fabrica', header: 'Costo fábrica', ...money },
    {
      accessorKey: 'dif', header: 'Variación',
      cell: ({ row }) => <Variacion value={row.original.dif} pct={row.original.dif_pct} />,
    },
    { accessorKey: 'dif_mp', header: 'Δ MP', ...variacion },
    { accessorKey: 'dif_empaque', header: 'Δ Empaque', ...variacion },
    { accessorKey: 'dif_merma', header: 'Δ Merma', ...variacion },
    { accessorKey: 'dif_mo', header: 'Δ MO', ...variacion },
    { accessorKey: 'dif_cif', header: 'Δ CIF', ...variacion },
    { accessorKey: 'precio_local_sugerido_iva', header: 'Sugerido c/IVA', ...money },
    { accessorKey: 'precio_va', header: 'Precio VA', cell: ({ getValue }) => (getValue() == null ? '—' : formatCurrencyARS(getValue())) },
  ];

  return (
    <>
      {data && (
        <p style={{ color: 'var(--gray-500)', margin: '0 0 8px' }}>
          Contra {nombreMes(data.periodo_anterior)}
          {data.anterior_cerrado ? ' (cerrado)' : ' (abierto: calculado con sus valores)'}
        </p>
      )}
      <DataGrid
        columns={columns} data={data?.productos || []} loading={loading} rowKey="producto_id"
        title={`Resumen de ${nombreMes(periodo)}`} showExport emptyText="No hay productos habilitados"
      />
    </>
  );
};

export const CierreMesPage = () => {
  const toast = useToast();
  const [periodo, setPeriodo] = useState(mesActual);
  const [version, setVersion] = useState(0);
  const { data, loading, error, refetch } = useFetch(`/costos/cierre/${periodo}`, {}, [version]);
  const { confirm, dialog, resolve } = useConfirm();

  const accion = (tipo) => () => api.post(`/costos/cierre/${periodo}/${tipo}`);
  const opciones = (texto) => ({
    onSuccess: () => { toast.success(texto); setVersion(v => v + 1); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const cerrar = useMutation(accion('cerrar'), opciones(`Se cerró ${nombreMes(periodo)}`));
  const reabrir = useMutation(accion('reabrir'), opciones(`Se reabrió ${nombreMes(periodo)}`));

  const pedirCierre = async () => {
    const ok = await confirm({
      title: `Cerrar ${nombreMes(periodo)}`,
      message: 'Se guarda el costo de cada producto con los valores de este mes. Después, la mano de obra, '
        + 'los costos de fábrica y los parámetros del mes quedan de solo lectura. Los productos con algo '
        + 'pendiente se guardan igual, con sus pendientes.',
      variant: 'primary',
    });
    if (ok) cerrar.mutate().catch(() => {});
  };
  const pedirReapertura = async () => {
    const ok = await confirm({
      title: `Reabrir ${nombreMes(periodo)}`,
      message: 'Se descarta el costo guardado al cerrar: el mes vuelve a calcularse con los valores actuales '
        + 'de ese mes. Queda registrado quién lo reabrió.',
    });
    if (ok) reabrir.mutate().catch(() => {});
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Cierre del mes</div>
          <div className="page-subtitle">
            Congela el costo de cada producto. Conviene cerrar cada mes al terminarlo: las recetas sin procesos
            no tienen versiones y un mes abierto se costea con la receta de hoy.
          </div>
        </div>
        <MesSelector periodo={periodo} onChange={setPeriodo} cerrado={data?.cerrado} />
      </div>

      {loading && !data && <PageLoader />}
      {error && <ErrorState message={getErrorMessage(error)} onRetry={refetch} />}
      {data && !error && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-body flex items-center justify-between">
            <div>
              <span className={`badge ${data.cerrado ? 'badge-gray' : 'badge-success'}`}>
                {data.cerrado ? <><Lock size={12} /> Cerrado</> : <><Unlock size={12} /> Abierto</>}
              </span>
              <span style={{ marginLeft: 12, color: 'var(--gray-600)' }}>
                {data.cerrado
                  ? `Cerrado el ${fechaHora(data.cerrado_en)} · ${data.productos} productos`
                    + (data.productos_con_pendientes ? `, ${data.productos_con_pendientes} con pendientes` : '')
                  : 'Se recalcula en cada consulta.'}
                {data.veces_reabierto > 0 && ` · Reabierto ${data.veces_reabierto} vez/veces, la última el ${fechaHora(data.reabierto_en)}`}
              </span>
            </div>
            {data.cerrado ? (
              <button className="btn btn-secondary" disabled={reabrir.loading} onClick={pedirReapertura}>
                <Unlock size={16} /> {reabrir.loading ? 'Reabriendo…' : 'Reabrir'}
              </button>
            ) : (
              <button className="btn btn-primary" disabled={cerrar.loading || data.es_futuro} onClick={pedirCierre}
                title={data.es_futuro ? 'No se puede cerrar un mes futuro' : undefined}>
                <Lock size={16} /> {cerrar.loading ? 'Cerrando…' : 'Cerrar mes'}
              </button>
            )}
          </div>
        </div>
      )}

      <Resumen periodo={periodo} version={version} />

      <ConfirmDialog
        open={!!dialog} title={dialog?.title} message={dialog?.message} variant={dialog?.variant}
        onConfirm={() => resolve(true)} onCancel={() => resolve(false)}
      />
    </div>
  );
};
