const { pool } = require('../config/bd');

// Modelo de productos: acá vive el SQL.

const CAMPOS =
  'id, nombre, descripcion, categoria, unidad, precio, stock, stock_minimo, controla_stock, activo, creado_en, actualizado_en';

async function listar({ buscar, categoria, activo, limite = 50, desplazamiento = 0 } = {}) {
  const condiciones = [];
  const valores = [];

  if (activo !== undefined) {
    condiciones.push('activo = ?');
    valores.push(activo ? 1 : 0);
  }

  if (categoria) {
    condiciones.push('categoria = ?');
    valores.push(categoria);
  }

  if (buscar) {
    condiciones.push('(nombre LIKE ? OR descripcion LIKE ?)');
    valores.push(`%${buscar}%`, `%${buscar}%`);
  }

  const sql = `
    SELECT ${CAMPOS}
    FROM productos
    ${condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : ''}
    ORDER BY id DESC
    LIMIT ? OFFSET ?`;

  const [filas] = await pool.query(sql, [
    ...valores,
    Number(limite),
    Number(desplazamiento),
  ]);
  return filas;
}

async function obtenerPorId(id) {
  const [filas] = await pool.query(
    `SELECT ${CAMPOS} FROM productos WHERE id = ?`,
    [id]
  );
  return filas[0] || null;
}

async function crear(datos) {
  const columnas = Object.keys(datos);
  const marcadores = columnas.map(() => '?').join(', ');

  const [resultado] = await pool.query(
    `INSERT INTO productos (${columnas.join(', ')}) VALUES (${marcadores})`,
    Object.values(datos)
  );

  return obtenerPorId(resultado.insertId);
}

async function actualizar(id, datos) {
  const columnas = Object.keys(datos);
  if (columnas.length === 0) return obtenerPorId(id);

  const asignaciones = columnas.map((columna) => `${columna} = ?`).join(', ');

  await pool.query(`UPDATE productos SET ${asignaciones} WHERE id = ?`, [
    ...Object.values(datos),
    id,
  ]);

  return obtenerPorId(id);
}

async function desactivar(id) {
  const [resultado] = await pool.query(
    'UPDATE productos SET activo = 0 WHERE id = ?',
    [id]
  );
  return resultado.affectedRows > 0;
}

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  desactivar,
};
