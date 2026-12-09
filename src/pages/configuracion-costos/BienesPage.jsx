import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { DataGrid } from '../../components/grid/DataGrid';
import { ErrorState, Field, Modal } from '../../components/ui';
import { useFetch, useList, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyARS } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';
import { mesActual } from './manoObra';

// cif-y-depreciacion (D6): bienes con depreciación lineal. La depreciación del
// mes entra en la tasa CIF; las máquinas ya no tienen tarifa por hora.

const formatFecha = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-AR') : '—');

const BienModal = ({ bien, onClose, onGuardado }) => {
  const toast = useToast();
  const { items: maquinas } = useList('/costos/maquinas', { limit: 500 });
  const [valores, setValores] = useState({
    nombre: bien?.nombre || '',
    maquina_id: bien?.maquina_id ? String(bien.maquina_id) : '',
    valor_compra: bien ? String(bien.valor_compra) : '',
    valor_residual: bien ? String(bien.valor_residual) : '0',
    vida_util_meses: bien ? String(bien.vida_util_meses) : '',
    fecha_alta: bien?.fecha_alta || '',
    fecha_baja: bien?.fecha_baja || '',
  });
  const set = (campo) => (e) => setValores(v => ({ ...v, [campo]: e.target.value }));

  const compra = Number(valores.valor_compra);
  const residual = Number(valores.valor_residual);
  const vida = Number(valores.vida_util_meses);
  const errorResidual = valores.valor_compra !== '' && residual > compra ? 'No puede superar el valor de compra' : null;
  const errorBaja = valores.fecha_baja && valores.fecha_alta && valores.fecha_baja < valores.fecha_alta
    ? 'No puede ser anterior al alta' : null;
  const valido = valores.nombre.trim() && valores.valor_compra !== '' && compra >= 0 && residual >= 0
    && Number.isInteger(vida) && vida > 0 && valores.fecha_alta && !errorResidual && !errorBaja;
  const mensual = valido ? (compra - residual) / vida : null;

  const { mutate, loading } = useMutation(
    () => {
      const body = {
        nombre: valores.nombre,
        maquina_id: valores.maquina_id ? Number(valores.maquina_id) : null,
        valor_compra: compra,
        valor_residual: residual,
        vida_util_meses: vida,
        fecha_alta: valores.fecha_alta,
        fecha_baja: valores.fecha_baja || null,
      };
      return bien ? api.put(`/costos/configuracion/bienes/${bien.id}`, body) : api.post('/costos/configuracion/bienes', body);
    },
    {
      onSuccess: () => { toast.success(bien ? 'Bien actualizado' : 'Bien agregado'); onGuardado(); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar el bien'),
    },
  );

  return (
    <Modal
      open onClose={onClose} title={bien ? `Editar ${bien.nombre}` : 'Nuevo bien'}
      footer={(
        <div className="flex justify-end gap-2">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancelar</button>
          <button className="btn btn-primary" disabled={!valido || loading} onClick={() => mutate().catch(() => {})}>
            {loading ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      )}
    >
      <div className="form-row">
        <Field label="Nombre" required size="md">
          <input className="form-input" value={valores.nombre} onChange={set('nombre')} />
        </Field>
        <Field label="Máquina" hint="Opcional" size="md">
          <select className="form-select" value={valores.maquina_id} onChange={set('maquina_id')}>
            <option value="">Sin máquina</option>
            {maquinas.map(m => <option key={m.id} value={m.id}>{m.codigo} · {m.nombre}</option>)}
          </select>
        </Field>
        <Field label="Valor de compra" required size="sm">
          <input className="form-input" type="number" min="0" step="0.01" value={valores.valor_compra} onChange={set('valor_compra')} />
        </Field>
        <Field label="Valor residual" size="sm" error={errorResidual}>
          <input className="form-input" type="number" min="0" step="0.01" value={valores.valor_residual} onChange={set('valor_residual')} />
        </Field>
        <Field label="Vida útil (meses)" required size="sm">
          <input className="form-input" type="number" min="1" step="1" value={valores.vida_util_meses} onChange={set('vida_util_meses')} />
        </Field>
        <Field label="Fecha de alta" required size="sm">
          <input className="form-input" type="date" value={valores.fecha_alta} onChange={set('fecha_alta')} />
        </Field>
        <Field label="Fecha de baja" hint="Deja de depreciar después de ese mes" size="sm" error={errorBaja}>
          <input className="form-input" type="date" value={valores.fecha_baja} onChange={set('fecha_baja')} />
        </Field>
        <Field label="Depreciación mensual" size="sm">
          <input className="form-input" readOnly tabIndex={-1} style={{ background: 'var(--gray-50)' }}
            value={mensual == null ? '—' : formatCurrencyARS(mensual)} />
        </Field>
      </div>
    </Modal>
  );
};

export const BienesPage = () => {
  const [periodo, setPeriodo] = useState(mesActual);
  const [editando, setEditando] = useState(undefined);
  const { data, loading, error, refetch } = useFetch(`/costos/configuracion/bienes?periodo=${periodo}`);
  const { items: maquinas } = useList('/costos/maquinas', { limit: 500 });
  const nombreMaquina = (id) => maquinas.find(m => m.id === id)?.nombre || '—';
  const bienes = data || [];
  const totalMes = bienes.reduce((s, b) => s + b.depreciacion_mes, 0);

  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const money = { cell: ({ getValue }) => formatCurrencyARS(getValue()) };
  const columns = [
    { accessorKey: 'nombre', header: 'Bien' },
    { id: 'maquina', header: 'Máquina', cell: ({ row }) => (row.original.maquina_id ? nombreMaquina(row.original.maquina_id) : '—') },
    { accessorKey: 'valor_compra', header: 'Valor de compra', ...money },
    { accessorKey: 'valor_residual', header: 'Residual', ...money },
    { accessorKey: 'vida_util_meses', header: 'Vida útil (meses)' },
    { accessorKey: 'fecha_alta', header: 'Alta', cell: ({ getValue }) => formatFecha(getValue()) },
    { accessorKey: 'fecha_baja', header: 'Baja', cell: ({ getValue }) => formatFecha(getValue()) },
    { accessorKey: 'depreciacion_mensual', header: 'Depreciación mensual', ...money },
    { accessorKey: 'depreciacion_mes', header: 'Depreciación del mes', ...money },
    { accessorKey: 'meses_restantes', header: 'Meses restantes' },
    {
      id: 'acciones', header: '',
      cell: ({ row }) => (
        <button className="btn btn-ghost btn-icon btn-sm" title="Editar" onClick={() => setEditando(row.original)}>
          <Pencil size={14} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Bienes y depreciación</div>
          <div className="page-subtitle">
            Depreciación del mes: <strong>{formatCurrencyARS(totalMes)}</strong> · entra en la tasa de costos de fábrica
          </div>
        </div>
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <input
            type="month" className="form-input" style={{ width: 180 }} value={periodo}
            onChange={e => e.target.value && setPeriodo(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" onClick={() => setEditando(null)}>
            <Plus size={14} /> Nuevo bien
          </button>
        </div>
      </div>

      <DataGrid columns={columns} data={bienes} loading={loading} title="Bienes" emptyText="No hay bienes cargados" />

      {editando !== undefined && (
        <BienModal
          bien={editando}
          onClose={() => setEditando(undefined)}
          onGuardado={() => { setEditando(undefined); refetch(); }}
        />
      )}
    </div>
  );
};
