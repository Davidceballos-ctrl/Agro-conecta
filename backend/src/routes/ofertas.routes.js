const router = require('express').Router();
const c = require('../controllers/ofertaController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');
const { upload } = require('../middleware/upload.middleware');

router.get('/', c.listar);
router.get('/mis-ofertas', verificarToken, soloRoles('productor'), c.misOfertas);
router.get('/:id', c.obtener);
router.post('/', verificarToken, soloRoles('productor'), upload.array('imagenes', 3), c.crear);
router.put('/:id', verificarToken, c.actualizar);
router.patch('/:id/estado', verificarToken, c.cambiarEstado);
router.delete('/:id', verificarToken, c.eliminar);

module.exports = router;
