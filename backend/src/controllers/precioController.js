const { calcularPrecioSugerido } = require('../services/precioService');
const { Transaccion, Oferta, Producto } = require('../models');
const { Op } = require('sequelize');

const sugerido = async (req, res) => {
  try {
    const resultado = await calcularPrecioSugerido(req.params.producto_id, req.query.municipio);
    res.json(resultado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const tendencias = async (req, res) => {
  try {
    const productos = await Producto.findAll({ where: { activo: true } });
    const resultados = await Promise.all(
      productos.map(async (p) => {
        const datos = await calcularPrecioSugerido(p.id);
        return { producto: { id: p.id, nombre: p.nombre, categoria: p.categoria, emoji: p.emoji }, ...datos };
      })
    );
    res.json(resultados.filter(r => r.precio_sugerido > 0));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const historico = async (req, res) => {
  try {
    const hace12semanas = new Date();
    hace12semanas.setDate(hace12semanas.getDate() - 84);
    const transacciones = await Transaccion.findAll({
      where: { fecha_transaccion: { [Op.gte]: hace12semanas }, estado: 'entregada' },
      include: [{ model: Oferta, as: 'oferta', where: { producto_id: req.params.producto_id }, required: true }],
      order: [['fecha_transaccion', 'ASC']],
    });
    const historial = transacciones.map(t => ({
      fecha: t.fecha_transaccion,
      precio: parseFloat(t.precio_acordado),
    }));
    res.json(historial);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { sugerido, tendencias, historico };
