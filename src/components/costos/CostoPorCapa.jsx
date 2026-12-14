import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { RUBROS, nombreCapa } from './rubrosCosto';

const TooltipCapa = ({ active, payload, label, total }) => {
  if (!active || !payload?.length) return null;
  const fila = payload[0].payload;
  return (
    <div className="card" style={{ padding: '8px 12px', fontSize: 12, boxShadow: 'var(--shadow-md)' }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{label}</div>
      {fila.nombres && <div style={{ color: 'var(--gray-500)', marginBottom: 4 }}>{fila.nombres}</div>}
      {payload.filter(p => p.value).map(p => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span style={{ width: 10, height: 10, borderRadius: 2, background: p.color, display: 'inline-block' }} />
          <span style={{ flex: 1 }}>{p.name}</span>
          <strong>{formatCurrencyARS(p.value)}</strong>
        </div>
      ))}
      <div style={{ borderTop: '1px solid var(--gray-200)', marginTop: 4, paddingTop: 4 }}>
        Total {formatCurrencyARS(fila.total)} · {formatPercent(total ? (fila.total / total) * 100 : 0)}
      </div>
    </div>
  );
};

/**
 * Una barra por capa, apilada por rubro, más la merma general.
 * `capas`: [{ capa, insumos, empaque, mo, cif, total }] del endpoint del árbol.
 * `nombres`: capa → nombres de sus nodos de proceso, para el tooltip.
 */
export const CostoPorCapa = ({ capas, merma, total, nombres = {} }) => {
  const filas = [
    ...capas.map(c => ({ ...c, label: nombreCapa(c.capa), nombres: nombres[c.capa] })),
    ...(merma > 0 ? [{ label: 'Merma general', merma, total: merma }] : []),
  ];
  const usados = RUBROS.filter(r => filas.some(f => f[r.key] > 0));

  return (
    <div>
      <ResponsiveContainer width="100%" height={Math.max(140, filas.length * 48 + 60)}>
        <BarChart data={filas} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barSize={22}>
          <CartesianGrid horizontal={false} stroke="var(--gray-100)" />
          <XAxis
            type="number" tick={{ fontSize: 12, fill: 'var(--gray-500)' }}
            tickFormatter={v => formatCurrencyARS(v).replace(/,\d+$/, '')}
            axisLine={false} tickLine={false}
          />
          <YAxis
            type="category" dataKey="label" width={120}
            tick={{ fontSize: 12, fill: 'var(--gray-700)' }} axisLine={false} tickLine={false}
          />
          <Tooltip content={<TooltipCapa total={total} />} cursor={{ fill: 'var(--gray-50)' }} />
          <Legend wrapperStyle={{ fontSize: 12 }} itemSorter={null} />
          {usados.map(r => (
            <Bar
              key={r.key} dataKey={r.key} name={r.label} stackId="capa" fill={r.color}
              stroke="var(--white)" strokeWidth={2} isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      <div className="table-container" style={{ marginTop: 8 }}>
        <table>
          <thead>
            <tr>
              <th>Capa</th>
              {usados.map(r => <th key={r.key}>{r.label}</th>)}
              <th>Total</th>
              <th>% del costo</th>
            </tr>
          </thead>
          <tbody>
            {filas.map(f => (
              <tr key={f.label}>
                <td>
                  {f.label}
                  {f.nombres && <div style={{ fontSize: 12, color: 'var(--gray-500)' }}>{f.nombres}</div>}
                </td>
                {usados.map(r => <td key={r.key}>{f[r.key] ? formatCurrencyARS(f[r.key]) : '—'}</td>)}
                <td><strong>{formatCurrencyARS(f.total)}</strong></td>
                <td>{formatPercent(total ? (f.total / total) * 100 : 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
