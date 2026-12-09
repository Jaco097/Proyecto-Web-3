require('dotenv').config({ quiet: true });

const mysql = require('mysql2/promise');

// Conexión a la base (XAMPP / MariaDB).
// No se crean tablas ni datos: solo el pool de conexiones.
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tiendapo',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  dateStrings: true,
  ...(process.env.DB_SSL === 'true'
    ? {
        ssl: {
          rejectUnauthorized:
            process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true',
        },
      }
    : {}),
});

async function probarConexion() {
  const conexion = await pool.getConnection();
  try {
    const [filas] = await conexion.query(
      'SELECT VERSION() AS version, DATABASE() AS bd'
    );
    return filas[0];
  } finally {
    conexion.release();
  }
}

module.exports = { pool, probarConexion };
