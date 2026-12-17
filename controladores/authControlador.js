// TODO [Punto 9] La contraseña se guarda encriptada con bcrypt (hash + salt).
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioModelo = require('../modelos/usuarioModelo');
const recuperacionModelo = require('../modelos/recuperacionModelo');
const logModelo = require('../modelos/logModelo');
const captcha = require('../utilidades/captcha');
const correo = require('../utilidades/correo');
const { evaluarFuerza } = require('../utilidades/password');
const { auditar } = require('../utilidades/auditoria');

// TODO [Punto 11] Máximo 3 intentos fallidos y bloqueo temporal de la cuenta.
const MAX_INTENTOS = Math.max(1, Number(process.env.LOGIN_MAX_INTENTOS) || 3);
const BLOQUEO_MINUTOS = Math.max(
  1,
  Number(process.env.LOGIN_BLOQUEO_MINUTOS) || 15
);
const RECUPERACION_MINUTOS = Math.max(
  1,
  Number(process.env.RECUPERACION_MINUTOS) || 30
);

function firmarToken(usuario) {
  return jwt.sign(
    { sub: usuario.id, email: usuario.email, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '8h' }
  );
}

function validarCredenciales(cuerpo) {
  const body = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  const errores = [];

  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    errores.push('email es obligatorio');
  } else if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errores.push('email inválido');
  }

  if (!password) errores.push('password es obligatoria');

  return { errores, email, password };
}

function obtenerCaptcha(req, res) {
  res.json(captcha.crear());
}

