const bcrypt = require('bcryptjs');
const usuarioModelo = require('../modelos/usuarioModelo');
const recuperacionModelo = require('../modelos/recuperacionModelo');
const captcha = require('../utilidades/captcha');
const { evaluarFuerza } = require('../utilidades/password');
const { generarToken, hashToken } = require('../utilidades/token');
const { auditar } = require('../utilidades/auditoria');

const MINUTOS = Math.max(1, Number(process.env.RECUPERACION_MINUTOS) || 30);
const MOSTRAR_TOKEN = process.env.RECUPERACION_MOSTRAR_TOKEN !== 'false';

const MENSAJE =
  'Si el email corresponde a una cuenta activa, se generó un token de recuperación.';

function validarEmail(valor) {
  const email = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (!email) return { error: 'email es obligatorio' };
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'email inválido' };
  }
  return { email };
}

// Paso 1: pide el token (con CAPTCHA para evitar abuso).
async function olvidar(req, res) {
  const { error, email } = validarEmail(req.body && req.body.email);
  if (error) return res.status(400).json({ error });

  const errorCaptcha = captcha.validarCuerpo(req.body);
  if (errorCaptcha) return res.status(400).json({ error: errorCaptcha });

  const usuario = await usuarioModelo.buscarPorEmail(email);

  // Misma respuesta exista o no la cuenta (no revela emails registrados).
  if (!usuario || !usuario.activo) {
    return res.json({ mensaje: MENSAJE, expira_minutos: MINUTOS });
  }

  await recuperacionModelo.invalidarPendientes(usuario.id);

  const { token, hash } = generarToken();
  await recuperacionModelo.crear({
    usuarioId: usuario.id,
    tokenHash: hash,
    minutos: MINUTOS,
  });

  await auditar(req, {
    usuarioId: usuario.id,
    email: usuario.email,
    evento: 'recuperacion',
  });

  const respuesta = { mensaje: MENSAJE, expira_minutos: MINUTOS };

  // En el TP no hay servidor de correo: se devuelve el token para poder probar.
  // Con RECUPERACION_MOSTRAR_TOKEN=false se omite (se enviaría por email).
  if (MOSTRAR_TOKEN) respuesta.token = token;

  res.json(respuesta);
}

// Paso 2: cambia la contraseña usando el token.
async function restablecer(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  const token = typeof body.token === 'string' ? body.token.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const errores = [];
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    errores.push('token inválido (debe tener 64 caracteres hexadecimales)');
  }
  if (!password) errores.push('password es obligatoria');
  if (errores.length) return res.status(400).json({ errores });

  const fuerza = evaluarFuerza(password);
  if (fuerza.nivel === 'debil') {
    return res.status(400).json({
      error: 'La contraseña es débil',
      nivel: fuerza.nivel,
      sugerencias: fuerza.sugerencias,
    });
  }

  const registro = await recuperacionModelo.buscarVigente(hashToken(token));
  if (!registro) {
    return res
      .status(400)
      .json({ error: 'Token inválido, vencido o ya usado' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await usuarioModelo.cambiarPassword(registro.usuario_id, passwordHash);

  await recuperacionModelo.marcarUsado(registro.id);
  await recuperacionModelo.invalidarPendientes(registro.usuario_id);

  await auditar(req, {
    usuarioId: registro.usuario_id,
    email: registro.email,
    evento: 'recuperacion',
  });

  res.json({ mensaje: 'Contraseña actualizada. Ya podés iniciar sesión.' });
}

module.exports = { olvidar, restablecer };
