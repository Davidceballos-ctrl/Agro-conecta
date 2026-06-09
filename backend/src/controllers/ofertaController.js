const { Oferta, Producto, Usuario } = require('../models');
const { Op } = require('sequelize');

const include = [
  { model: Usuario, as: 'productor', attributes: ['id', 'nombre', 'apellido', 'telefono', 'municipio', 'foto_perfil'] },
  { model: Producto, as: 'producto', attributes: ['id', 'nombre', 'categoria', 'unidad_medida', 'emoji', 'imagen_url'] },
];

const listar = async (req, res) => {
  try {
    const { categoria, municipio, precio_min, precio_max, buscar, page = 1, limit = 20 } = req.query;
    const where = { estado: 'activa' };
    if (municipio) where.municipio_origen = { [Op.like]: `%${municipio}%` };
    if (precio_min || precio_max) {
      where.precio_unitario = {};
      if (precio_min) where.precio_unitario[Op.gte] = precio_min;
      if (precio_max) where.precio_unitario[Op.lte] = precio_max;
    }
    const offset = (page - 1) * limit;
    const productoWhere = {};
    if (categoria) productoWhere.categoria = categoria;
    if (buscar) productoWhere.nombre = { [Op.like]: `%${buscar}%` };

    const { count, rows } = await Oferta.findAndCountAll({
      where,
      include: [
        { model: Usuario, as: 'productor', attributes: ['id', 'nombre', 'apellido', 'telefono', 'municipio', 'foto_perfil'] },
        { model: Producto, as: 'producto', where: Object.keys(productoWhere).length ? productoWhere : undefined, attributes: ['id', 'nombre', 'categoria', 'unidad_medida', 'emoji', 'imagen_url'] },
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    });
    res.json({ total: count, pagina: parseInt(page), ofertas: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const obtener = async (req, res) => {
  try {
    const oferta = await Oferta.findByPk(req.params.id, { include });
    if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada' });
    await oferta.increment('vistas');
    res.json(oferta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const misOfertas = async (req, res) => {
  try {
    const ofertas = await Oferta.findAll({
      where: { productor_id: req.usuario.id },
      include,
      order: [['createdAt', 'DESC']],
    });
    res.json(ofertas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const crear = async (req, res) => {
  try {
    const imagenes = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];
    const oferta = await Oferta.create({
      ...req.body,
      productor_id: req.usuario.id,
      municipio_origen: req.body.municipio_origen || req.usuario.municipio,
      imagenes,
    });
    const completa = await Oferta.findByPk(oferta.id, { include });
    res.status(201).json(completa);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const actualizar = async (req, res) => {
  try {
    const oferta = await Oferta.findByPk(req.params.id);
    if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada' });
    if (req.usuario.rol !== 'admin' && oferta.productor_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Sin permiso para editar esta oferta' });
    }
    await oferta.update(req.body);
    res.json(oferta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const cambiarEstado = async (req, res) => {
  try {
    const oferta = await Oferta.findByPk(req.params.id);
    if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada' });
    if (req.usuario.rol !== 'admin' && oferta.productor_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Sin permiso' });
    }
    await oferta.update({ estado: req.body.estado });
    res.json(oferta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const eliminar = async (req, res) => {
  try {
    const oferta = await Oferta.findByPk(req.params.id);
    if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada' });
    if (req.usuario.rol !== 'admin' && oferta.productor_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Sin permiso' });
    }
    await oferta.destroy();
    res.json({ mensaje: 'Oferta eliminada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { listar, obtener, misOfertas, crear, actualizar, cambiarEstado, eliminar };
