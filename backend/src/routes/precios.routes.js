const router = require('express').Router();
const c = require('../controllers/precioController');
const { verificarToken } = require('../middleware/auth.middleware');

router.get('/tendencias', verificarToken, c.tendencias);
router.get('/historico/:producto_id', verificarToken, c.historico);
router.get('/sugerido/:producto_id', verificarToken, c.sugerido);

module.exports = router;
