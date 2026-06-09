const sequelize = require('../config/database');
const Usuario = require('./Usuario');
const Producto = require('./Producto');
const Oferta = require('./Oferta');
const Transaccion = require('./Transaccion');
const GestorLogistica = require('./GestorLogistica');
const AlertaClimatica = require('./AlertaClimatica');
const Calificacion = require('./Calificacion');

// Relaciones Oferta
Oferta.belongsTo(Usuario, { as: 'productor', foreignKey: 'productor_id' });
Oferta.belongsTo(Producto, { as: 'producto', foreignKey: 'producto_id' });
Usuario.hasMany(Oferta, { as: 'ofertas', foreignKey: 'productor_id' });
Producto.hasMany(Oferta, { as: 'ofertas', foreignKey: 'producto_id' });

// Relaciones Transaccion
Transaccion.belongsTo(Oferta, { as: 'oferta', foreignKey: 'oferta_id' });
Transaccion.belongsTo(Usuario, { as: 'comprador', foreignKey: 'comprador_id' });
Transaccion.belongsTo(Usuario, { as: 'productor', foreignKey: 'productor_id' });
Transaccion.belongsTo(GestorLogistica, { as: 'gestor', foreignKey: 'gestor_id' });
Oferta.hasMany(Transaccion, { as: 'transacciones', foreignKey: 'oferta_id' });

// Relaciones Gestor
GestorLogistica.belongsTo(Usuario, { as: 'usuario', foreignKey: 'usuario_id' });
Usuario.hasOne(GestorLogistica, { as: 'perfil_gestor', foreignKey: 'usuario_id' });

// Relaciones Calificacion
Calificacion.belongsTo(Transaccion, { as: 'transaccion', foreignKey: 'transaccion_id' });
Calificacion.belongsTo(Usuario, { as: 'calificador', foreignKey: 'calificador_id' });
Calificacion.belongsTo(Usuario, { as: 'calificado', foreignKey: 'calificado_id' });

module.exports = { sequelize, Usuario, Producto, Oferta, Transaccion, GestorLogistica, AlertaClimatica, Calificacion };
