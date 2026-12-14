import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { formatCurrencyARS, formatPercent } from '../../utils/format';
import { RUBROS, nombreCapa } from './rubrosCosto';

// detalle-costo-capas-producto-final (D7): el árbol de costo en columnas, una
// por capa, de los insumos (izquierda) al producto final (derecha), con una
// curva de cada nodo a su padre. Sin librerías de grafos: el árbol ya trae la
// capa de cada nodo, así que el layout es una grilla y las curvas se miden.

const MAX_INSUMOS = 8;
const RUBROS_NODO = RUBROS.filter(r => r.key !== 'merma');

const esProceso = n => n.tipo !== 'INSUMO';

// Lo que un nodo le cuesta al producto final con todo lo que trae adentro.
const acumular = (nodo) => {
  if (!esProceso(nodo)) return { ...nodo.aporte };
  const suma = { ...nodo.aporte };
  for (const hijo of nodo.hijos.filter(esProceso)) {
    const sub = acumular(hijo);
    for (const r of [...RUBROS_NODO.map(x => x.key), 'total']) suma[r] += sub[r];
  }
  return suma;
};

// Los insumos de un nodo, de mayor a menor; a partir de 8, los menores van a "Otros".
const agruparInsumos = (insumos, claveBase) => {
  const ordenados = [...insumos].sort((a, b) => b.aporte.total - a.aporte.total);
  if (ordenados.length <= MAX_INSUMOS) return ordenados;
  const visibles = ordenados.slice(0, MAX_INSUMOS - 1);
  const resto = ordenados.slice(MAX_INSUMOS - 1);
  const aporte = { insumos: 0, empaque: 0, mo: 0, cif: 0, total: 0 };
  for (const n of resto) for (const k of Object.keys(aporte)) aporte[k] += n.aporte[k] || 0;
  return [...visibles, {
    ...resto[0], id: `${claveBase}-otros`, nombre: `Otros (${resto.length})`, otros: resto.map(n => n.nombre),
    categoria: null, cantidad_por_unidad: null, aporte,
  }];
};

// Columnas por capa, en orden de recorrido, para que los hermanos queden juntos.
const aplanar = (arbol) => {
  const nodos = [];
  const visitar = (nodo, clave, padre) => {
    nodos.push({ nodo, clave, padre, acumulado: acumular(nodo) });
    const procesos = nodo.hijos.filter(esProceso);
    const insumos = agruparInsumos(nodo.hijos.filter(h => !esProceso(h)), clave);
    procesos.forEach((h, i) => visitar(h, `${clave}.p${i}`, clave));
    insumos.forEach((h, i) => visitar(h, `${clave}.i${i}`, clave));
  };
  visitar(arbol, 'r', null);
  const maxCapa = Math.max(...nodos.map(n => n.nodo.capa));
  const columnas = Array.from({ length: maxCapa + 1 }, (_, i) => maxCapa - i)
    .map(capa => ({ capa, nodos: nodos.filter(n => n.nodo.capa === capa) }));
  return { nodos, columnas };
};

const formatCantidad = (n) =>
  Number(n).toLocaleString('es-AR', { maximumFractionDigits: n < 1 ? 4 : 2 });

const tipoNodo = (nodo) => {
  if (nodo.tipo === 'PRODUCTO') return { texto: 'Producto final', clase: 'badge-primary' };
  return { texto: 'Semielaborado', clase: 'badge-warning' };
};

const Franja = ({ acumulado }) => {
  const total = acumulado.total || 0;
  if (total <= 0) return <div style={{ height: 6, borderRadius: 3, background: 'var(--gray-100)' }} />;
  return (
    <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2, background: 'var(--white)' }}>
      {RUBROS_NODO.filter(r => acumulado[r.key] > 0).map(r => (
        <div key={r.key} style={{ flex: acumulado[r.key] / total, background: r.color }} />
      ))}
    </div>
  );
};

