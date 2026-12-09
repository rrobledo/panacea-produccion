import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLoader, ErrorState } from '../../components/ui';
import { useList, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/errorMessage';
import { formatCurrencyARS } from '../../utils/format';

// mano-obra-configurable (D4): la tarifa ya no se carga por centro. Es el costo
// por hora de la planta del mes en curso, que sale de Configuración de costos →
// Mano de obra, y se muestra de solo lectura.

export const CentrosTrabajoPage = () => {
  const toast = useToast();
  const { items, loading, error, refetch } = useList('/costos/centros-trabajo');
  const [editando, setEditando] = useState({});

  const { mutate: guardar, loading: saving } = useMutation(
    ({ id, valores }) => api.put(`/costos/centros-trabajo/${id}`, valores),
    {
      onSuccess: () => { toast.success('Centro actualizado'); setEditando({}); refetch(); },
      onError: (e) => toast.error(e.response?.data?.detail || 'Error al guardar'),
    },
  );

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  const valorDe = (centro, campo) => editando[centro.id]?.[campo] ?? centro[campo];
  const cambiar = (centro, campo, valor) =>
    setEditando(prev => ({ ...prev, [centro.id]: { ...prev[centro.id], [campo]: valor } }));

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Centros de Trabajo</div>
          <div className="page-subtitle">
            Capacidad de turno de cada área
          </div>
        </div>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Centro</th><th>Costo por hora (planta)</th><th>Horas de turno</th><th></th></tr>
            </thead>
            <tbody>
              {(items || []).map(centro => (
                <tr key={centro.id}>
                  <td>{centro.nombre}</td>
                  <td>{formatCurrencyARS(centro.tarifa_hora)}</td>
                  <td>
                    <input
                      type="number" step="any" min="0" className="form-input" style={{ width: 120 }}
                      value={valorDe(centro, 'horas_turno')}
                      onChange={e => cambiar(centro, 'horas_turno', e.target.value)}
                    />
                  </td>
                  <td>
                    {editando[centro.id] && (
                      <button
                        className="btn btn-primary btn-sm" disabled={saving}
                        onClick={() => guardar({
                          id: centro.id,
                          valores: {
                            nombre: centro.nombre,
                            horas_turno: Number(valorDe(centro, 'horas_turno')),
                            habilitado: centro.habilitado,
                          },
                        })}
                      >
                        Guardar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer" style={{ color: 'var(--gray-500)' }}>
          El costo por hora es el mismo para toda la planta y se calcula por mes en{' '}
          <Link to="/configuracion-costos/mano-obra">Configuración de costos → Mano de obra</Link>.
          Mientras no esté configurado vale cero, y el costo de mano de obra de los reportes también.
        </div>
      </div>
    </div>
  );
};
