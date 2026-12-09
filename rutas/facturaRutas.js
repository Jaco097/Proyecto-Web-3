const { Router } = require('express');
const facturaControlador = require('../controladores/facturaControlador');
const { auth, autorizar } = require('../middlewares/auth');

const router = Router();

// Público
router.get('/', facturaControlador.listar);
router.get('/:id/pdf', facturaControlador.pdf);
router.get('/:id', facturaControlador.obtener);

// Protegido: admin y vendedor pueden facturar
router.post('/', auth, autorizar('admin', 'vendedor'), facturaControlador.crear);
router.put(
  '/:id/anular',
  auth,
  autorizar('admin', 'vendedor'),
  facturaControlador.anular
);

module.exports = router;
