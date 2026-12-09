// Formato de números y fechas para toda la interfaz.

export function dinero(valor, conDecimales = false) {
  const numero = Number(valor) || 0;
  return `Bs. ${numero.toLocaleString('es-PY', {
    minimumFractionDigits: conDecimales ? 2 : 0,
    maximumFractionDigits: conDecimales ? 2 : 0,
  })}`;
}

export function cantidad(valor) {
  const numero = Number(valor) || 0;
  return Number.isInteger(numero)
    ? String(numero)
    : numero.toLocaleString('es-PY', { maximumFractionDigits: 2 });
}

export function fecha(valor) {
  if (!valor) return '—';
  const fechaObj = new Date(String(valor).replace(' ', 'T'));
  if (Number.isNaN(fechaObj.getTime())) return String(valor);
  return fechaObj.toLocaleString('es-PY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function fechaCorta(valor) {
  if (!valor) return '—';
  const fechaObj = new Date(String(valor).replace(' ', 'T'));
  if (Number.isNaN(fechaObj.getTime())) return String(valor);
  return fechaObj.toLocaleDateString('es-PY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function conCeros(numero) {
  return String(numero).padStart(2, '0');
}

export function hoyISO() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${conCeros(hoy.getMonth() + 1)}-${conCeros(
    hoy.getDate()
  )}`;
}

export function primerDiaMesISO() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${conCeros(hoy.getMonth() + 1)}-01`;
}
