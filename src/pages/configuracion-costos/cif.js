// cif-y-depreciacion (D2): misma fórmula que cif_service del backend, para
// recalcular la tasa en vivo mientras se edita.

export const CATEGORIAS_CIF = [
  { value: 'INMUEBLE', label: 'Inmueble' },
  { value: 'SERVICIOS', label: 'Servicios' },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
  { value: 'LIMPIEZA', label: 'Limpieza' },
  { value: 'PERSONAL_INDIRECTO', label: 'Personal indirecto' },
  { value: 'HABILITACIONES', label: 'Habilitaciones' },
  { value: 'OTROS', label: 'Otros' },
];


export const calcularTasa = ({ importes, depreciacion, horas }) => {
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const totalCif = importes.reduce((s, v) => s + num(v), 0);
  const total = totalCif + num(depreciacion);
  return { totalCif, total, tasa: num(horas) > 0 ? total / num(horas) : 0 };
};
