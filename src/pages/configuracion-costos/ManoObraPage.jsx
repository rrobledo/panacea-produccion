import { useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { PageLoader, ErrorState, Field } from '../../components/ui';
import { AvisoMesCerrado, SoloLectura } from '../../components/costos/MesCostos';
import { useEstadoMes } from '../../components/costos/useEstadoMes';
import { useFetch, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrencyARS } from '../../utils/format';
import { getErrorMessage } from '../../utils/errorMessage';
import { calcularManoObra, cuentaEnElMes, mesActual } from './manoObra';

// mano-obra-configurable (D6): un costo por hora para toda la planta, por mes.
// Lo que viene de un mes anterior se marca como copiado; "Guardar mes" lo confirma.

const COPIADO = { color: 'var(--gray-400)', fontStyle: 'italic' };

const Resultado = ({ label, value, destacado }) => (
  <div style={{ flex: 1, minWidth: 180 }}>
    <div style={{ color: 'var(--gray-500)', fontSize: 13 }}>{label}</div>
    <div style={{ fontSize: destacado ? 24 : 18, fontWeight: 700 }}>{value}</div>
  </div>
);

const ManoObraForm = ({ data, periodo, onGuardado }) => {
  const toast = useToast();
  const [sueldo, setSueldo] = useState(String(data.sueldo_bruto_promedio));
  const [cargas, setCargas] = useState(String(data.pct_cargas));
  const [sac, setSac] = useState(String(data.pct_sac));
  const [vacaciones, setVacaciones] = useState(String(data.pct_vacaciones));
  const [personas, setPersonas] = useState(() => data.personas.map(p => ({ ...p, horas: String(p.horas) })));
  const [nuevoNombre, setNuevoNombre] = useState('');

  const calculo = calcularManoObra({ sueldo, cargas, sac, vacaciones, personas });

  const cambiarHoras = (id, horas) =>
    setPersonas(prev => prev.map(p => (p.personal_id === id ? { ...p, horas, copiado: false } : p)));

  const { mutate: guardar, loading: guardando } = useMutation(
    () => api.put('/costos/configuracion/mano-obra', {
      sueldo_bruto_promedio: Number(sueldo),
      pct_cargas: Number(cargas),
      pct_sac: Number(sac),
      pct_vacaciones: Number(vacaciones),
      horas: personas.filter(cuentaEnElMes).map(p => ({ personal_id: p.personal_id, horas: Number(p.horas) || 0 })),
    }, { params: { periodo } }),
    {
      onSuccess: (res) => { toast.success('Mano de obra del mes guardada'); onGuardado(res.data); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar'),
    },
  );

  const { mutate: agregar, loading: agregando } = useMutation(
    (nombre) => api.post('/costos/configuracion/mano-obra/personal', { nombre }),
    {
      onSuccess: (res) => {
        setPersonas(prev => [...prev, {
          personal_id: res.data.id, nombre: res.data.nombre, activo: true, horas: '0', copiado: false,
        }]);
        setNuevoNombre('');
      },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al agregar'),
    },
  );

  const { mutate: cambiarActivo } = useMutation(
    (persona) => api.put(`/costos/configuracion/mano-obra/personal/${persona.personal_id}`, {
      nombre: persona.nombre, activo: !persona.activo,
    }),
    {
      onSuccess: (res) => setPersonas(prev => prev.map(p => (
        p.personal_id === res.data.id ? { ...p, activo: res.data.activo } : p
      ))),
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al actualizar'),
    },
  );

  const valido = [sueldo, cargas, sac, vacaciones].every(v => v !== '' && Number(v) >= 0)
    && personas.every(p => p.horas === '' || Number(p.horas) >= 0);

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <span className="card-title">Parámetros del mes</span>
          {data.copiado && <span style={COPIADO}>Copiados de un mes anterior</span>}
        </div>
        <div className="card-body">
          <div className="form-row">
            <Field label="Sueldo bruto promedio" required size="sm">
              <input className="form-input" type="number" min="0" step="0.01" value={sueldo} onChange={e => setSueldo(e.target.value)} />
            </Field>
            <Field label="Cargas sociales (%)" required size="sm" hint="Contribuciones patronales y ART">
              <input className="form-input" type="number" min="0" step="0.01" value={cargas} onChange={e => setCargas(e.target.value)} />
            </Field>
            <Field label="SAC (%)" required size="sm">
              <input className="form-input" type="number" min="0" step="0.01" value={sac} onChange={e => setSac(e.target.value)} />
            </Field>
            <Field label="Vacaciones y presentismo (%)" required size="sm">
              <input className="form-input" type="number" min="0" step="0.01" value={vacaciones} onChange={e => setVacaciones(e.target.value)} />
            </Field>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><span className="card-title">Personal directo y horas productivas</span></div>
        <div className="table-container">
          <table>
            <thead>
              <tr><th>Persona</th><th>Horas productivas del mes</th><th>Activo</th></tr>
            </thead>
            <tbody>
              {personas.length === 0 && (
                <tr><td colSpan={3} style={{ color: 'var(--gray-500)' }}>Todavía no hay personal cargado.</td></tr>
              )}
              {personas.map(p => (
                <tr key={p.personal_id} style={cuentaEnElMes(p) ? undefined : { opacity: 0.5 }}>
                  <td>{p.nombre}</td>
                  <td>
                    <input
                      type="number" min="0" step="any" className="form-input" style={{ width: 140, ...(p.copiado ? COPIADO : {}) }}
                      value={p.horas} disabled={!cuentaEnElMes(p)}
                      onChange={e => cambiarHoras(p.personal_id, e.target.value)}
                      title={p.copiado ? 'Copiado del mes anterior' : undefined}
                    />
                  </td>
                  <td>
                    <input type="checkbox" checked={p.activo} onChange={() => cambiarActivo(p).catch(() => {})} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer flex gap-2" style={{ alignItems: 'center' }}>
          <input
            className="form-input" style={{ maxWidth: 280 }} placeholder="Nombre de la persona"
            value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)}
          />
          <button
            className="btn btn-secondary" disabled={!nuevoNombre.trim() || agregando}
            onClick={() => agregar(nuevoNombre.trim()).catch(() => {})}
          >
            <Plus size={16} /> Agregar persona
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body flex gap-4" style={{ flexWrap: 'wrap' }}>
          <Resultado label="Costo empresa por persona" value={formatCurrencyARS(calculo.costoEmpresaPersona)} />
          <Resultado label="Horas productivas totales" value={calculo.horasTotales.toLocaleString('es-AR')} />
          <Resultado label="Costo por hora de la planta" value={formatCurrencyARS(calculo.costoHora)} destacado />
        </div>
        {!calculo.configurado && (
          <div className="card-footer" style={{ color: 'var(--warning, #b45309)' }}>
            Sin sueldo u horas el costo de mano de obra es 0 y los reportes muestran "Mano de obra sin configurar".
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={!valido || guardando} onClick={() => guardar().catch(() => {})}>
          <Save size={16} /> {guardando ? 'Guardando…' : 'Guardar mes'}
        </button>
      </div>
    </>
  );
};

export const ManoObraPage = () => {
  const [periodo, setPeriodo] = useState(mesActual);
  // Lo que devolvió el último guardado: evita esperar un refetch y re-monta el
  // formulario con los valores ya confirmados.
  const [guardado, setGuardado] = useState(null);
  const { data, loading, error, refetch } = useFetch(`/costos/configuracion/mano-obra?periodo=${periodo}`);
  const mes = guardado && guardado.periodo.startsWith(periodo) ? guardado : data;
  const { cerrado } = useEstadoMes(periodo);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Mano de obra</div>
          <div className="page-subtitle">
            Costo por hora de la planta: lo usan todos los costos de producto del mes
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
        <ManoObraForm
          key={mes === guardado ? `guardado-${JSON.stringify(guardado)}` : `${mes.periodo}`}
          data={mes}
          periodo={periodo}
          onGuardado={setGuardado}
        />
        </SoloLectura>
      )}
    </div>
  );
};
