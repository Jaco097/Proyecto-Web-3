const { Router } = require('express');
const inventarioControlador = require('../controladores/inventarioControlador');

const router = Router();

router.get('/alertas', inventarioControlador.alertas);

module.exports = router;
