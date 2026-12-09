const { pool } = require('../config/bd');

const CAMPOS_PUBLICOS = 'id, email, rol, activo, creado_en';

async function buscarPorEmail(email) {
  const [filas] = await pool.query(
    `SELECT id, email, rol, password_hash, activo,
            intentos_fallidos, bloqueado_hasta
     FROM usuarios WHERE email = ?`,
    [email]
  );
  return filas[0] || null;
}

async function obtenerPorId(id) {
  const [filas] = await pool.query(
    `SELECT ${CAMPOS_PUBLICOS} FROM usuarios WHERE id = ?`,
    [id]
  );
  return filas[0] || null;
}

async function contar() {
  const [filas] = await pool.query('SELECT COUNT(*) AS total FROM usuarios');
  return filas[0].total;
}

async function crear({ email, passwordHash, rol = 'admin' }) {
  const [resultado] = await pool.query(
    'INSERT INTO usuarios (email, password_hash, rol) VALUES (?, ?, ?)',
    [email, passwordHash, rol]
  );
  return obtenerPorId(resultado.insertId);
}

// Suma un intento fallido y devuelve el total actual.
async function registrarIntentoFallido(id) {
  await pool.query(
    'UPDATE usuarios SET intentos_fallidos = intentos_fallidos + 1 WHERE id = ?',
    [id]
  );

  const [filas] = await pool.query(
    'SELECT intentos_fallidos FROM usuarios WHERE id = ?',
    [id]
  );

  return filas[0] ? Number(filas[0].intentos_fallidos) : 0;
}

async function bloquear(id, minutos) {
  await pool.query(
    `UPDATE usuarios
     SET bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE),
         intentos_fallidos = 0
     WHERE id = ?`,
    [minutos, id]
  );
}

async function limpiarIntentos(id) {
  await pool.query(
    `UPDATE usuarios
     SET intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE id = ?`,
    [id]
  );
}

async function obtenerConPasswordPorId(id) {
  const [filas] = await pool.query(
    `SELECT id, email, rol, password_hash, activo
     FROM usuarios WHERE id = ?`,
    [id]
  );
  return filas[0] || null;
}

async function cambiarEmail(id, email) {
  await pool.query('UPDATE usuarios SET email = ? WHERE id = ?', [email, id]);
  return obtenerPorId(id);
}

// Cambia la clave y deja la cuenta lista para usar (sin bloqueo pendiente).
async function cambiarPassword(id, passwordHash) {
  await pool.query(
    `UPDATE usuarios
     SET password_hash = ?,
         intentos_fallidos = 0,
         bloqueado_hasta = NULL
     WHERE id = ?`,
    [passwordHash, id]
  );
}

module.exports = {
  buscarPorEmail,
  obtenerPorId,
  obtenerConPasswordPorId,
  contar,
  crear,
  registrarIntentoFallido,
  bloquear,
  limpiarIntentos,
  cambiarEmail,
  cambiarPassword,
};
