// mano-obra-configurable (D2): misma fórmula que mano_obra_service del backend,
// para recalcular en vivo mientras se edita.

export const mesActual = () => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
};

// Una persona inactiva solo cuenta si tiene horas guardadas en el mes.
export const cuentaEnElMes = (persona) => persona.activo || !persona.copiado;

export const calcularManoObra = ({ sueldo, cargas, sac, vacaciones, personas }) => {
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const costoEmpresaPersona = num(sueldo) * (1 + (num(cargas) + num(sac) + num(vacaciones)) / 100);
  const contadas = personas.filter(cuentaEnElMes);
  const horasTotales = contadas.reduce((s, p) => s + num(p.horas), 0);
  const conHoras = contadas.filter(p => num(p.horas) > 0).length;
  const configurado = num(sueldo) > 0 && horasTotales > 0;
  return {
    costoEmpresaPersona,
    horasTotales,
    configurado,
    costoHora: configurado ? (costoEmpresaPersona * conHoras) / horasTotales : 0,
  };
};
