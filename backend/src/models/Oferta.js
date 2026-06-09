const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Oferta = sequelize.define('Oferta', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  productor_id: { type: DataTypes.UUID, allowNull: false },
  producto_id: { type: DataTypes.UUID, allowNull: false },
  cantidad_minima: { type: DataTypes.DECIMAL(10, 2) },
  cantidad_maxima: { type: DataTypes.DECIMAL(10, 2) },
  cantidad_disponible: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  precio_unitario: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  precio_sugerido_ia: { type: DataTypes.DECIMAL(12, 2) },
  municipio_origen: { type: DataTypes.STRING },
  vereda_origen: { type: DataTypes.STRING },
  descripcion_adicional: { type: DataTypes.TEXT },
  fecha_disponible: { type: DataTypes.DATE },
  fecha_confirmacion: { type: DataTypes.DATE },
  fecha_vencimiento: { type: DataTypes.DATE },
  estado: {
    type: DataTypes.ENUM('activa', 'pausada', 'pausada_clima', 'confirmada', 'vendida', 'vencida', 'cancelada'),
    defaultValue: 'activa',
  },
  afectada_por_clima: { type: DataTypes.BOOLEAN, defaultValue: false },
  canal_publicacion: {
    type: DataTypes.ENUM('app', 'whatsapp', 'gestor', 'admin'),
    defaultValue: 'app',
  },
  punto_entrega: {
    type: DataTypes.ENUM('finca', 'plaza_mercado', 'domicilio'),
    defaultValue: 'plaza_mercado',
  },
  imagenes: { type: DataTypes.JSON, defaultValue: [] },
  vistas: { type: DataTypes.INTEGER, defaultValue: 0 },
});

module.exports = Oferta;
