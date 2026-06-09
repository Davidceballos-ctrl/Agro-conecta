const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

const Usuario = sequelize.define('Usuario', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  nombre: { type: DataTypes.STRING, allowNull: false },
  apellido: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  password: { type: DataTypes.STRING, allowNull: false },
  telefono: { type: DataTypes.STRING },
  whatsapp: { type: DataTypes.STRING },
  rol: { type: DataTypes.ENUM('productor', 'comprador', 'gestor', 'admin'), defaultValue: 'comprador' },
  municipio: { type: DataTypes.STRING },
  vereda: { type: DataTypes.STRING },
  nivel_digital: { type: DataTypes.ENUM('avanzado', 'basico', 'sin_smartphone'), defaultValue: 'basico' },
  tipo_documento: { type: DataTypes.STRING },
  numero_documento: { type: DataTypes.STRING },
  foto_perfil: { type: DataTypes.STRING },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true },
  reputacion_promedio: { type: DataTypes.DECIMAL(3, 2), defaultValue: 5.0 },
  total_calificaciones: { type: DataTypes.INTEGER, defaultValue: 0 },
  fecha_registro: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  hooks: {
    beforeCreate: async (u) => { if (u.password) u.password = await bcrypt.hash(u.password, 12); },
    beforeUpdate: async (u) => { if (u.changed('password')) u.password = await bcrypt.hash(u.password, 12); },
  },
});

Usuario.prototype.verificarPassword = async function (password) {
  return bcrypt.compare(password, this.password);
};
Usuario.prototype.toJSON = function () {
  const v = { ...this.get() };
  delete v.password;
  return v;
};

module.exports = Usuario;
