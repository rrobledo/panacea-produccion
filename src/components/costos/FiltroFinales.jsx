import { esFinal } from './reporteCostos';

// Piezas de pantalla de Precios sugeridos y Estimaciones
// (detalle-costo-capas-producto-final D6).

export const IncluirIntermedios = ({ value, onChange }) => (
  <label className="flex items-center gap-2" style={{ fontSize: 13, cursor: 'pointer', whiteSpace: 'nowrap' }}>
    <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} />
    Incluir intermedios
  </label>
);

export const NombreProducto = ({ fila, style }) => (
  <span style={{ color: 'var(--primary)', ...style }}>
    {fila.producto_nombre}
    {!esFinal(fila) && (
      <span className="badge badge-gray" style={{ marginLeft: 6 }}>Intermedio</span>
    )}
  </span>
);
