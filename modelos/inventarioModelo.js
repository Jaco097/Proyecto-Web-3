const { pool } = require('../config/bd');

// Movimientos de inventario (kardex).
// `cantidad` se guarda como delta con signo:
//   entrada -> +, salida -> -, ajuste -> delta enviado (+/-)
// Invariante: stock actual = SUM(cantidad) de todos los movimientos.

async function registrar(productoId, { tipo, cantidad, motivo = null, referencia = null }) {
  const delta = tipo === 'salida' ? -cantidad : cantidad;

  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();

    // Bloquea la fila para que dos operaciones no lean el mismo stock.
    const [filas] = await conexion.query(
      'SELECT id, stock FROM productos WHERE id = ? FOR UPDATE',
      [productoId]
    );

    if (filas.length === 0) {
      const error = new Error('Producto no encontrado');
      error.status = 404;
      throw error;
    }

    const producto = filas[0];
    const stockNuevo = producto.stock + delta;

    if (stockNuevo < 0) {
      const error = new Error(
        `Stock insuficiente: hay ${producto.stock} y se intentan sacar ${Math.abs(delta)}`
      );
      error.status = 400;
      throw error;
    }

    const [resultado] = await conexion.query(
      `INSERT INTO movimientos_inventario
         (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, motivo, referencia)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [productoId, tipo, delta, producto.stock, stockNuevo, motivo, referencia]
    );

    await conexion.query('UPDATE productos SET stock = ? WHERE id = ?', [
      stockNuevo,
      productoId,
    ]);

    await conexion.commit();

    return {
      id: resultado.insertId,
      producto_id: productoId,
      tipo,
      cantidad: delta,
      stock_anterior: producto.stock,
      stock_nuevo: stockNuevo,
      motivo,
      referencia,
    };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function historial(productoId, { limite = 50, desplazamiento = 0 } = {}) {
  const [filas] = await pool.query(
    `SELECT id, producto_id, tipo, cantidad, stock_anterior, stock_nuevo,
            motivo, referencia, creado_en
     FROM movimientos_inventario
     WHERE producto_id = ?
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [productoId, Number(limite), Number(desplazamiento)]
  );
  return filas;
}

async function alertas() {
  const [filas] = await pool.query(
    `SELECT id, nombre, categoria, stock, stock_minimo
     FROM productos
     WHERE activo = 1 AND controla_stock = 1 AND stock <= stock_minimo
     ORDER BY stock ASC, nombre ASC`
  );
  return filas;
}

module.exports = { registrar, historial, alertas };
