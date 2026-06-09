const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Producto = sequelize.define('Producto', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  nombre: { type: DataTypes.STRING, allowNull: false },
  categoria: {
    type: DataTypes.ENUM('tuberculos', 'granos', 'frutas', 'verduras', 'hortalizas', 'lacteos', 'carnes', 'otros'),
    allowNull: false,
  },
  unidad_medida: { type: DataTypes.STRING, defaultValue: 'kg' },
  descripcion: { type: DataTypes.TEXT },
  imagen_url: { type: DataTypes.STRING },
  emoji: { type: DataTypes.STRING, defaultValue: '🌱' },
  sensible_clima: { type: DataTypes.BOOLEAN, defaultValue: false },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'Productos_Cauca' });

module.exports = Producto;
