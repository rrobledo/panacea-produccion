// historico-precios-insumos: formato compartido por el historial y los precios propuestos.
export const ESTADO_PRECIO_BADGE = { PROPUESTO: 'warning', APROBADO: 'success', RECHAZADO: 'gray' };

export const formatFecha = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('es-AR') : '—');

export const describirCompra = (p) =>
  (p.compra_numero ? `${p.proveedor || 'Compra'} · ${p.compra_numero} · ${formatFecha(p.compra_fecha)}` : '—');

