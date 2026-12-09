const { pool } = require('../config/bd');

// Estadísticas de ventas para el gráfico del dashboard.
// Solo cuenta facturas emitidas (no anuladas).

async function ventas({ desde, hasta, agrupacion }) {
  const formato = agrupacion === 'mes' ? '%Y-%m' : '%Y-%m-%d';
  const rango = 'fecha >= ? AND fecha < DATE_ADD(?, INTERVAL 1 DAY)';

  const [resumenFilas] = await pool.query(
    `SELECT COUNT(*) AS facturas, COALESCE(SUM(total), 0) AS monto
     FROM facturas
     WHERE estado = 'emitida' AND ${rango}`,
    [desde, hasta]
  );

  const [porFechaFilas] = await pool.query(
    `SELECT DATE_FORMAT(fecha, ?) AS periodo,
            COUNT(*) AS facturas,
            SUM(total) AS monto
     FROM facturas
     WHERE estado = 'emitida' AND ${rango}
     GROUP BY periodo
     ORDER BY periodo`,
    [formato, desde, hasta]
  );

  const [porCategoriaFilas] = await pool.query(
    `SELECT COALESCE(p.categoria, 'otro') AS categoria,
            SUM(d.cantidad) AS cantidad,
            SUM(d.subtotal) AS monto
     FROM factura_detalle d
     JOIN facturas f ON f.id = d.factura_id
     LEFT JOIN productos p ON p.id = d.producto_id
     WHERE f.estado = 'emitida'
       AND f.fecha >= ? AND f.fecha < DATE_ADD(?, INTERVAL 1 DAY)
     GROUP BY categoria
     ORDER BY monto DESC`,
    [desde, hasta]
  );

  const facturas = Number(resumenFilas[0].facturas);
  const monto = Number(resumenFilas[0].monto);

  return {
    desde,
    hasta,
    agrupacion,
    resumen: {
      facturas,
      monto,
      ticket_promedio:
        facturas > 0 ? Math.round((monto / facturas) * 100) / 100 : 0,
    },
    porFecha: porFechaFilas.map((fila) => ({
      periodo: fila.periodo,
      facturas: Number(fila.facturas),
      monto: Number(fila.monto),
    })),
    porCategoria: porCategoriaFilas.map((fila) => ({
      categoria: fila.categoria,
      cantidad: Number(fila.cantidad),
      monto: Number(fila.monto),
    })),
  };
}

module.exports = { ventas };
