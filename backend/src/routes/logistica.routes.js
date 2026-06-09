const router = require('express').Router();
const c = require('../controllers/logisticaController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.get('/', verificarToken, c.listarGestores);
router.get('/tarifa', verificarToken, c.calcularTarifaEndpoint);
router.get('/mis-entregas', verificarToken, soloRoles('gestor'), c.misEntregas);
router.get('/:id', verificarToken, c.obtenerGestor);
router.post('/', verificarToken, soloRoles('gestor'), c.registrarGestor);
router.patch('/:id/aceptar', verificarToken, soloRoles('gestor'), c.aceptarEntrega);
router.patch('/:id/entregado', verificarToken, soloRoles('gestor'), c.marcarEntregado);

module.exports = router;
