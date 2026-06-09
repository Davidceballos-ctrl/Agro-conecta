const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Calificacion = sequelize.define('Calificacion', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  transaccion_id: { type: DataTypes.UUID, allowNull: false },
  calificador_id: { type: DataTypes.UUID, allowNull: false },
  calificado_id: { type: DataTypes.UUID, allowNull: false },
  tipo: {
    type: DataTypes.ENUM('comprador_a_productor', 'productor_a_comprador', 'comprador_a_gestor'),
    allowNull: false,
  },
  puntaje: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
  comentario: { type: DataTypes.TEXT },
  aspectos: { type: DataTypes.JSON, defaultValue: {} },
}, { tableName: 'Calificaciones' });

module.exports = Calificacion;
