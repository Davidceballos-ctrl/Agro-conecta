const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Transaccion = sequelize.define('Transaccion', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  oferta_id: { type: DataTypes.UUID, allowNull: false },
  comprador_id: { type: DataTypes.UUID, allowNull: false },
  productor_id: { type: DataTypes.UUID, allowNull: false },
  gestor_id: { type: DataTypes.UUID },
  cantidad_comprada: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  precio_acordado: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  precio_total: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
  costo_logistica: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0 },
  modalidad_entrega: {
    type: DataTypes.ENUM('gestor_certificado', 'recoge_comprador', 'plaza_mercado'),
    defaultValue: 'plaza_mercado',
  },
  estado: {
    type: DataTypes.ENUM('pendiente', 'confirmada', 'en_transito', 'entregada', 'cancelada'),
    defaultValue: 'pendiente',
  },
  fecha_entrega_acordada: { type: DataTypes.DATE },
  fecha_entrega_real: { type: DataTypes.DATE },
  notas: { type: DataTypes.TEXT },
  calificado_por_comprador: { type: DataTypes.BOOLEAN, defaultValue: false },
  calificado_por_productor: { type: DataTypes.BOOLEAN, defaultValue: false },
  fecha_transaccion: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
});

module.exports = Transaccion;
