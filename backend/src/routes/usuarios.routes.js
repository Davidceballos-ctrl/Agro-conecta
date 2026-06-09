const router = require('express').Router();
const c = require('../controllers/usuarioController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.get('/', verificarToken, soloRoles('admin'), c.listar);
router.get('/:id', verificarToken, c.obtener);
router.put('/:id', verificarToken, c.actualizar);
router.delete('/:id', verificarToken, soloRoles('admin'), c.eliminar);
router.patch('/:id/activar', verificarToken, soloRoles('admin'), c.activar);

module.exports = router;
