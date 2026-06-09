/**
 * Seeder: Vincula rutas de imagen real a cada producto en la BD
 * Las imágenes deben estar en: frontend/public/assets/productos/
 *
 * Ejecutar: node src/seeders/productosImagenes.seeder.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { sequelize, Producto } = require('../models');

// Mapeo exacto: nombre del producto en BD → ruta pública de imagen
const IMAGENES = {
  'Papa pastusa':       '/assets/productos/tuberculos/papa-pastusa.jpg',
  'Papa criolla':       '/assets/productos/tuberculos/papa-criolla.webp',
  'Papa capira':        '/assets/productos/tuberculos/papa-capira.webp',
  'Yuca':               '/assets/productos/tuberculos/yuca.webp',
  'Arracacha':          '/assets/productos/tuberculos/arracacha.webp',
  'Choclo (mazorca)':   '/assets/productos/granos/choclo.jpg',
  'Frijol bola roja':   '/assets/productos/granos/frijol-bola-roja.jpg',
  'Arveja':             '/assets/productos/granos/arveja.jpg',
  'Aguacate hass':      '/assets/productos/frutas/aguacate-hass.webp',
  'Lulo':               '/assets/productos/frutas/lulo.jpg',
  'Mora de castilla':   '/assets/productos/frutas/mora-castilla.jpg',
  'Tomate de árbol':    '/assets/productos/frutas/tomate-arbol.webp',
  'Plátano dominico':   '/assets/productos/frutas/platano.webp',   // si existe
  'Zanahoria':          '/assets/productos/hortalizas/zanahoria.webp',
  'Remolacha':          '/assets/productos/hortalizas/remolacha.webp',
  'Cilantro':           '/assets/productos/hortalizas/cilantro.jpg',
  'Repollo':            '/assets/productos/verduras/repollo.jpg',
  'Lechuga':            '/assets/productos/verduras/lechuga.webp',
  'Trucha arcoíris':    '/assets/productos/carnes/trucha.webp',
  'Leche fresca':       '/assets/productos/lacteos/leche.jpg',
  'Cuajada caucana':    '/assets/productos/lacteos/cuajada.jpg',
};

async function seedProductosImagenes() {
  try {
    await sequelize.sync({ force: false });

    let actualizados = 0;
    let noEncontrados = [];

    for (const [nombre, imagen_url] of Object.entries(IMAGENES)) {
      const [filas] = await Producto.update(
        { imagen_url },
        { where: { nombre } }
      );
      if (filas > 0) {
        actualizados++;
        console.log(`  ✅ ${nombre} → ${imagen_url}`);
      } else {
        noEncontrados.push(nombre);
      }
    }

    console.log(`\n✅ ${actualizados} productos actualizados con imagen`);
    if (noEncontrados.length) {
      console.log(`⚠️  No encontrados en BD: ${noEncontrados.join(', ')}`);
    }
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

if (require.main === module) {
  seedProductosImagenes().then(() => process.exit(0));
}

module.exports = { seedProductosImagenes };
