const { AlertaClimatica, Oferta, Producto } = require('../models');
const { Op } = require('sequelize');

const listarAlertas = async (req, res) => {
  try {
    const { municipio } = req.query;
    const where = {};
    if (municipio) where.municipio = municipio;
    const alertas = await AlertaClimatica.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(alertas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const alertasActivas = async (req, res) => {
  try {
    const { municipio } = req.query;
    const where = { activa: true };
    if (municipio) where.municipio = municipio;
    const alertas = await AlertaClimatica.findAll({ where, order: [['nivel', 'DESC']] });
    res.json(alertas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const crearAlerta = async (req, res) => {
  try {
    const { municipio, tipo_alerta, nivel, descripcion, fecha_fin_estimada } = req.body;
    if (!municipio || !tipo_alerta) {
      return res.status(400).json({ error: 'Se requieren municipio y tipo_alerta' });
    }
    const alerta = await AlertaClimatica.create({ municipio, tipo_alerta, nivel, descripcion, fecha_fin_estimada, fuente: 'manual_admin', activa: true });

    // Marcar ofertas afectadas en ese municipio
    const ofertasAfectadas = await Oferta.findAll({
      where: { municipio_origen: municipio, estado: 'activa' },
      include: [{ model: Producto, as: 'producto', where: { sensible_clima: true }, required: false }],
    });

    let afectadas = 0;
    for (const o of ofertasAfectadas) {
      if (o.producto?.sensible_clima) {
        const nuevoEstado = nivel === 'rojo' ? 'pausada_clima' : 'activa';
        await o.update({ afectada_por_clima: true, estado: nuevoEstado });
        afectadas++;
      }
    }
    await alerta.update({ ofertas_afectadas: afectadas });
    res.status(201).json({ alerta, ofertas_afectadas: afectadas });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const desactivarAlerta = async (req, res) => {
  try {
    const alerta = await AlertaClimatica.findByPk(req.params.id);
    if (!alerta) return res.status(404).json({ error: 'Alerta no encontrada' });
    await alerta.update({ activa: false });
    // Reactivar ofertas que estaban pausadas por esta alerta en ese municipio
    await Oferta.update(
      { afectada_por_clima: false, estado: 'activa' },
      { where: { municipio_origen: alerta.municipio, estado: 'pausada_clima' } }
    );
    res.json({ mensaje: 'Alerta desactivada y ofertas reactivadas', alerta });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { listarAlertas, alertasActivas, crearAlerta, desactivarAlerta };
