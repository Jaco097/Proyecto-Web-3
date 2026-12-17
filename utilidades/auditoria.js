// TODO [Punto 13] Log de accesos: usuario, IP, navegador, evento y fecha/hora (usa logModelo.js, esquema.sql, authControlador.js, recuperacionControlador.js, Ajustes.jsx).
const logModelo = require('../modelos/logModelo');

function contexto(req) {
  return {
    ip: req.ip || null,
    navegador: (req.get('user-agent') || '').slice(0, 255) || null,
  };
}

// Nunca debe romper la petición: si falla el log, se avisa por consola.
async function auditar(req, datos) {
  try {
    await logModelo.registrar({ ...contexto(req), ...datos });
  } catch (error) {
    console.error('No se pudo registrar el acceso:', error.message);
  }
}

module.exports = { contexto, auditar };
