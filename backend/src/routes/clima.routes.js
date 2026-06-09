const router = require('express').Router();
const c = require('../controllers/climaController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.get('/alertas', c.listarAlertas);
router.get('/alertas-activas', c.alertasActivas);
router.post('/alertas', verificarToken, soloRoles('admin'), c.crearAlerta);
router.patch('/alertas/:id', verificarToken, soloRoles('admin'), c.desactivarAlerta);

module.exports = router;
