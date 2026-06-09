const { Usuario } = require('../models');
const { Op } = require('sequelize');

const listar = async (req, res) => {
  try {
    const { rol, municipio, activo, page = 1, limit = 20 } = req.query;
    const where = {};
    if (rol) where.rol = rol;
    if (municipio) where.municipio = { [Op.like]: `%${municipio}%` };
    if (activo !== undefined) where.activo = activo === 'true';
    const offset = (page - 1) * limit;
    const { count, rows } = await Usuario.findAndCountAll({ where, limit: parseInt(limit), offset: parseInt(offset), order: [['createdAt', 'DESC']] });
    res.json({ total: count, pagina: parseInt(page), usuarios: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const obtener = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const actualizar = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (req.usuario.rol !== 'admin' && req.usuario.id !== req.params.id) {
      return res.status(403).json({ error: 'Sin permiso' });
    }
    const { nombre, apellido, telefono, municipio, vereda, tipo_documento, numero_documento } = req.body;
    await usuario.update({ nombre, apellido, telefono, municipio, vereda, tipo_documento, numero_documento });
    res.json(usuario);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const eliminar = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    await usuario.destroy();
    res.json({ mensaje: 'Usuario eliminado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const activar = async (req, res) => {
  try {
    const usuario = await Usuario.findByPk(req.params.id);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    await usuario.update({ activo: !usuario.activo });
    res.json({ activo: usuario.activo, mensaje: usuario.activo ? 'Usuario activado' : 'Usuario desactivado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { listar, obtener, actualizar, eliminar, activar };
