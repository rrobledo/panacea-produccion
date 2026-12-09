import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { DataGrid } from '../../components/grid/DataGrid';
import { PageLoader, ErrorState, ConfirmDialog, Modal, Field } from '../../components/ui';
import { useList, useMutation, useConfirm } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyARS, formatPrecioUnitario } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';
import { describirCompra, formatFecha } from './preciosInsumo';

// historico-precios-insumos (D7, D9): las compras proponen precios y acá se
// aprueban o rechazan. Ninguna compra cambia un precio por sí sola.

const Variacion = ({ value }) => {
  if (value == null) return '—';
  const color = value > 0 ? 'var(--danger, #dc2626)' : value < 0 ? 'var(--success, #16a34a)' : undefined;
  return <span style={{ color, fontWeight: 600 }}>{value > 0 ? '+' : ''}{value.toLocaleString('es-AR')}%</span>;
};

const AprobarModal = ({ propuesta, onClose, onAprobado }) => {
  const toast = useToast();
  const [precio, setPrecio] = useState(String(propuesta.precio));
  const [presentacion, setPresentacion] = useState(propuesta.presentacion_cantidad == null ? '' : String(propuesta.presentacion_cantidad));
  const [vigenteDesde, setVigenteDesde] = useState(propuesta.vigente_desde);

  const p = Number(precio);
  const q = Number(presentacion);
  const valido = precio !== '' && p >= 0 && q > 0 && vigenteDesde;
  const unitario = q > 0 && Number.isFinite(p) ? p / q : null;

  const { mutate, loading } = useMutation(
    () => api.post(`/costos/insumos/precios/${propuesta.id}/aprobar`, {
      precio: p, presentacion_cantidad: q, vigente_desde: vigenteDesde,
    }),
    {
      onSuccess: () => { toast.success(`Precio de "${propuesta.insumo_nombre}" aprobado`); onAprobado(); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al aprobar el precio'),
    },
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={`Aprobar precio · ${propuesta.insumo_nombre}`}
      footer={(
        <div className="flex justify-end gap-2">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancelar</button>
          <button className="btn btn-primary" onClick={() => mutate().catch(() => {})} disabled={!valido || loading}>
            <Check size={16} /> {loading ? 'Aprobando…' : 'Aprobar'}
          </button>
        </div>
      )}
    >
      <p style={{ marginTop: 0, color: 'var(--gray-500)' }}>
        {describirCompra(propuesta)}. Precio actual: {formatCurrencyARS(propuesta.precio_actual)} por{' '}
        {propuesta.presentacion_actual == null ? '—' : Number(propuesta.presentacion_actual).toLocaleString('es-AR')}{' '}
        {propuesta.unidad_medida} ({formatPrecioUnitario(propuesta.precio_unitario_actual)} por {propuesta.unidad_medida}).
      </p>
      <div className="form-row">
        <Field label="Precio de la presentación" required size="sm">
          <input className="form-input" type="number" step="0.01" min="0" value={precio} onChange={e => setPrecio(e.target.value)} />
        </Field>
        <Field label="Presentación" required size="sm" error={presentacion !== '' && !(q > 0) ? 'Debe ser mayor que cero' : undefined}>
          <input className="form-input" type="number" step="any" min="0" value={presentacion}
            placeholder={`${propuesta.unidad_medida} por presentación`} onChange={e => setPresentacion(e.target.value)} />
        </Field>
        <Field label="Vigente desde" required size="sm">
          <input className="form-input" type="date" value={vigenteDesde} onChange={e => setVigenteDesde(e.target.value)} />
        </Field>
        <Field label={`Precio unitario (por ${propuesta.unidad_medida})`} size="sm">
          <input className="form-input" readOnly tabIndex={-1} style={{ background: 'var(--gray-50)' }}
            value={unitario == null ? '—' : formatPrecioUnitario(unitario)} />
        </Field>
      </div>
    </Modal>
  );
};

export const PreciosPropuestosPage = () => {
  const toast = useToast();
  const { items, loading, error, refetch } = useList('/costos/insumos/precios-propuestos');
  const { confirm, dialog, resolve } = useConfirm();
  const [aprobando, setAprobando] = useState(null);

  const { mutate: rechazar } = useMutation((id) => api.post(`/costos/insumos/precios/${id}/rechazar`), {
    onSuccess: () => { toast.success('Precio rechazado'); refetch(); },
    onError: (e) => toast.error(getErrorMessage(e) || 'Error al rechazar el precio'),
  });

  const handleRechazar = async (row) => {
    const ok = await confirm({
      title: 'Rechazar precio',
      message: `¿Rechazar el precio propuesto para "${row.insumo_nombre}"? El precio del insumo no cambia.`,
    });
    if (ok) rechazar(row.id).catch(() => {});
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const columns = [
    { accessorKey: 'insumo_nombre', header: 'Insumo' },
    { id: 'compra', header: 'Compra', accessorFn: (r) => describirCompra(r) },
    { accessorKey: 'vigente_desde', header: 'Vigente desde', cell: ({ getValue }) => formatFecha(getValue()) },
    {
      id: 'actual', header: 'Precio unitario actual', accessorFn: (r) => r.precio_unitario_actual,
      cell: ({ row }) => formatPrecioUnitario(row.original.precio_unitario_actual),
    },
    {
      accessorKey: 'precio', header: 'Precio propuesto',
      cell: ({ row }) => `${formatCurrencyARS(row.original.precio)} por ${row.original.presentacion_cantidad == null ? '—' : Number(row.original.presentacion_cantidad).toLocaleString('es-AR')} ${row.original.unidad_medida}`,
    },
    {
      accessorKey: 'precio_unitario', header: 'Precio unitario propuesto',
      cell: ({ getValue }) => formatPrecioUnitario(getValue()),
    },
    { accessorKey: 'variacion_pct', header: 'Variación', cell: ({ getValue }) => <Variacion value={getValue()} /> },
    {
      id: 'actions', header: '',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setAprobando(row.original)}><Check size={14} /> Aprobar</button>
          <button className="btn btn-ghost btn-sm text-danger" onClick={() => handleRechazar(row.original)}><X size={14} /> Rechazar</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Precios propuestos</div>
          <div className="page-subtitle">Precios de insumos que trajeron las compras, sin IVA. Ninguno se aplica hasta aprobarlo.</div>
        </div>
      </div>

      <DataGrid columns={columns} data={items} loading={loading} title="Precios propuestos" emptyText="No hay precios pendientes de aprobación" />

      {aprobando && (
        <AprobarModal
          key={aprobando.id}
          propuesta={aprobando}
          onClose={() => setAprobando(null)}
          onAprobado={() => { setAprobando(null); refetch(); }}
        />
      )}

      <ConfirmDialog
        open={!!dialog}
        title={dialog?.title}
        message={dialog?.message}
        onConfirm={() => resolve(true)}
        onCancel={() => resolve(false)}
      />
    </div>
  );
};
