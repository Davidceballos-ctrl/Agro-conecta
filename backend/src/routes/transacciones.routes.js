const router = require('express').Router();
const c = require('../controllers/transaccionController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.get('/', verificarToken, soloRoles('admin'), c.listarTodas);
router.get('/mis-pedidos', verificarToken, soloRoles('comprador'), c.misPedidos);
router.get('/mis-ventas', verificarToken, soloRoles('productor'), c.misVentas);
router.post('/', verificarToken, soloRoles('comprador'), c.crear);
router.patch('/:id/estado', verificarToken, c.cambiarEstado);

module.exports = router;
