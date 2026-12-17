// TODO [Punto 10] Autenticación JWT y permisos por rol (login del sistema).
const jwt = require('jsonwebtoken');

// Exige "Authorization: Bearer <token>" y deja el usuario en req.usuario.
function auth(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res
      .status(401)
      .json({ error: 'Falta el token: usá Authorization: Bearer <token>' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = {
      id: payload.sub,
      email: payload.email,
      rol: payload.rol,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o vencido' });
  }
}

// Permisos por rol. Uso: autorizar('admin') o autorizar('admin', 'vendedor').
function autorizar(...roles) {
  return (req, res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return res
        .status(403)
        .json({ error: 'No tenés permiso para realizar esta acción' });
    }
    next();
  };
}

module.exports = { auth, autorizar };
