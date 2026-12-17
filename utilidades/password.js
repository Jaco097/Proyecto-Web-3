// TODO [Punto 9] Clasifica la contraseña en débil / intermedia / fuerte.
// Evalúa la fuerza de una contraseña: debil / intermedia / fuerte.
// Puntaje sobre 6: longitud 8+, longitud 12+, minúscula, mayúscula, número, símbolo.

const COMUNES = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'contrasena',
  'contraseña',
  'qwerty123',
  'admin123',
  'iloveyou',
  '11111111',
  'abc12345',
]);

function evaluarFuerza(password) {
  const valor = String(password || '');

  const criterios = {
    longitud: valor.length >= 8,
    longitudLarga: valor.length >= 12,
    minuscula: /[a-z]/.test(valor),
    mayuscula: /[A-Z]/.test(valor),
    numero: /\d/.test(valor),
    simbolo: /[^A-Za-z0-9]/.test(valor),
  };

  let puntaje = 0;
  if (criterios.longitud) puntaje += 1;
  if (criterios.longitudLarga) puntaje += 1;
  if (criterios.minuscula) puntaje += 1;
  if (criterios.mayuscula) puntaje += 1;
  if (criterios.numero) puntaje += 1;
  if (criterios.simbolo) puntaje += 1;

  if (COMUNES.has(valor.toLowerCase())) puntaje = 0;

  let nivel = 'debil';
  if (puntaje >= 5) nivel = 'fuerte';
  else if (puntaje >= 3) nivel = 'intermedia';

  const sugerencias = [];
  if (!criterios.longitud) sugerencias.push('usá al menos 8 caracteres');
  if (!criterios.longitudLarga) sugerencias.push('12 o más caracteres suma seguridad');
  if (!criterios.mayuscula) sugerencias.push('agregá alguna mayúscula');
  if (!criterios.numero) sugerencias.push('agregá algún número');
  if (!criterios.simbolo) sugerencias.push('agregá un símbolo (!@#$...)');

  return { nivel, puntaje, criterios, sugerencias };
}

module.exports = { evaluarFuerza };
