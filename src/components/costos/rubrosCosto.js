// detalle-costo-capas-producto-final: los rubros del costo con un color fijo
// cada uno (validado con el validador de paletas: el contraste bajo sobre
// blanco se compensa con la tabla de valores debajo del gráfico).
export const RUBROS = [
  { key: 'insumos', label: 'Insumos', color: '#257de0' },
  { key: 'empaque', label: 'Empaque', color: '#f47230' },
  { key: 'mo', label: 'Mano de obra', color: '#00b894' },
  { key: 'cif', label: 'CIF', color: '#f2a600' },
  { key: 'merma', label: 'Merma general', color: '#ee7fac' },
];

export const nombreCapa = (capa) => (capa === 0 ? 'Producto final' : `Capa ${capa}`);
