import { useNavigate, useParams } from 'react-router-dom';
import { InsumoForm } from './InsumoForm';
import { MovimientosStockTable } from './MovimientosStockTable';
import { PreciosHistorialTable } from './PreciosHistorialTable';
import { PageLoader, ErrorState } from '../../components/ui';
import { useFetch, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/errorMessage';

export const InsumoEditPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, refetch } = useFetch(`/costos/insumos/${id}`);
  const { data: movimientos, loading: loadingMovimientos } = useFetch(`/costos/insumos/${id}/movimientos`);
  const { data: precios, loading: loadingPrecios } = useFetch(`/costos/insumos/${id}/precios`);

  const { mutate, loading: saving } = useMutation((values) => api.put(`/costos/insumos/${id}`, values), {
    onSuccess: () => { toast.success('Insumo actualizado correctamente'); navigate('/insumos'); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Error al guardar los cambios'),
  });

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={getErrorMessage(error)} onRetry={refetch} />;

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Editar Insumo</div>
          {data && (
            <div className="page-subtitle">
              Comprometido: {data.comprometido} · Disponible: {data.disponible}
            </div>
          )}
        </div>
      </div>
      <InsumoForm initialData={data} onSubmit={mutate} onCancel={() => navigate('/insumos')} saving={saving} />

      <PreciosHistorialTable precios={precios} loading={loadingPrecios} unidad={data?.unidad_medida} />

      <MovimientosStockTable movimientos={movimientos} loading={loadingMovimientos} />
    </div>
  );
};
