const { Transaccion, Oferta, Usuario, Producto } = require('../models');

const include = [
  { model: Oferta, as: 'oferta', include: [{ model: Producto, as: 'producto', attributes: ['nombre', 'unidad_medida', 'emoji'] }] },
  { model: Usuario, as: 'comprador', attributes: ['id', 'nombre', 'apellido', 'telefono', 'municipio'] },
  { model: Usuario, as: 'productor', attributes: ['id', 'nombre', 'apellido', 'telefono', 'municipio'] },
];

const listarTodas = async (req, res) => {
  try {
    const transacciones = await Transaccion.findAll({ include, order: [['createdAt', 'DESC']] });
    res.json(transacciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const misPedidos = async (req, res) => {
  try {
    const transacciones = await Transaccion.findAll({
      where: { comprador_id: req.usuario.id },
      include,
      order: [['createdAt', 'DESC']],
    });
    res.json(transacciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const misVentas = async (req, res) => {
  try {
    const transacciones = await Transaccion.findAll({
      where: { productor_id: req.usuario.id },
      include,
      order: [['createdAt', 'DESC']],
    });
    res.json(transacciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const crear = async (req, res) => {
  try {
    const { oferta_id, cantidad_comprada, precio_acordado, notas } = req.body;
    const oferta = await Oferta.findByPk(oferta_id);
    if (!oferta || oferta.estado !== 'activa') {
      return res.status(400).json({ error: 'Oferta no disponible' });
    }
    const precio_total = parseFloat(cantidad_comprada) * parseFloat(precio_acordado);
    const transaccion = await Transaccion.create({
      oferta_id,
      comprador_id: req.usuario.id,
      productor_id: oferta.productor_id,
      cantidad_comprada,
      precio_acordado,
      precio_total,
      notas,
    });
    const completa = await Transaccion.findByPk(transaccion.id, { include });
    res.status(201).json(completa);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const cambiarEstado = async (req, res) => {
  try {
    const transaccion = await Transaccion.findByPk(req.params.id);
    if (!transaccion) return res.status(404).json({ error: 'Transacción no encontrada' });
    await transaccion.update({ estado: req.body.estado });
    res.json(transaccion);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { listarTodas, misPedidos, misVentas, crear, cambiarEstado };
