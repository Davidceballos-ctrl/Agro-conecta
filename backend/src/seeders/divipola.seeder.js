/**
 * Seeder DIVIPOLA — Municipios oficiales del Cauca (DANE)
 * API: https://www.datos.gov.co/resource/gdxc-w37w.json?departamento=CAUCA&$limit=50
 *
 * Ejecutar: node src/seeders/divipola.seeder.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const axios = require('axios');
const { sequelize } = require('../models');
const { DataTypes } = require('sequelize');

// Definir modelo Municipio inline (o importar si existe)
const Municipio = sequelize.define('Municipio', {
  codigo_dane: { type: DataTypes.STRING, unique: true },
  nombre: { type: DataTypes.STRING, allowNull: false },
  departamento: { type: DataTypes.STRING, defaultValue: 'CAUCA' },
  latitud: DataTypes.FLOAT,
  longitud: DataTypes.FLOAT,
}, { tableName: 'Municipios', timestamps: true });

// Fallback: lista estática por si la API falla
const MUNICIPIOS_FALLBACK = [
  { codigo_dane: '19001', nombre: 'Popayán', latitud: 2.4421, longitud: -76.6147 },
  { codigo_dane: '19212', nombre: 'El Tambo', latitud: 2.3000, longitud: -76.5000 },
  { codigo_dane: '19418', nombre: 'La Sierra', latitud: 1.8333, longitud: -76.8333 },
  { codigo_dane: '19438', nombre: 'Silvia', latitud: 2.2778, longitud: -76.4500 },
  { codigo_dane: '19532', nombre: 'Piendamó', latitud: 2.6667, longitud: -76.5167 },
  { codigo_dane: '19548', nombre: 'Puerto Tejada', latitud: 3.2317, longitud: -76.4175 },
  { codigo_dane: '19573', nombre: 'Rosas', latitud: 2.2500, longitud: -76.7167 },
  { codigo_dane: '19609', nombre: 'Santander de Quilichao', latitud: 3.0074, longitud: -76.4828 },
  { codigo_dane: '19622', nombre: 'Silvia', latitud: 2.6100, longitud: -76.3800 },
  { codigo_dane: '19698', nombre: 'Totoró', latitud: 2.5333, longitud: -76.4333 },
  { codigo_dane: '19100', nombre: 'Almaguer', latitud: 1.9167, longitud: -76.8667 },
  { codigo_dane: '19110', nombre: 'Argelia', latitud: 1.9667, longitud: -77.1333 },
  { codigo_dane: '19130', nombre: 'Balboa', latitud: 2.0167, longitud: -77.2167 },
  { codigo_dane: '19137', nombre: 'Bolívar', latitud: 2.0000, longitud: -76.9833 },
  { codigo_dane: '19142', nombre: 'Buenos Aires', latitud: 3.0167, longitud: -76.6167 },
  { codigo_dane: '19155', nombre: 'Cajibío', latitud: 2.4167, longitud: -76.5667 },
  { codigo_dane: '19256', nombre: 'Florencia', latitud: 2.1167, longitud: -77.1167 },
  { codigo_dane: '19318', nombre: 'Inzá', latitud: 2.5500, longitud: -75.9667 },
  { codigo_dame: '19364', nombre: 'La Vega', latitud: 1.9833, longitud: -76.7833 },
  { codigo_dane: '19392', nombre: 'López de Micay', latitud: 2.9167, longitud: -77.2333 },
  { codigo_dane: '19455', nombre: 'Mercaderes', latitud: 1.8000, longitud: -77.1833 },
  { codigo_dane: '19473', nombre: 'Miranda', latitud: 3.2500, longitud: -76.2333 },
  { codigo_dane: '19513', nombre: 'Morales', latitud: 2.7500, longitud: -76.6333 },
  { codigo_dane: '19517', nombre: 'Padilla', latitud: 3.1667, longitud: -76.3333 },
  { codigo_dane: '19318', nombre: 'Páez', latitud: 2.0833, longitud: -76.1667 },
  { codigo_dane: '19743', nombre: 'Suárez', latitud: 3.0667, longitud: -76.6500 },
  { codigo_dane: '19760', nombre: 'Sucre', latitud: 2.0333, longitud: -77.0500 },
  { codigo_dane: '19807', nombre: 'Timba', latitud: 3.0000, longitud: -76.6833 },
  { codigo_dane: '19809', nombre: 'Timbío', latitud: 2.3500, longitud: -76.6833 },
  { codigo_dane: '19821', nombre: 'Toribío', latitud: 2.9833, longitud: -76.1833 },
  { codigo_dane: '19824', nombre: 'Totoró', latitud: 2.5333, longitud: -76.4333 },
  { codigo_dane: '19845', nombre: 'Villa Rica', latitud: 3.1833, longitud: -76.4333 },
];

async function seedMunicipios() {
  try {
    await sequelize.sync({ force: false });
    await Municipio.sync({ force: false });

    let municipios = [];

    // Intentar API DIVIPOLA
    try {
      console.log('📡 Consultando API DIVIPOLA...');
      const { data } = await axios.get(
        'https://www.datos.gov.co/resource/gdxc-w37w.json?departamento=CAUCA&$limit=50',
        { timeout: 10000 }
      );
      municipios = data.map(row => ({
        codigo_dane: row.codigo_municipio || row.codigo,
        nombre: row.nombre_municipio || row.municipio || row.nombre,
        departamento: 'CAUCA',
        latitud: parseFloat(row.latitud) || null,
        longitud: parseFloat(row.longitud) || null,
      })).filter(m => m.nombre);
      console.log(`✅ ${municipios.length} municipios obtenidos de DIVIPOLA`);
    } catch (err) {
      console.warn('⚠️  API DIVIPOLA no disponible, usando lista estática');
      municipios = MUNICIPIOS_FALLBACK.map(m => ({ ...m, departamento: 'CAUCA' }));
    }

    // Insertar sin duplicados
    let insertados = 0;
    for (const m of municipios) {
      const [, created] = await Municipio.findOrCreate({
        where: { nombre: m.nombre },
        defaults: m,
      });
      if (created) insertados++;
    }

    console.log(`\n✅ ${insertados} municipios nuevos insertados`);
    console.log(`📋 Total en BD: ${await Municipio.count()}`);
  } catch (err) {
    console.error('❌ Error en seeder DIVIPOLA:', err.message);
  }
}

// Si se ejecuta directamente
if (require.main === module) {
  seedMunicipios().then(() => process.exit(0));
}

module.exports = { seedMunicipios };
