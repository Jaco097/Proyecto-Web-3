// TODO [Punto 8] Estadísticas de ventas que alimentan el gráfico del dashboard.
const estadisticaModelo = require('../modelos/estadisticaModelo');

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  return (
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia
  );
}

function fechaHoyISO() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

async function ventas(req, res) {
  const agrupacion =
    req.query.agrupacion === undefined
      ? 'dia'
      : String(req.query.agrupacion).trim().toLowerCase();

  if (!['dia', 'mes'].includes(agrupacion)) {
    return res
      .status(400)
      .json({ error: 'agrupacion debe ser "dia" o "mes"' });
  }

  const hasta = req.query.hasta ? String(req.query.hasta) : fechaHoyISO();
  const desde = req.query.desde
    ? String(req.query.desde)
    : `${hasta.slice(0, 8)}01`;

  if (!fechaValida(desde)) {
    return res
      .status(400)
      .json({ error: 'desde debe tener formato YYYY-MM-DD' });
  }
  if (!fechaValida(hasta)) {
    return res
      .status(400)
      .json({ error: 'hasta debe tener formato YYYY-MM-DD' });
  }
  if (desde > hasta) {
    return res
      .status(400)
      .json({ error: 'desde no puede ser mayor que hasta' });
  }

  const datos = await estadisticaModelo.ventas({ desde, hasta, agrupacion });
  res.json(datos);
}

module.exports = { ventas };
