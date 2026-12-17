require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

// Conexión a la base (XAMPP local o MySQL administrado, por ejemplo Aiven).
// No se crean tablas ni datos: solo el pool de conexiones.

// Aiven (y otros MySQL administrados) exigen SSL. Si además nos pasan el
// certificado CA, validamos el certificado del servidor de verdad.
function opcionesSsl() {
  if (process.env.DB_SSL !== 'true') return {};

  const rutaCa = process.env.DB_SSL_CA;
  let ca = null;

  if (rutaCa) {
    const absoluta = path.isAbsolute(rutaCa)
      ? rutaCa
      : path.join(__dirname, '..', rutaCa);
    if (fs.existsSync(absoluta)) {
      ca = fs.readFileSync(absoluta);
    } else {
      console.warn(`Aviso: no se encontró el certificado DB_SSL_CA en ${absoluta}`);
    }
  }

  return {
    ssl: {
      // Sin CA propia no se puede verificar el certificado de Aiven.
      rejectUnauthorized:
        Boolean(ca) && process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true',
      ...(ca ? { ca } : {}),
    },
  };
}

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
  ...opcionesSsl(),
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
