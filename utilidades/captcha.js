const crypto = require('crypto');

// TODO [Punto 10] CAPTCHA obligatorio para ingresar al sistema.
// CAPTCHA simple en memoria: suma de dos números, un solo uso y 5 minutos.
// Para un despliegue con varias instancias habría que usar Redis.

const pendientes = new Map();
const VIGENCIA_MS = 5 * 60 * 1000;

function crear() {
  const a = 1 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * 9);
  const id = crypto.randomUUID();

  pendientes.set(id, { respuesta: a + b, expira: Date.now() + VIGENCIA_MS });

  return {
    id,
    pregunta: `¿Cuánto es ${a} + ${b}?`,
    vigencia_segundos: VIGENCIA_MS / 1000,
  };
}

function verificar(id, respuesta) {
  const item = pendientes.get(id);
  if (!item) {
    return { ok: false, motivo: 'CAPTCHA inválido, vencido o ya usado' };
  }

  pendientes.delete(id); // un solo uso, aunque la respuesta sea incorrecta

  if (Date.now() > item.expira) {
    return { ok: false, motivo: 'CAPTCHA vencido, pedí uno nuevo' };
  }

  if (Number(String(respuesta).trim()) !== item.respuesta) {
    return { ok: false, motivo: 'Respuesta de CAPTCHA incorrecta' };
  }

  return { ok: true };
}

// Valida el captcha que viene en el cuerpo. Devuelve el motivo o null si está bien.
function validarCuerpo(cuerpo) {
  const body = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};

  if (typeof body.captcha_id !== 'string' || body.captcha_id.trim() === '') {
    return 'captcha_id es obligatorio (pedí uno en GET /api/auth/captcha)';
  }
  if (
    body.captcha_respuesta === undefined ||
    body.captcha_respuesta === null ||
    body.captcha_respuesta === ''
  ) {
    return 'captcha_respuesta es obligatoria';
  }

  const resultado = verificar(body.captcha_id, body.captcha_respuesta);
  return resultado.ok ? null : resultado.motivo;
}

const limpieza = setInterval(() => {
  const ahora = Date.now();
  for (const [id, item] of pendientes) {
    if (item.expira <= ahora) pendientes.delete(id);
  }
}, 60 * 1000);

if (typeof limpieza.unref === 'function') limpieza.unref();

module.exports = { crear, verificar, validarCuerpo };
