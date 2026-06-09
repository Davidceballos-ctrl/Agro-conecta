const router = require('express').Router();
const c = require('../controllers/productoController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.get('/', c.listar);
router.get('/:id', c.obtener);
router.post('/', verificarToken, soloRoles('admin'), c.crear);
router.put('/:id', verificarToken, soloRoles('admin'), c.actualizar);

module.exports = router;
