const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AlertaClimatica = sequelize.define('AlertaClimatica', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  municipio: { type: DataTypes.STRING, allowNull: false },
  tipo_alerta: {
    type: DataTypes.ENUM('lluvia_fuerte', 'granizo', 'helada', 'sequia', 'viento', 'inundacion'),
    allowNull: false,
  },
  nivel: { type: DataTypes.ENUM('amarillo', 'naranja', 'rojo'), defaultValue: 'amarillo' },
  descripcion: { type: DataTypes.TEXT },
  fecha_inicio: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  fecha_fin_estimada: { type: DataTypes.DATE },
  activa: { type: DataTypes.BOOLEAN, defaultValue: true },
  fuente: { type: DataTypes.STRING, defaultValue: 'manual_admin' },
  ofertas_afectadas: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'AlertasClimaticas' });

module.exports = AlertaClimatica;
