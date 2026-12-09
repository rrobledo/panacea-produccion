import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { PageLoader, ErrorState, Field } from '../../components/ui';
import { AvisoMesCerrado, SoloLectura } from '../../components/costos/MesCostos';
import { useEstadoMes } from '../../components/costos/useEstadoMes';
import { useFetch, useMutation } from '../../hooks';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/errorMessage';
import { mesActual } from './manoObra';

// costo-fabrica-y-precios-sugeridos (D6): porcentajes del mes y excepciones por
// categoría y por producto. Los porcentajes son markup sobre el costo; al lado
// se muestra el margen equivalente sobre el precio.

const COPIADO = { color: 'var(--gray-400)', fontStyle: 'italic' };

const margen = (markup) => {
  const m = Number(markup);
  if (!Number.isFinite(m) || m <= -100 || markup === '') return '—';
  return `${((m / (100 + m)) * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })} %`;
};

const CAMPOS = [
  { campo: 'pct_fabrica', label: '% fábrica', hint: 'Markup sobre el costo de fábrica', markup: true },
  { campo: 'pct_locales', label: '% locales', hint: 'Markup sobre el precio de fábrica', markup: true },
  { campo: 'pct_merma_general', label: '% merma general', hint: 'Sobre la materia prima, no el empaque' },
  { campo: 'pct_iva', label: '% IVA', hint: 'Para el precio sugerido con IVA' },
  { campo: 'redondeo_precio', label: 'Redondeo del precio con IVA', hint: 'Vacío = sin redondeo; 10 = múltiplos de 10' },
];

const aTexto = (v) => (v == null ? '' : String(v));
const aNumero = (v) => (v === '' ? null : Number(v));

const ParametrosForm = ({ data, periodo, onGuardado }) => {
  const toast = useToast();
  const [valores, setValores] = useState(() => Object.fromEntries(CAMPOS.map(c => [c.campo, aTexto(data[c.campo])])));
  const [tocados, setTocados] = useState([]);

  const copiado = (campo) => data.copiados.includes(campo) && !tocados.includes(campo);
  const cambiar = (campo, valor) => {
    setValores(v => ({ ...v, [campo]: valor }));
    setTocados(t => (t.includes(campo) ? t : [...t, campo]));
  };

  const { mutate, loading } = useMutation(
    // Se guardan todos los valores que se ven, así el mes queda confirmado.
    () => api.put('/costos/configuracion/parametros', Object.fromEntries(
      CAMPOS.map(c => [c.campo, aNumero(valores[c.campo])]),
    ), { params: { periodo } }),
    {
      onSuccess: (res) => { toast.success('Parámetros del mes guardados'); onGuardado(res.data); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar'),
    },
  );

  const valido = CAMPOS.every(({ campo }) => {
    const v = valores[campo];
    if (campo === 'redondeo_precio') return v === '' || Number(v) > 0;
    return v !== '' && Number(v) >= 0;
  });

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header"><span className="card-title">Porcentajes del mes</span></div>
      <div className="card-body form-row">
        {CAMPOS.map(c => (
          <Field key={c.campo} label={c.label} size="sm"
            hint={c.markup ? `${c.hint} · margen equivalente ${margen(valores[c.campo])}` : c.hint}>
            <input
              type="number" min="0" step="any" className="form-input" value={valores[c.campo]}
              style={copiado(c.campo) ? COPIADO : undefined}
              title={copiado(c.campo) ? 'Copiado de un mes anterior o valor por defecto' : undefined}
              onChange={e => cambiar(c.campo, e.target.value)}
            />
          </Field>
        ))}
      </div>
      <div className="card-footer flex justify-end">
        <button className="btn btn-primary" disabled={!valido || loading} onClick={() => mutate().catch(() => {})}>
          <Save size={16} /> {loading ? 'Guardando…' : 'Guardar mes'}
        </button>
      </div>
    </div>
  );
};

