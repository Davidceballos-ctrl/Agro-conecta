const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const GestorLogistica = sequelize.define('GestorLogistica', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  usuario_id: { type: DataTypes.UUID, allowNull: false },
  nombre_completo: { type: DataTypes.STRING },
  telefono: { type: DataTypes.STRING },
  municipios_cobertura: { type: DataTypes.JSON, defaultValue: [] },
  tiene_vehiculo: { type: DataTypes.BOOLEAN, defaultValue: true },
  tipo_vehiculo: { type: DataTypes.ENUM('moto', 'camioneta', 'camion', 'bicicleta'), defaultValue: 'moto' },
  capacidad_kg: { type: DataTypes.DECIMAL(10, 2), defaultValue: 100 },
  tarifa_base_km: { type: DataTypes.DECIMAL(10, 2), defaultValue: 300 },
  tarifa_por_kg: { type: DataTypes.DECIMAL(10, 2), defaultValue: 15 },
  disponible: { type: DataTypes.BOOLEAN, defaultValue: true },
  reputacion: { type: DataTypes.DECIMAL(3, 2), defaultValue: 5.0 },
  total_calificaciones: { type: DataTypes.INTEGER, defaultValue: 0 },
  certificado: { type: DataTypes.BOOLEAN, defaultValue: false },
  foto_vehiculo: { type: DataTypes.STRING },
}, { tableName: 'GestoresLogistica' });

module.exports = GestorLogistica;
