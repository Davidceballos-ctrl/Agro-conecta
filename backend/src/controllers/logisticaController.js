const { GestorLogistica, Usuario, Transaccion } = require('../models');
const { calcularTarifa, DISTANCIAS_CAUCA } = require('../services/logisticaService');

const listarGestores = async (req, res) => {
  try {
    const { municipio_origen, municipio_destino } = req.query;
    const where = { certificado: true, disponible: true };
    const gestores = await GestorLogistica.findAll({
      where,
      include: [{ model: Usuario, as: 'usuario', attributes: ['nombre', 'apellido', 'telefono', 'foto_perfil'] }],
      order: [['reputacion', 'DESC']],
    });
    // Filtrar por cobertura si se especifica municipio
    const filtrados = municipio_origen
      ? gestores.filter(g => {
          const cob = g.municipios_cobertura || [];
          return cob.includes(municipio_origen) || cob.includes(municipio_destino) || cob.length === 0;
        })
      : gestores;
    res.json(filtrados);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const obtenerGestor = async (req, res) => {
  try {
    const gestor = await GestorLogistica.findByPk(req.params.id, {
      include: [{ model: Usuario, as: 'usuario', attributes: ['nombre', 'apellido', 'telefono', 'foto_perfil', 'municipio'] }],
    });
    if (!gestor) return res.status(404).json({ error: 'Gestor no encontrado' });
    res.json(gestor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const calcularTarifaEndpoint = async (req, res) => {
  try {
    const { gestor_id, origen, destino, peso_kg } = req.query;
    if (!gestor_id || !origen || !destino || !peso_kg) {
      return res.status(400).json({ error: 'Se requieren: gestor_id, origen, destino, peso_kg' });
    }
    const gestor = await GestorLogistica.findByPk(gestor_id);
    if (!gestor) return res.status(404).json({ error: 'Gestor no encontrado' });
    const resultado = calcularTarifa(gestor, origen, destino, parseFloat(peso_kg));
    res.json(resultado);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const misEntregas = async (req, res) => {
  try {
    const gestor = await GestorLogistica.findOne({ where: { usuario_id: req.usuario.id } });
    if (!gestor) return res.status(404).json({ error: 'Perfil de gestor no encontrado' });
    const transacciones = await Transaccion.findAll({
      where: { gestor_id: gestor.id },
      include: [
        { model: require('../models').Oferta, as: 'oferta', include: [{ model: require('../models').Producto, as: 'producto', attributes: ['nombre', 'emoji'] }] },
        { model: Usuario, as: 'comprador', attributes: ['nombre', 'apellido', 'telefono', 'municipio'] },
        { model: Usuario, as: 'productor', attributes: ['nombre', 'apellido', 'telefono', 'municipio'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json(transacciones);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const aceptarEntrega = async (req, res) => {
  try {
    const t = await Transaccion.findByPk(req.params.id);
    if (!t) return res.status(404).json({ error: 'Transacción no encontrada' });
    await t.update({ estado: 'en_transito' });
    res.json(t);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const marcarEntregado = async (req, res) => {
  try {
    const t = await Transaccion.findByPk(req.params.id);
    if (!t) return res.status(404).json({ error: 'Transacción no encontrada' });
    await t.update({ estado: 'entregada', fecha_entrega_real: new Date() });
    res.json(t);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const certificarGestor = async (req, res) => {
  try {
    const gestor = await GestorLogistica.findByPk(req.params.id);
    if (!gestor) return res.status(404).json({ error: 'Gestor no encontrado' });
    await gestor.update({ certificado: true });
    res.json({ mensaje: 'Gestor certificado exitosamente', gestor });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const registrarGestor = async (req, res) => {
  try {
    const existe = await GestorLogistica.findOne({ where: { usuario_id: req.usuario.id } });
    if (existe) return res.status(400).json({ error: 'Ya tienes un perfil de gestor registrado' });
    const gestor = await GestorLogistica.create({
      ...req.body,
      usuario_id: req.usuario.id,
      nombre_completo: `${req.usuario.nombre} ${req.usuario.apellido}`,
      telefono: req.usuario.telefono,
    });
    res.status(201).json(gestor);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const listarTodosGestores = async (req, res) => {
  try {
    const gestores = await GestorLogistica.findAll({
      include: [{ model: Usuario, as: 'usuario', attributes: ['nombre', 'apellido', 'email', 'telefono', 'municipio'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json(gestores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { listarGestores, obtenerGestor, calcularTarifaEndpoint, misEntregas, aceptarEntrega, marcarEntregado, certificarGestor, registrarGestor, listarTodosGestores };
