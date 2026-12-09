const { pool } = require('../config/bd');

// Modelo de facturas. Toda la operación (cabecera + detalle + stock)
// ocurre en una única transacción.

function errorHttp(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

const CAMPOS_FACTURA = 'id, ci, fecha, subtotal, descuento, total, estado';

async function listar({ ci, estado, limite = 50, desplazamiento = 0 } = {}) {
  const condiciones = [];
  const valores = [];

  if (ci) {
    condiciones.push('ci = ?');
    valores.push(ci);
  }

  if (estado) {
    condiciones.push('estado = ?');
    valores.push(estado);
  }

  const [filas] = await pool.query(
    `SELECT ${CAMPOS_FACTURA}
     FROM facturas
     ${condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : ''}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...valores, Number(limite), Number(desplazamiento)]
  );

  return filas;
}

async function obtenerPorId(id) {
  const [facturas] = await pool.query(
    `SELECT ${CAMPOS_FACTURA} FROM facturas WHERE id = ?`,
    [id]
  );

  if (facturas.length === 0) return null;

  const [items] = await pool.query(
    `SELECT id, factura_id, producto_id, descripcion, cantidad,
            precio_unitario, subtotal
     FROM factura_detalle
     WHERE factura_id = ?
     ORDER BY id`,
    [id]
  );

  return { ...facturas[0], items };
}

async function crear({ ci, descuento, items }) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // Bloquea todos los productos involucrados de una vez.
    const ids = [...new Set(items.map((item) => item.producto_id))];
    const marcadores = ids.map(() => '?').join(', ');

    const [productos] = await conexion.query(
      `SELECT id, nombre, precio, stock, controla_stock, activo
       FROM productos
       WHERE id IN (${marcadores})
       FOR UPDATE`,
      ids
    );
    const porId = new Map(productos.map((producto) => [producto.id, producto]));

    const lineas = [];

    for (const item of items) {
      const producto = porId.get(item.producto_id);

      if (!producto) {
        throw errorHttp(400, `El producto ${item.producto_id} no existe`);
      }
      if (!producto.activo) {
        throw errorHttp(400, `El producto "${producto.nombre}" está inactivo`);
      }
      if (producto.controla_stock && !Number.isInteger(item.cantidad)) {
        throw errorHttp(
          400,
          `La cantidad de "${producto.nombre}" debe ser entera porque controla stock`
        );
      }

      const precio = Number(producto.precio);
      const cantidad = redondear(item.cantidad);
      lineas.push({
        producto,
        cantidad,
        precio,
        subtotal: redondear(precio * cantidad),
      });
    }

    const subtotalFactura = redondear(
      lineas.reduce((total, linea) => total + linea.subtotal, 0)
    );

    if (descuento > subtotalFactura) {
      throw errorHttp(400, 'El descuento no puede superar el subtotal');
    }

    const totalFactura = redondear(subtotalFactura - descuento);

    const [resultado] = await conexion.query(
      `INSERT INTO facturas (ci, subtotal, descuento, total)
       VALUES (?, ?, ?, ?)`,
      [
        ci,
        subtotalFactura.toFixed(2),
        descuento.toFixed(2),
        totalFactura.toFixed(2),
      ]
    );

    const facturaId = resultado.insertId;

    for (const linea of lineas) {
      await conexion.query(
        `INSERT INTO factura_detalle
           (factura_id, producto_id, descripcion, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          facturaId,
          linea.producto.id,
          linea.producto.nombre,
          linea.cantidad,
          linea.precio.toFixed(2),
          linea.subtotal.toFixed(2),
        ]
      );

      // Solo los productos con control de stock descuentan inventario.
      if (linea.producto.controla_stock) {
        const stockAnterior = linea.producto.stock;
        const stockNuevo = stockAnterior - linea.cantidad;

        if (stockNuevo < 0) {
          throw errorHttp(
            400,
            `Stock insuficiente de "${linea.producto.nombre}": hay ${stockAnterior}`
          );
        }

        await conexion.query(
          `INSERT INTO movimientos_inventario
             (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, motivo, referencia)
           VALUES (?, 'salida', ?, ?, ?, 'venta', ?)`,
          [
            linea.producto.id,
            -linea.cantidad,
            stockAnterior,
            stockNuevo,
            `factura:${facturaId}`,
          ]
        );

        await conexion.query('UPDATE productos SET stock = ? WHERE id = ?', [
          stockNuevo,
          linea.producto.id,
        ]);

        // Si el mismo producto aparece en dos líneas, la segunda ve el stock nuevo.
        linea.producto.stock = stockNuevo;
      }
    }

    await conexion.commit();
    return obtenerPorId(facturaId);
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function anular(id) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    const [facturas] = await conexion.query(
      'SELECT id, estado FROM facturas WHERE id = ? FOR UPDATE',
      [id]
    );

    if (facturas.length === 0) throw errorHttp(404, 'Factura no encontrada');
    if (facturas[0].estado === 'anulada') {
      throw errorHttp(409, 'La factura ya está anulada');
    }

    const [items] = await conexion.query(
      'SELECT producto_id, cantidad FROM factura_detalle WHERE factura_id = ?',
      [id]
    );

    for (const item of items) {
      if (!item.producto_id) continue;

      const [productos] = await conexion.query(
        'SELECT id, stock, controla_stock FROM productos WHERE id = ? FOR UPDATE',
        [item.producto_id]
      );

      const producto = productos[0];
      if (!producto || !producto.controla_stock) continue;

      const cantidad = Number(item.cantidad);
      const stockNuevo = producto.stock + cantidad;

      await conexion.query(
        `INSERT INTO movimientos_inventario
           (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, motivo, referencia)
         VALUES (?, 'entrada', ?, ?, ?, 'anulación', ?)`,
        [
          producto.id,
          cantidad,
          producto.stock,
          stockNuevo,
          `factura:${id}`,
        ]
      );

      await conexion.query('UPDATE productos SET stock = ? WHERE id = ?', [
        stockNuevo,
        producto.id,
      ]);
    }

    await conexion.query("UPDATE facturas SET estado = 'anulada' WHERE id = ?", [
      id,
    ]);

    await conexion.commit();
    return obtenerPorId(id);
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

module.exports = { listar, obtenerPorId, crear, anular };
