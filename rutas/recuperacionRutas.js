const { Router } = require('express');
const recuperacionControlador = require('../controladores/recuperacionControlador');

const router = Router();

router.post('/olvidar', recuperacionControlador.olvidar);
router.post('/restablecer', recuperacionControlador.restablecer);

module.exports = router;
