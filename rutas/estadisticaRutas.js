const { Router } = require('express');
const estadisticaControlador = require('../controladores/estadisticaControlador');
const { auth, autorizar } = require('../middlewares/auth');

const router = Router();

// Solo el admin ve las ventas
router.get(
  '/ventas',
  auth,
  autorizar('admin'),
  estadisticaControlador.ventas
);

module.exports = router;
