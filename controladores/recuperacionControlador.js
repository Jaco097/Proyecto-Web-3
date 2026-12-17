// TODO [Punto 12] Recuperación de contraseña con código por correo (usa recuperacionRutas.js, recuperacionModelo.js, token.js, correo.js, Recuperar.jsx).
const bcrypt = require('bcryptjs');
const usuarioModelo = require('../modelos/usuarioModelo');
const recuperacionModelo = require('../modelos/recuperacionModelo');
const captcha = require('../utilidades/captcha');
const correo = require('../utilidades/correo');
const { evaluarFuerza } = require('../utilidades/password');
const { generarCodigo, hashToken } = require('../utilidades/token');
const { auditar } = require('../utilidades/auditoria');

const MINUTOS = Math.max(1, Number(process.env.RECUPERACION_MINUTOS) || 30);
const MOSTRAR_TOKEN = process.env.RECUPERACION_MOSTRAR_TOKEN === 'true';
const MAX_INTENTOS_CODIGO = 5;

const intentosFallidosPorEmail = new Map();

const MENSAJE =
  'Si el email corresponde a una cuenta activa, enviamos un código de verificación a tu correo.';

function validarEmail(valor) {
  const email = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  if (!email) return { error: 'email es obligatorio' };
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'email inválido' };
  }
  return { email };
}

// Paso 1: pide el código de verificación (con CAPTCHA para evitar abuso).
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
  intentosFallidosPorEmail.delete(usuario.email);

  const { codigo, hash } = generarCodigo();
  await recuperacionModelo.crear({
    usuarioId: usuario.id,
    tokenHash: hash,
    minutos: MINUTOS,
  });

  const respuesta = { mensaje: MENSAJE, expira_minutos: MINUTOS };

  if (correo.estaConfigurado()) {
    try {
      await correo.enviarCodigoRecuperacion({
        para: usuario.email,
        codigo,
        minutos: MINUTOS,
      });
    } catch (err) {
      console.error('Error al enviar correo de recuperación:', err.message);
      await recuperacionModelo.invalidarPendientes(usuario.id);
      return res.status(500).json({
        error: 'No se pudo enviar el correo de verificación. Intentá de nuevo más tarde.',
      });
    }
  } else if (MOSTRAR_TOKEN) {
    console.warn(
      `[recuperacion] SMTP no configurado. Código para ${usuario.email}: ${codigo}`
    );
    respuesta.codigo = codigo;
  } else {
    await recuperacionModelo.invalidarPendientes(usuario.id);
    return res.status(500).json({
      error:
        'El servicio de correo no está configurado en el servidor (faltan variables SMTP_*).',
    });
  }

  await auditar(req, {
    usuarioId: usuario.id,
    email: usuario.email,
    evento: 'recuperacion',
  });

  res.json(respuesta);
}

// Paso 2: cambia la contraseña usando el código de verificación.
async function restablecer(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  const { error: errorEmail, email } = validarEmail(body.email);
  const codigoRaw =
    typeof body.codigo === 'string'
      ? body.codigo
      : typeof body.token === 'string'
        ? body.token
        : '';
  const codigo = codigoRaw.trim();
  const password = typeof body.password === 'string' ? body.password : '';

  const errores = [];
  if (errorEmail) errores.push(errorEmail);
  if (!/^\d{6}$/.test(codigo)) {
    errores.push('código inválido (debe tener 6 dígitos)');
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

  const registro = await recuperacionModelo.buscarVigente(
    hashToken(codigo),
    email
  );
  if (!registro) {
    const intentos = (intentosFallidosPorEmail.get(email) || 0) + 1;
    if (intentos >= MAX_INTENTOS_CODIGO) {
      const usuario = await usuarioModelo.buscarPorEmail(email);
      if (usuario) await recuperacionModelo.invalidarPendientes(usuario.id);
      intentosFallidosPorEmail.delete(email);
      return res.status(400).json({
        error: 'Demasiados intentos fallidos. Solicitá un nuevo código de verificación.',
      });
    }
    intentosFallidosPorEmail.set(email, intentos);
    return res
      .status(400)
      .json({ error: 'Código inválido, vencido o ya usado' });
  }

  intentosFallidosPorEmail.delete(email);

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
