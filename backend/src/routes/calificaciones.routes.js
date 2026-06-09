const router = require('express').Router();
const c = require('../controllers/calificacionController');
const { verificarToken } = require('../middleware/auth.middleware');

router.post('/', verificarToken, c.crear);
router.get('/usuario/:id', verificarToken, c.porUsuario);
router.get('/productor/:id', c.resumenProductor);   // público — sin auth

module.exports = router;