const OverridesForm = ({ data, periodo, onGuardado }) => {
  const toast = useToast();
  const { data: productos } = useFetch('/costos/productos', { limit: 1000 });
  const listaProductos = productos?.items || productos || [];
  const categorias = [...new Set(listaProductos.map(p => p.categoria).filter(Boolean))].sort();
  const [filas, setFilas] = useState(() => data.overrides.map(o => ({
    tipo: o.producto_id ? 'producto' : 'categoria',
    destino: String(o.producto_id ?? o.categoria),
    pct_fabrica: aTexto(o.pct_fabrica),
    pct_locales: aTexto(o.pct_locales),
  })));

  const cambiar = (i, campo, valor) => setFilas(f => f.map((fila, j) => (
    j === i ? { ...fila, [campo]: valor, ...(campo === 'tipo' ? { destino: '' } : {}) } : fila
  )));

  const { mutate, loading } = useMutation(
    () => api.put('/costos/configuracion/parametros/overrides', filas.map(f => ({
      categoria: f.tipo === 'categoria' ? f.destino : null,
      producto_id: f.tipo === 'producto' ? Number(f.destino) : null,
      pct_fabrica: aNumero(f.pct_fabrica),
      pct_locales: aNumero(f.pct_locales),
    })), { params: { periodo } }),
    {
      onSuccess: (res) => { toast.success('Excepciones guardadas'); onGuardado(res.data); },
      onError: (e) => toast.error(getErrorMessage(e) || 'Error al guardar las excepciones'),
    },
  );

  const valido = filas.every(f => f.destino && (f.pct_fabrica !== '' || f.pct_locales !== '')
    && [f.pct_fabrica, f.pct_locales].every(v => v === '' || Number(v) >= 0));

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Excepciones por categoría y por producto</span>
        <button className="btn btn-secondary btn-sm"
          onClick={() => setFilas(f => [...f, { tipo: 'categoria', destino: '', pct_fabrica: '', pct_locales: '' }])}>
          <Plus size={14} /> Agregar
        </button>
      </div>
      <div className="table-container">
        <table>
          <thead>
            <tr><th>Aplica a</th><th></th><th>% fábrica</th><th>% locales</th><th></th></tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr><td colSpan={5} style={{ color: 'var(--gray-500)' }}>Todos los productos usan los porcentajes generales.</td></tr>
            )}
            {filas.map((f, i) => (
              <tr key={i}>
                <td>
                  <select className="form-select" value={f.tipo} onChange={e => cambiar(i, 'tipo', e.target.value)}>
                    <option value="categoria">Categoría</option>
                    <option value="producto">Producto</option>
                  </select>
                </td>
                <td>
                  <select className="form-select" value={f.destino} onChange={e => cambiar(i, 'destino', e.target.value)}>
                    <option value="">Seleccione…</option>
                    {f.tipo === 'categoria'
                      ? categorias.map(c => <option key={c} value={c}>{c}</option>)
                      : listaProductos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </td>
                <td>
                  <input type="number" min="0" step="any" className="form-input" style={{ width: 110 }}
                    placeholder="General" value={f.pct_fabrica} onChange={e => cambiar(i, 'pct_fabrica', e.target.value)} />
                </td>
                <td>
                  <input type="number" min="0" step="any" className="form-input" style={{ width: 110 }}
                    placeholder="General" value={f.pct_locales} onChange={e => cambiar(i, 'pct_locales', e.target.value)} />
                </td>
                <td>
                  <button className="btn btn-ghost btn-icon btn-sm" title="Quitar"
                    onClick={() => setFilas(fs => fs.filter((_, j) => j !== i))}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card-footer flex justify-between" style={{ alignItems: 'center' }}>
        <span style={{ color: 'var(--gray-500)' }}>
          Gana lo más específico: producto, después categoría, después el general. Vacío = usa el valor de arriba.
        </span>
        <button className="btn btn-primary" disabled={!valido || loading} onClick={() => mutate().catch(() => {})}>
          <Save size={16} /> {loading ? 'Guardando…' : 'Guardar excepciones'}
        </button>
      </div>
    </div>
  );
};

export const ParametrosPage = () => {
  const [periodo, setPeriodo] = useState(mesActual);
  const [guardado, setGuardado] = useState(null);
  const { data, loading, error, refetch } = useFetch(`/costos/configuracion/parametros?periodo=${periodo}`);
  const mes = guardado && guardado.periodo.startsWith(periodo) ? guardado : data;
  const key = mes ? JSON.stringify(mes) : '';
  const { cerrado } = useEstadoMes(periodo);

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <div className="page-title">Parámetros de precios</div>
          <div className="page-subtitle">Porcentajes para el precio de fábrica y el precio sugerido de los locales</div>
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
        <>
          <SoloLectura activo={cerrado}>
            <ParametrosForm key={`p-${key}`} data={mes} periodo={periodo} onGuardado={setGuardado} />
          </SoloLectura>
          <OverridesForm key={`o-${key}`} data={mes} periodo={periodo} onGuardado={setGuardado} />
        </>
      )}
    </div>
  );
};
