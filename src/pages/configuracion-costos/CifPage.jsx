import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Save } from 'lucide-react';
import { PageLoader, ErrorState, Field, Modal } from '../../components/ui';
import { AvisoMesCerrado, SoloLectura } from '../../components/costos/MesCostos';
import { useEstadoMes } from '../../components/costos/useEstadoMes';
import { useFetch, useList, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyARS } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';
import { mesActual } from './manoObra';
import { CATEGORIAS_CIF, calcularTasa } from './cif';

// cif-y-depreciacion (D6): costos indirectos de fábrica del mes. La tasa por
// hora = (CIF + depreciación) ÷ horas normales, y cada producto la absorbe
// por sus horas de mano de obra.

const ESTIMADO = { color: 'var(--gray-400)', fontStyle: 'italic' };

const Resultado = ({ label, value, destacado, children }) => (
  <div style={{ flex: 1, minWidth: 170 }}>
    <div style={{ color: 'var(--gray-500)', fontSize: 13 }}>{label}</div>
    <div style={{ fontSize: destacado ? 24 : 18, fontWeight: 700 }}>{value}</div>
    {children}
  </div>
);

const ItemModal = ({ item, onClose, onGuardado }) => {
  const toast = useToast();
  const { items: itemsGasto } = useList('/costos/items-gasto', { limit: 500 });
  const [nombre, setNombre] = useState(item?.nombre || '');
  const [categoria, setCategoria] = useState(item?.categoria || 'SERVICIOS');
  const [itemGastoId, setItemGastoId] = useState(item?.item_gasto_id ? String(item.item_gasto_id) : '');
  const [activo, setActivo] = useState(item?.activo ?? true);

  const { mutate, loading } = useMutation(
    () => {
      const body = {
        nombre, categoria, activo, orden: item?.orden ?? 1000,
        item_gasto_id: itemGastoId ? Number(itemGastoId) : null,
      };
      return item
        ? api.put(`/costos/configuracion/cif/items/${item.cif_item_id}`, body)
        : api.post('/costos/configuracion/cif/items', body);
    },
    {
      onSuccess: () => { toast.success(item ? 'Ítem actualizado' : 'Ítem agregado'); onGuardado(); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar el ítem'),
    },
  );

  return (
    <Modal
      open onClose={onClose} title={item ? `Editar ${item.nombre}` : 'Nuevo ítem de costos de fábrica'}
      footer={(
        <div className="flex justify-end gap-2">
          <button className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancelar</button>
          <button className="btn btn-primary" disabled={!nombre.trim() || loading} onClick={() => mutate().catch(() => {})}>
            {loading ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      )}
    >
      <div className="form-row">
        <Field label="Nombre" required size="md">
          <input className="form-input" value={nombre} onChange={e => setNombre(e.target.value)} />
        </Field>
        <Field label="Categoría" required size="sm">
          <select className="form-select" value={categoria} onChange={e => setCategoria(e.target.value)}>
            {CATEGORIAS_CIF.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Ítem de gasto de compras" hint="Para sugerir el importe desde las facturas del mes" size="md">
          <select className="form-select" value={itemGastoId} onChange={e => setItemGastoId(e.target.value)}>
            <option value="">Sin vincular</option>
            {itemsGasto.map(g => <option key={g.id} value={g.id}>{g.nombre}</option>)}
          </select>
        </Field>
        <Field label="Activo" size="xs">
          <input type="checkbox" checked={activo} onChange={e => setActivo(e.target.checked)} />
        </Field>
      </div>
    </Modal>
  );
};

const CifForm = ({ data, periodo, onGuardado, onEditarItem }) => {
  const toast = useToast();
  const [importes, setImportes] = useState(() => Object.fromEntries(
    data.items.map(i => [i.cif_item_id, { importe: String(i.importe), estimado: i.estimado }]),
  ));
  const [horas, setHoras] = useState(data.horas_normales_guardadas ? String(data.horas_normales) : '');
  const horasPorDefecto = data.horas_normales_guardadas ? null : data.horas_normales;

  // Un ítem inactivo sin importe propio del mes no cuenta (ni se guarda).
  const cuenta = (i) => i.activo || !importes[i.cif_item_id].estimado;
  const calculo = calcularTasa({
    importes: data.items.filter(cuenta).map(i => importes[i.cif_item_id].importe),
    depreciacion: data.total_depreciacion,
    horas: horas === '' ? horasPorDefecto : horas,
  });

  const cambiar = (id, importe) => setImportes(prev => ({ ...prev, [id]: { importe, estimado: false } }));

  const { mutate: guardar, loading } = useMutation(
    () => api.put('/costos/configuracion/cif', {
      importes: data.items.filter(i => i.activo || !importes[i.cif_item_id].estimado).map(i => ({
        cif_item_id: i.cif_item_id, importe: Number(importes[i.cif_item_id].importe) || 0,
      })),
      horas_normales_mes: horas === '' ? null : Number(horas),
    }, { params: { periodo } }),
    {
      onSuccess: (res) => { toast.success('Costos de fábrica del mes guardados'); onGuardado(res.data); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar'),
    },
  );

  const valido = Object.values(importes).every(v => v.importe !== '' && Number(v.importe) >= 0)
    && (horas === '' || Number(horas) > 0);

  const categorias = CATEGORIAS_CIF.filter(c => data.items.some(i => i.categoria === c.value));

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <span className="card-title">Ítems del mes</span>
          <button className="btn btn-secondary btn-sm" onClick={() => onEditarItem(null)}>
            <Plus size={14} /> Nuevo ítem
          </button>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Ítem</th><th>Importe del mes (sin IVA)</th><th>Compras del mes</th><th></th></tr>
            </thead>
            <tbody>
              {categorias.map(c => [
                <tr key={c.value}><td colSpan={4} style={{ fontWeight: 600, background: 'var(--gray-50)' }}>{c.label}</td></tr>,
                ...data.items.filter(i => i.categoria === c.value).map(i => {
                  const v = importes[i.cif_item_id];
                  return (
                    <tr key={i.cif_item_id} style={i.activo ? undefined : { opacity: 0.5 }}>
                      <td>{i.nombre}{!i.activo && ' (inactivo)'}</td>
                      <td>
                        <input
                          type="number" min="0" step="0.01" className="form-input"
                          style={{ width: 160, ...(v.estimado ? ESTIMADO : {}) }}
                          value={v.importe} disabled={!cuenta(i)}
                          onChange={e => cambiar(i.cif_item_id, e.target.value)}
                        />
                        {v.estimado && <span style={{ ...ESTIMADO, marginLeft: 8 }}>Estimado</span>}
                      </td>
                      <td>
                        {i.sugerido != null && Number(v.importe) !== i.sugerido ? (
                          <button className="btn btn-ghost btn-sm" onClick={() => cambiar(i.cif_item_id, String(i.sugerido))}>
                            Usar {formatCurrencyARS(i.sugerido)} de compras
                          </button>
                        ) : i.sugerido != null ? formatCurrencyARS(i.sugerido) : '—'}
                      </td>
                      <td>
                        <button className="btn btn-ghost btn-icon btn-sm" title="Editar ítem" onClick={() => onEditarItem(i)}>
                          <Pencil size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                }),
              ])}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body form-row">
          <Field
            label="Horas normales del mes" size="sm"
            hint={horasPorDefecto != null ? `Vacío = horas productivas de mano de obra (${horasPorDefecto.toLocaleString('es-AR')})` : 'Vacío = horas productivas de mano de obra'}
          >
            <input
              type="number" min="0" step="any" className="form-input" value={horas}
              placeholder={horasPorDefecto != null ? String(horasPorDefecto) : ''}
              onChange={e => setHoras(e.target.value)}
            />
          </Field>
        </div>
        <div className="card-body flex gap-4" style={{ flexWrap: 'wrap' }}>
          <Resultado label="Total costos de fábrica" value={formatCurrencyARS(calculo.totalCif)} />
          <Resultado label="Depreciación del mes" value={formatCurrencyARS(data.total_depreciacion)}>
            <Link to="/configuracion-costos/bienes" style={{ fontSize: 13 }}>Ver bienes</Link>
          </Resultado>
          <Resultado label="Total a absorber" value={formatCurrencyARS(calculo.total)} />
          <Resultado label="Tasa CIF por hora" value={formatCurrencyARS(calculo.tasa)} destacado />
        </div>
        {calculo.tasa === 0 && (
          <div className="card-footer" style={{ color: 'var(--warning, #b45309)' }}>
            Sin importes u horas normales el costo de fábrica es 0 y los reportes muestran "Costos de fábrica sin configurar".
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={!valido || loading} onClick={() => guardar().catch(() => {})}>
          <Save size={16} /> {loading ? 'Guardando…' : 'Guardar mes'}
        </button>
      </div>
    </>
  );
};

export const CifPage = () => {
  const [periodo, setPeriodo] = useState(mesActual);
  const [guardado, setGuardado] = useState(null);
  const [editando, setEditando] = useState(undefined);
  const { data, loading, error, refetch } = useFetch(`/costos/configuracion/cif?periodo=${periodo}`);
  const mes = guardado && guardado.periodo.startsWith(periodo) ? guardado : data;
  const { cerrado } = useEstadoMes(periodo);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Costos de fábrica</div>
          <div className="page-subtitle">
            Gastos indirectos y depreciación del mes, repartidos por horas de mano de obra
          </div>
        </div>
        <input
          type="month" className="form-input" style={{ width: 180 }} value={periodo}
          onChange={e => { if (e.target.value) { setPeriodo(e.target.value); setGuardado(null); } }}
        />
      </div>

      <AvisoMesCerrado visible={cerrado} />
      {loading && !mes && <PageLoader />}
      {error && <ErrorState message={getErrorMessage(error)} onRetry={refetch} />}
      {mes && !error && !loading && (
        <SoloLectura activo={cerrado}>
        <CifForm
          key={mes === guardado ? `guardado-${JSON.stringify(guardado)}` : JSON.stringify(mes)}
          data={mes}
          periodo={periodo}
          onGuardado={setGuardado}
          onEditarItem={setEditando}
        />
        </SoloLectura>
      )}
      {editando !== undefined && (
        <ItemModal
          item={editando}
          onClose={() => setEditando(undefined)}
          onGuardado={() => { setEditando(undefined); setGuardado(null); refetch(); }}
        />
      )}
    </div>
  );
};
