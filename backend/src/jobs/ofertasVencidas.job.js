const { Oferta } = require('../models');
const { Op } = require('sequelize');

// Marcar ofertas vencidas automáticamente cada hora
async function marcarVencidas() {
  try {
    const [count] = await Oferta.update(
      { estado: 'vencida' },
      { where: { estado: 'activa', fecha_vencimiento: { [Op.lt]: new Date() } } }
    );
    if (count > 0) console.log(`⏰ ${count} oferta(s) marcadas como vencidas`);
  } catch (err) {
    console.error('Error en job ofertas vencidas:', err.message);
  }
}

// Ejecutar al inicio y cada hora
marcarVencidas();
setInterval(marcarVencidas, 60 * 60 * 1000);

module.exports = { marcarVencidas };
