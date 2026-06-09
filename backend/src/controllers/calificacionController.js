const { Calificacion, Transaccion, Usuario } = require('../models');
const { Op } = require('sequelize');

const crear = async (req, res) => {
  try {
    const { transaccion_id, calificado_id, tipo, puntaje, comentario, aspectos } = req.body;
    if (!transaccion_id || !calificado_id || !tipo || !puntaje) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }
    const transaccion = await Transaccion.findByPk(transaccion_id);
    if (!transaccion) return res.status(404).json({ error: 'Transacción no encontrada' });
    if (transaccion.estado !== 'entregada') {
      return res.status(400).json({ error: 'Solo se puede calificar transacciones entregadas' });
    }

    const calificacion = await Calificacion.create({
      transaccion_id, calificador_id: req.usuario.id, calificado_id, tipo, puntaje, comentario, aspectos: aspectos || {},
    });

    // Marcar calificado en la transacción
    if (req.usuario.id === transaccion.comprador_id) {
      await transaccion.update({ calificado_por_comprador: true });
    } else if (req.usuario.id === transaccion.productor_id) {
      await transaccion.update({ calificado_por_productor: true });
    }

    // Recalcular reputación del calificado
    const todasCal = await Calificacion.findAll({ where: { calificado_id }, order: [['createdAt', 'DESC']], limit: 20 });
    const puntajes = todasCal.map((c, i) => ({ p: c.puntaje, peso: todasCal.length - i }));
    const sumaPesos = puntajes.reduce((s, x) => s + x.peso, 0);
    const promedio = puntajes.reduce((s, x) => s + x.p * x.peso, 0) / sumaPesos;
    await Usuario.update(
      { reputacion_promedio: Math.round(promedio * 10) / 10, total_calificaciones: todasCal.length },
      { where: { id: calificado_id } }
    );

    res.status(201).json(calificacion);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const porUsuario = async (req, res) => {
  try {
    const calificaciones = await Calificacion.findAll({
      where: { calificado_id: req.params.id },
      include: [{ model: Usuario, as: 'calificador', attributes: ['nombre', 'apellido', 'rol'] }],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    res.json(calificaciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/** Resumen público de reputación de un productor (sin auth) */
const resumenProductor = async (req, res) => {
  try {
    const { id } = req.params;
    const calificaciones = await Calificacion.findAll({
      where: { calificado_id: id },
      include: [{ model: Usuario, as: 'calificador', attributes: ['nombre', 'rol'] }],
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    const usuario = await require('../models').Usuario.findByPk(id, {
      attributes: ['reputacion_promedio', 'total_calificaciones', 'nombre', 'apellido', 'telefono', 'email', 'municipio'],
    });
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });

    // Calcular promedio por aspecto
    const aspectos = { calidad: [], puntualidad: [], cantidad_exacta: [] };
    for (const c of calificaciones) {
      if (c.aspectos) {
        for (const key of Object.keys(aspectos)) {
          if (c.aspectos[key] != null) aspectos[key].push(c.aspectos[key]);
        }
      }
    }
    const promedioAspectos = {};
    for (const [k, vals] of Object.entries(aspectos)) {
      promedioAspectos[k] = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null;
    }

    res.json({
      reputacion_promedio: usuario.reputacion_promedio,
      total_calificaciones: usuario.total_calificaciones,
      contacto: {
        nombre: `${usuario.nombre} ${usuario.apellido}`,
        telefono: usuario.telefono,
        email: usuario.email,
        municipio: usuario.municipio,
      },
      aspectos: promedioAspectos,
      calificaciones: calificaciones.slice(0, 5).map(c => ({
        puntaje: c.puntaje,
        comentario: c.comentario,
        calificador: c.calificador?.nombre,
        fecha: c.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { crear, porUsuario, resumenProductor };
