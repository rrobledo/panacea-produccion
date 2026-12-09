import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// cierre-mensual-costos (D8): selector de mes de los reportes de costos y
// aviso de mes cerrado de las pantallas de configuración.

export const MesSelector = ({ periodo, onChange, cerrado }) => (
  <div className="flex items-center gap-2">
    {cerrado && (
      <span className="badge badge-gray" title="Las cifras salen de la foto guardada al cerrar el mes">
        <Lock size={12} /> Mes cerrado
      </span>
    )}
    <input
      type="month" className="form-input" style={{ width: 180 }} value={periodo}
      onChange={e => { if (e.target.value) onChange(e.target.value); }}
    />
  </div>
);

export const AvisoMesCerrado = ({ visible }) => {
  const navigate = useNavigate();
  if (!visible) return null;
  return (
    <div className="card" style={{ marginBottom: 16, borderLeft: '3px solid var(--gray-500)' }}>
      <div className="card-body flex items-center justify-between">
        <span><Lock size={14} style={{ verticalAlign: 'middle' }} /> El mes está cerrado: sus valores son de solo lectura.</span>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/configuracion-costos/cierre')}>
          Ir a Cierre del mes
        </button>
      </div>
    </div>
  );
};

// Deshabilita todos los campos y botones de adentro.
export const SoloLectura = ({ activo, children }) => (
  <fieldset disabled={activo} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>{children}</fieldset>
);
