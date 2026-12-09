const crypto = require('crypto');

// Token de recuperación: 32 bytes aleatorios (64 caracteres hex).
// En la base solo se guarda su hash SHA-256.

function generarToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, hash: hashToken(token) };
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

module.exports = { generarToken, hashToken };
