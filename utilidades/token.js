const crypto = require('crypto');

// Token / código de recuperación: en la base solo se guarda su hash SHA-256.

function generarToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
}

function generarCodigo() {
  const codigo = String(crypto.randomInt(100000, 1000000));
  return { codigo, hash: hashToken(codigo) };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

module.exports = { generarToken, generarCodigo, hashToken };
