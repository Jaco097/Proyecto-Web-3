const { pool } = require('../config/bd');

// Registro de accesos: ingreso, salida, intento fallido y bloqueo.

const EVENTOS = ['ingreso', 'salida', 'fallido', 'bloqueado', 'recuperacion'];

async function registrar({ usuarioId = null, email, ip = null, navegador = null, evento }) {
  await pool.query(
    `INSERT INTO logs_acceso (usuario_id, email, ip, navegador, evento)
     VALUES (?, ?, ?, ?, ?)`,
    [usuarioId, email, ip, navegador, evento]
  );
}

async function listar({ evento, limit, offset }) {
  const condiciones = [];
  const valores = [];

  if (evento) {
    condiciones.push('evento = ?');
    valores.push(evento);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';

  const [totalFilas] = await pool.query(
    `SELECT COUNT(*) AS total FROM logs_acceso ${where}`,
    valores
  );

  const [filas] = await pool.query(
    `SELECT l.id, l.usuario_id, l.email, l.ip, l.navegador, l.evento, l.creado_en
     FROM logs_acceso l
     ${where}
     ORDER BY l.id DESC
     LIMIT ? OFFSET ?`,
    [...valores, limit, offset]
  );

  return { total: Number(totalFilas[0].total), logs: filas };
}

module.exports = { EVENTOS, registrar, listar };
