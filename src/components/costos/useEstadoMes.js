import { useFetch } from '../../hooks';

// cierre-mensual-costos (D8): estado de un mes ('YYYY-MM'); cerrado = solo lectura.
export const useEstadoMes = (periodo) => {
  const { data, refetch } = useFetch(`/costos/cierre/${periodo}`);
  return { estadoMes: data, cerrado: !!data?.cerrado, refetchEstado: refetch };
};