// Solo funciona mientras no exista ningún usuario (primer arranque).
async function registro(req, res) {
  const { errores, email, password } = validarCredenciales(req.body);
  if (errores.length) return res.status(400).json({ errores });

  const errorCaptcha = captcha.validarCuerpo(req.body);
  if (errorCaptcha) return res.status(400).json({ error: errorCaptcha });

  const fuerza = evaluarFuerza(password);
  if (fuerza.nivel === 'debil') {
    return res.status(400).json({
      error: 'La contraseña es débil',
      nivel: fuerza.nivel,
      sugerencias: fuerza.sugerencias,
    });
  }

  const total = await usuarioModelo.contar();
  if (total > 0) {
    return res
      .status(409)
      .json({ error: 'Ya existe un usuario; el registro está cerrado' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const usuario = await usuarioModelo.crear({
      email,
      passwordHash,
      rol: 'admin',
    });

    await auditar(req, {
      usuarioId: usuario.id,
      email: usuario.email,
      evento: 'ingreso',
    });

    res.status(201).json({
      token: firmarToken(usuario),
      usuario,
      fuerza: fuerza.nivel,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res
        .status(409)
        .json({ error: 'Ya existe un usuario con ese email' });
    }
    throw error;
  }
}

async function login(req, res) {
  const { errores, email, password } = validarCredenciales(req.body);
  if (errores.length) return res.status(400).json({ errores });

  const errorCaptcha = captcha.validarCuerpo(req.body);
  if (errorCaptcha) return res.status(400).json({ error: errorCaptcha });

  const usuario = await usuarioModelo.buscarPorEmail(email);

  // Mismo mensaje para usuario inexistente, inactivo o clave incorrecta.
  if (!usuario || !usuario.activo) {
    await auditar(req, {
      usuarioId: usuario ? usuario.id : null,
      email,
      evento: 'fallido',
    });
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  if (usuario.bloqueado_hasta) {
    const restanteMs =
      new Date(usuario.bloqueado_hasta).getTime() - Date.now();

    if (restanteMs > 0) {
      const minutos = Math.ceil(restanteMs / 60000);

      await auditar(req, {
        usuarioId: usuario.id,
        email,
        evento: 'bloqueado',
      });

      return res.status(423).json({
        error: `Cuenta bloqueada por demasiados intentos. Probá de nuevo en ${minutos} minuto(s).`,
        minutos_restantes: minutos,
      });
    }
  }

  const coincide = await bcrypt.compare(password, usuario.password_hash);

  if (!coincide) {
    const intentos = await usuarioModelo.registrarIntentoFallido(usuario.id);

    await auditar(req, {
      usuarioId: usuario.id,
      email,
      evento: 'fallido',
    });

    if (intentos >= MAX_INTENTOS) {
      await usuarioModelo.bloquear(usuario.id, BLOQUEO_MINUTOS);
      await auditar(req, {
        usuarioId: usuario.id,
        email,
        evento: 'bloqueado',
      });

      return res.status(423).json({
        error: `Demasiados intentos fallidos. Cuenta bloqueada por ${BLOQUEO_MINUTOS} minutos.`,
        minutos_restantes: BLOQUEO_MINUTOS,
      });
    }

    return res.status(401).json({
      error: 'Credenciales inválidas',
      intentos_restantes: Math.max(MAX_INTENTOS - intentos, 0),
    });
  }

  await usuarioModelo.limpiarIntentos(usuario.id);

  await auditar(req, {
    usuarioId: usuario.id,
    email,
    evento: 'ingreso',
  });

  res.json({
    token: firmarToken(usuario),
    usuario: { id: usuario.id, email: usuario.email, rol: usuario.rol },
  });
}

// Con JWT el token no se puede invalidar desde el servidor; solo se registra la salida.
async function logout(req, res) {
  await auditar(req, {
    usuarioId: req.usuario.id,
    email: req.usuario.email,
    evento: 'salida',
  });

  res.status(204).end();
}

async function me(req, res) {
  const usuario = await usuarioModelo.obtenerPorId(req.usuario.id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  res.json(usuario);
}

async function logs(req, res) {
  const evento =
    req.query.evento === undefined
      ? undefined
      : String(req.query.evento).trim().toLowerCase();

  if (evento && !logModelo.EVENTOS.includes(evento)) {
    return res.status(400).json({
      error: `evento debe ser uno de: ${logModelo.EVENTOS.join(', ')}`,
    });
  }

  const limitBruto =
    req.query.limit === undefined ? 50 : Number(req.query.limit);
  const offsetBruto =
    req.query.offset === undefined ? 0 : Number(req.query.offset);

  const limit = Number.isInteger(limitBruto)
    ? Math.min(Math.max(limitBruto, 1), 200)
    : 50;
  const offset = Number.isInteger(offsetBruto) ? Math.max(offsetBruto, 0) : 0;

  const datos = await logModelo.listar({ evento, limit, offset });
  res.json(datos);
}

// Config pública del entorno de la API (sin exponer secretos).
async function obtenerAjustes(req, res) {
  res.json({
    cuenta: {
      max_intentos: MAX_INTENTOS,
      bloqueo_minutos: BLOQUEO_MINUTOS,
    },
    recuperacion: {
      minutos: RECUPERACION_MINUTOS,
      mostrar_token: process.env.RECUPERACION_MOSTRAR_TOKEN === 'true',
      correo_configurado: correo.estaConfigurado(),
    },
    token: {
      expira: process.env.JWT_EXPIRES || '8h',
    },
  });
}

async function cambiarEmail(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const email =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const passwordActual =
    typeof body.password_actual === 'string' ? body.password_actual : '';

  const errores = [];
  if (!email) {
    errores.push('email es obligatorio');
  } else if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errores.push('email inválido');
  }
  if (!passwordActual) {
    errores.push('password_actual es obligatoria');
  }
  if (errores.length) return res.status(400).json({ errores });

  const usuario = await usuarioModelo.obtenerConPasswordPorId(req.usuario.id);
  if (!usuario || !usuario.activo) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  const coincide = await bcrypt.compare(passwordActual, usuario.password_hash);
  if (!coincide) {
    return res.status(400).json({ error: 'La contraseña actual es incorrecta' });
  }

  if (email === usuario.email) {
    return res
      .status(400)
      .json({ error: 'El nuevo correo debe ser diferente al actual' });
  }

  try {
    const actualizado = await usuarioModelo.cambiarEmail(usuario.id, email);
    res.json({
      mensaje: 'Correo actualizado correctamente.',
      token: firmarToken(actualizado),
      usuario: actualizado,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res
        .status(409)
        .json({ error: 'Ya existe un usuario con ese correo' });
    }
    throw error;
  }
}

async function cambiarPassword(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const passwordActual =
    typeof body.password_actual === 'string' ? body.password_actual : '';
  const passwordNueva =
    typeof body.password_nueva === 'string' ? body.password_nueva : '';

  const errores = [];
  if (!passwordActual) errores.push('password_actual es obligatoria');
  if (!passwordNueva) errores.push('password_nueva es obligatoria');
  if (errores.length) return res.status(400).json({ errores });

  if (passwordNueva === passwordActual) {
    return res
      .status(400)
      .json({ error: 'La nueva contraseña debe ser diferente a la actual' });
  }

  const fuerza = evaluarFuerza(passwordNueva);
  if (fuerza.nivel === 'debil') {
    return res.status(400).json({
      error: 'La contraseña es débil',
      nivel: fuerza.nivel,
      sugerencias: fuerza.sugerencias,
    });
  }

  const usuario = await usuarioModelo.obtenerConPasswordPorId(req.usuario.id);
  if (!usuario || !usuario.activo) {
    return res.status(404).json({ error: 'Usuario no encontrado' });
  }

  const coincide = await bcrypt.compare(passwordActual, usuario.password_hash);
  if (!coincide) {
    return res.status(400).json({ error: 'La contraseña actual es incorrecta' });
  }

  const passwordHash = await bcrypt.hash(passwordNueva, 10);
  await usuarioModelo.cambiarPassword(usuario.id, passwordHash);
  await recuperacionModelo.invalidarPendientes(usuario.id);

  res.json({ mensaje: 'Contraseña actualizada correctamente.' });
}

module.exports = {
  registro,
  login,
  logout,
  me,
  logs,
  obtenerCaptcha,
  obtenerAjustes,
  cambiarEmail,
  cambiarPassword,
};
