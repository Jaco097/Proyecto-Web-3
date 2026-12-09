const { Router } = require('express');
const authControlador = require('../controladores/authControlador');
const { auth, autorizar } = require('../middlewares/auth');

const router = Router();

router.get('/captcha', authControlador.obtenerCaptcha);
router.post('/registro', authControlador.registro);
router.post('/login', authControlador.login);
router.post('/logout', auth, authControlador.logout);
router.get('/me', auth, authControlador.me);
router.put('/email', auth, authControlador.cambiarEmail);
router.put('/password', auth, authControlador.cambiarPassword);
router.get('/logs', auth, autorizar('admin'), authControlador.logs);
router.get(
  '/admin/ajustes',
  auth,
  autorizar('admin'),
  authControlador.obtenerAjustes
);

module.exports = router;
