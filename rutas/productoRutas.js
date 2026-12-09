const { Router } = require('express');
const productoControlador = require('../controladores/productoControlador');
const inventarioControlador = require('../controladores/inventarioControlador');
const { auth, autorizar } = require('../middlewares/auth');

const router = Router();

// Público
router.get('/', productoControlador.listar);

// Protegido (solo admin)
router.post('/', auth, autorizar('admin'), productoControlador.crear);

// Inventario del producto
router.get('/:id/inventario', inventarioControlador.historial);
router.post(
  '/:id/inventario',
  auth,
  autorizar('admin'),
  inventarioControlador.registrar
);

// Público
router.get('/:id', productoControlador.obtener);

// Protegido (solo admin)
router.put('/:id', auth, autorizar('admin'), productoControlador.actualizar);
router.delete('/:id', auth, autorizar('admin'), productoControlador.eliminar);

module.exports = router;
