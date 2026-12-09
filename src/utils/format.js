export const formatCurrencyARS = (value) => {
  const n = Number(value ?? 0);
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
};

/**
 * Precio de una unidad de medida de un insumo (un gramo, un mililitro): puede
 * ser una fracción de peso, así que se muestran hasta 4 decimales. Sin valor
 * (insumo sin presentación) devuelve "Sin presentación".
 */
export const formatPrecioUnitario = (value) => {
  if (value == null || Number.isNaN(Number(value))) return 'Sin presentación';
  return Number(value).toLocaleString('es-AR', {
    style: 'currency', currency: 'ARS', minimumFractionDigits: 2, maximumFractionDigits: 4,
  });
};

export const formatPercent = (value) => {
  const n = Number(value ?? 0);
  return `${n.toLocaleString('es-AR', { maximumFractionDigits: 2 })}%`;
};

/**
 * Cantidad de insumo de una Orden de Producción, siempre entera.
 *
 * Producción no maneja fracciones. Desde `preview-generacion-ordenes` el
 * backend ya persiste estas cantidades redondeadas, pero las órdenes
 * generadas antes de ese cambio conservan sus decimales guardados: se
 * redondean acá al mostrarlas, sin tocar el valor almacenado.
 */
export const formatCantidadInsumo = (value) =>
  Math.round(Number(value ?? 0)).toLocaleString('es-AR');
