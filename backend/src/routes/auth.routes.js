const router = require('express').Router();
const { registro, login, refresh, logout, perfil } = require('../controllers/authController');
const { verificarToken } = require('../middleware/auth.middleware');

router.post('/registro', registro);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', verificarToken, logout);
router.get('/perfil', verificarToken, perfil);

module.exports = router;
