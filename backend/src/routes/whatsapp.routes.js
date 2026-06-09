const router = require('express').Router();
const c = require('../controllers/whatsappController');
const { verificarToken } = require('../middleware/auth.middleware');

router.post('/recibir', c.recibirMensaje);
router.post('/parsear-voz', verificarToken, c.parsearVoz);

module.exports = router;