const tituloNodo = ({ nodo, acumulado }) => [
  nodo.nombre,
  ...RUBROS_NODO.filter(r => acumulado[r.key] > 0).map(r => `${r.label}: ${formatCurrencyARS(acumulado[r.key])}`),
  ...(nodo.otros ? ['', ...nodo.otros] : []),
  ...(nodo.pendientes?.length ? ['', 'Pendiente:', ...nodo.pendientes] : []),
].join('\n');

const porcentaje = (valor, costoFabrica) => formatPercent(costoFabrica ? (valor / costoFabrica) * 100 : 0);

// Un insumo puro: una tarjeta compacta, para que las hojas no empujen las capas.
const Hoja = ({ item, costoFabrica, refNodo, atenuado, onHover }) => {
  const { nodo, acumulado } = item;
  const color = (RUBROS.find(r => r.key === (nodo.categoria === 'EMPAQUE' ? 'empaque' : 'insumos')) || RUBROS[0]).color;
  return (
    <div
      ref={refNodo}
      title={tituloNodo(item)}
      onMouseEnter={() => onHover(item.clave)}
      onMouseLeave={() => onHover(null)}
      style={{
        background: 'var(--white)', border: '1px solid var(--gray-200)', borderRadius: 6,
        padding: '4px 8px', fontSize: 12, opacity: atenuado ? 0.35 : 1,
        transition: 'opacity var(--transition)', position: 'relative', zIndex: 1,
      }}
    >
      <div className="flex items-center gap-2">
        <span style={{ width: 8, height: 8, borderRadius: 2, background: color, flexShrink: 0 }} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nodo.nombre}</span>
        <strong>{formatCurrencyARS(acumulado.total)}</strong>
      </div>
      <div className="flex items-center" style={{ justifyContent: 'space-between', color: 'var(--gray-500)', fontSize: 11, paddingLeft: 16 }}>
        <span>
          {nodo.cantidad_por_unidad != null
            ? `${formatCantidad(nodo.cantidad_por_unidad)} ${nodo.unidad || ''}${nodo.categoria === 'EMPAQUE' ? ' · empaque' : ''}`
            : 'Varios insumos'}
        </span>
        <span>{porcentaje(acumulado.total, costoFabrica)}</span>
      </div>
    </div>
  );
};

