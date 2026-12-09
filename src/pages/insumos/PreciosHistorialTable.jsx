import { formatCurrencyARS, formatPrecioUnitario } from '../../utils/format';
import { ESTADO_PRECIO_BADGE, describirCompra, formatFecha } from './preciosInsumo';

// historico-precios-insumos: cada precio que tuvo el insumo, el más nuevo arriba.

export const PreciosHistorialTable = ({ precios, loading, unidad }) => (
  <div className="card" style={{ marginTop: 20 }}>
    <div className="card-header"><h3 className="card-title">Historial de Precios</h3></div>
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Vigente desde</th><th>Precio</th><th>Presentación</th>
            <th>{unidad ? `Precio unitario (por ${unidad})` : 'Precio unitario'}</th>
            <th>Origen</th><th>Estado</th><th>Compra</th><th>Usuario</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24 }}><div className="spinner" style={{ margin: '0 auto' }} /></td></tr>
          ) : !precios?.length ? (
            <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--gray-400)' }}>Sin precios registrados</td></tr>
          ) : precios.map(p => (
            <tr key={p.id}>
              <td>{formatFecha(p.vigente_desde)}</td>
              <td>{formatCurrencyARS(p.precio)}</td>
              <td>{p.presentacion_cantidad == null ? '—' : Number(p.presentacion_cantidad).toLocaleString('es-AR')}</td>
              <td>{formatPrecioUnitario(p.precio_unitario)}</td>
              <td>{p.origen === 'COMPRA' ? 'Compra' : 'Manual'}</td>
              <td><span className={`badge badge-${ESTADO_PRECIO_BADGE[p.estado] || 'gray'}`}>{p.estado}</span></td>
              <td>{describirCompra(p)}</td>
              <td>{p.usuario || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
