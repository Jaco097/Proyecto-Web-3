const { pool } = require('../config/bd');

// Tokens de recuperación de contraseña (un solo uso, con vencimiento).

async function crear({ usuarioId, tokenHash, minutos }) {
  await pool.query(
    `INSERT INTO recuperacion_password (usuario_id, token_hash, expira)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [usuarioId, tokenHash, minutos]
  );
}

async function buscarVigente(tokenHash, email) {
  const filtroEmail = email ? 'AND u.email = ?' : '';
  const params = email ? [tokenHash, email] : [tokenHash];
  const [filas] = await pool.query(
    `SELECT r.id, r.usuario_id, r.expira, u.email
     FROM recuperacion_password r
     JOIN usuarios u ON u.id = r.usuario_id
     WHERE r.token_hash = ?
       AND r.usado = 0
       AND r.expira > NOW()
       AND u.activo = 1
       ${filtroEmail}
     LIMIT 1`,
    params
  );
  return filas[0] || null;
}

async function marcarUsado(id) {
  await pool.query(
    'UPDATE recuperacion_password SET usado = 1 WHERE id = ?',
    [id]
  );
}

// Al pedir un token nuevo o cambiar la clave, los anteriores dejan de servir.
async function invalidarPendientes(usuarioId) {
  await pool.query(
    `UPDATE recuperacion_password
     SET usado = 1
     WHERE usuario_id = ? AND usado = 0`,
    [usuarioId]
  );
}

module.exports = { crear, buscarVigente, marcarUsado, invalidarPendientes };