const Tarjeta = (props) => {
  const { item, costoFabrica, refNodo, atenuado, onHover } = props;
  const { nodo, acumulado } = item;
  if (!esProceso(nodo)) return <Hoja {...props} />;
  const tipo = tipoNodo(nodo);
  const incompleto = nodo.pendientes?.length > 0;
  return (
    <div
      ref={refNodo}
      title={tituloNodo(item)}
      onMouseEnter={() => onHover(item.clave)}
      onMouseLeave={() => onHover(null)}
      style={{
        background: 'var(--white)',
        border: `1px solid ${incompleto ? 'var(--warning)' : 'var(--gray-200)'}`,
        borderLeft: `3px solid ${incompleto ? 'var(--warning)' : 'var(--primary)'}`,
        borderRadius: 'var(--radius)',
        padding: '8px 10px',
        boxShadow: 'var(--shadow)',
        opacity: atenuado ? 0.35 : 1,
        transition: 'opacity var(--transition)',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <div className="flex items-center gap-2" style={{ justifyContent: 'space-between', marginBottom: 2 }}>
        <strong style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {nodo.nombre}
        </strong>
        {incompleto && <AlertTriangle size={14} style={{ color: 'var(--warning)', flexShrink: 0 }} />}
      </div>
      <div className="flex items-center gap-2" style={{ fontSize: 11, color: 'var(--gray-500)', marginBottom: 6 }}>
        <span className={`badge ${tipo.clase}`} style={{ fontSize: 10 }}>{tipo.texto}</span>
        {nodo.cantidad_por_unidad != null && nodo.tipo !== 'PRODUCTO' && (
          <span>{formatCantidad(nodo.cantidad_por_unidad)} {nodo.unidad || ''} por unidad</span>
        )}
      </div>
      <div className="flex items-center" style={{ justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
        <span style={{ fontWeight: 600 }}>{formatCurrencyARS(acumulado.total)}</span>
        <span style={{ color: 'var(--gray-600)' }}>
          {porcentaje(acumulado.total, costoFabrica)}
        </span>
      </div>
      <Franja acumulado={acumulado} />
    </div>
  );
};

// El nodo resaltado, sus ancestros y todo lo que tiene adentro.
const relacionados = (clave) => {
  if (!clave) return null;
  const partes = clave.split('.');
  const ancestros = partes.map((_, i) => partes.slice(0, i + 1).join('.'));
  return (otra) => ancestros.includes(otra) || otra.startsWith(`${clave}.`);
};

export const DiagramaCapas = ({ arbol, costoFabrica }) => {
  const { nodos, columnas } = useMemo(() => aplanar(arbol), [arbol]);
  const contenedor = useRef(null);
  const grilla = useRef(null);
  const refs = useRef({});
  const [curvas, setCurvas] = useState([]);
  const [tam, setTam] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState(null);

  useLayoutEffect(() => {
    const medir = () => {
      const base = contenedor.current?.getBoundingClientRect();
      if (!base) return;
      const pos = {};
      for (const [clave, el] of Object.entries(refs.current)) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        pos[clave] = {
          izq: r.left - base.left + contenedor.current.scrollLeft,
          der: r.right - base.left + contenedor.current.scrollLeft,
          y: r.top - base.top + r.height / 2,
        };
      }
      setCurvas(nodos.filter(n => n.padre && pos[n.clave] && pos[n.padre]).map(n => {
        const desde = pos[n.clave];
        const hasta = pos[n.padre];
        const medio = (desde.der + hasta.izq) / 2;
        return {
          clave: n.clave,
          d: `M ${desde.der} ${desde.y} C ${medio} ${desde.y}, ${medio} ${hasta.y}, ${hasta.izq} ${hasta.y}`,
          proceso: esProceso(n.nodo),
        };
      }));
      // El tamaño de la grilla, no el del contenedor: el SVG está adentro y
      // medir el contenedor lo haría crecer sobre sí mismo.
      setTam({ w: grilla.current.offsetWidth, h: grilla.current.offsetHeight });
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(contenedor.current);
    observador.observe(grilla.current);
    return () => observador.disconnect();
  }, [nodos]);

  const esRelacionado = relacionados(hover);

  return (
    <div ref={contenedor} style={{ position: 'relative', overflowX: 'auto', overflowY: 'hidden' }}>
      <svg
        width={tam.w} height={tam.h}
        style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      >
        {curvas.map(c => {
          const activa = !esRelacionado || esRelacionado(c.clave);
          return (
            <path
              key={c.clave} d={c.d} fill="none"
              stroke={activa && hover ? 'var(--primary)' : 'var(--gray-300)'}
              strokeWidth={c.proceso ? 2 : 1.5}
              opacity={activa ? 1 : 0.3}
            />
          );
        })}
      </svg>
      <div ref={grilla} style={{ display: 'flex', gap: 56, width: 'max-content', alignItems: 'stretch' }}>
        {columnas.map(col => (
          <div key={col.capa} style={{ width: 230, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
            <div className="form-label" style={{ marginBottom: 8, color: 'var(--gray-500)' }}>
              {nombreCapa(col.capa)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, flex: 1 }}>
              {col.nodos.map(item => (
                <Tarjeta
                  key={item.clave}
                  item={item}
                  costoFabrica={costoFabrica}
                  refNodo={el => { refs.current[item.clave] = el; }}
                  atenuado={esRelacionado ? !esRelacionado(item.clave) : false}
                  onHover={setHover}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
