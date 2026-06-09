require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { sequelize } = require('./models');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
app.use('/api/productos', require('./routes/productos.routes'));
app.use('/api/ofertas', require('./routes/ofertas.routes'));
app.use('/api/transacciones', require('./routes/transacciones.routes'));
app.use('/api/precios', require('./routes/precios.routes'));
app.use('/api/gestores', require('./routes/logistica.routes'));
app.use('/api/clima', require('./routes/clima.routes'));
app.use('/api/calificaciones', require('./routes/calificaciones.routes'));
app.use('/api/whatsapp', require('./routes/whatsapp.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', nombre: 'Agro-Conecta API v2', version: '2.0.0' }));

// Endpoint público para la Landing page (sin autenticación)
app.get('/api/estadisticas-publicas', async (req, res) => {
  try {
    const { Usuario, Oferta, Transaccion, Producto } = require('./models');
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const [usuarios, ofertasHoy, productores, municipios] = await Promise.all([
      Usuario.count({ where: { activo: true } }),
      Oferta.count({ where: { estado: 'activa', createdAt: { [require('sequelize').Op.gte]: hoy } } }),
      Usuario.count({ where: { rol: 'productor', activo: true } }),
      Oferta.count({ where: { estado: 'activa' }, distinct: true, col: 'municipio_origen' }),
    ]);
    res.json({ usuarios, ofertasHoy, productores, ofertasActivas: municipios });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3001;

sequelize.sync({ force: false }).then(async () => {
  console.log('✅ Base de datos sincronizada (v2)');

  // Iniciar jobs automáticos
  try {
    require('./jobs/ofertasVencidas.job');
    console.log('⏰ Job ofertas vencidas iniciado');
  } catch (e) { console.log('Job ofertas vencidas no disponible:', e.message); }

  try {
    require('./jobs/alertasClimaticas.job');
    console.log('🌦️  Job alertas climáticas iniciado');
  } catch (e) { console.log('Job alertas climáticas no disponible:', e.message); }

  app.listen(PORT, () => console.log(`🌱 Agro-Conecta API v2 corriendo en http://localhost:${PORT}`));
}).catch(err => console.error('❌ Error BD:', err));
