const router = require('express').Router();
const c = require('../controllers/adminController');
const logC = require('../controllers/logisticaController');
const { verificarToken } = require('../middleware/auth.middleware');
const { soloRoles } = require('../middleware/rol.middleware');

router.use(verificarToken, soloRoles('admin'));

// Dashboard
router.get('/kpis', c.kpis);
router.get('/reporte-mercado', c.reporteMercado);

// Exportaciones (CSV y Excel con ExcelJS)
router.get('/usuarios-csv', c.usuariosCSV);
router.get('/usuarios/exportar-csv', c.usuariosCSV);
router.get('/usuarios/exportar-excel', c.usuariosExcel);
router.get('/transacciones/exportar-excel', c.transaccionesExcel);
router.get('/ofertas/exportar-excel', c.ofertasExcel);

// Gestores
router.get('/gestores', logC.listarTodosGestores);
router.post('/gestores/:id/certificar', logC.certificarGestor);

// Clima — actualización manual forzada
router.post('/clima/actualizar-ahora', c.forzarActualizacionClima);

// Supabase — configuración y sincronización
const sb = require('../controllers/supabaseController');
router.get('/supabase/config',                sb.getConfig);
router.post('/supabase/config',               sb.saveConfig);
router.post('/supabase/test',                 sb.testConexion);
router.post('/supabase/sync/usuarios',        sb.sincronizarUsuarios);
router.post('/supabase/sync/productos',       sb.sincronizarProductos);
router.post('/supabase/sync/ofertas',         sb.sincronizarOfertas);
router.post('/supabase/sync/transacciones',   sb.sincronizarTransacciones);

module.exports = router;
