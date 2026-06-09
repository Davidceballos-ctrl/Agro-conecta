const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');
const { jwtSecret, jwtRefreshSecret, jwtExpiresIn, jwtRefreshExpiresIn } = require('../config/auth');

const generarTokens = (usuario) => {
  const payload = { id: usuario.id, rol: usuario.rol, email: usuario.email };
  const accessToken = jwt.sign(payload, jwtSecret, { expiresIn: jwtExpiresIn });
  const refreshToken = jwt.sign(payload, jwtRefreshSecret, { expiresIn: jwtRefreshExpiresIn });
  return { accessToken, refreshToken };
};

const registro = async (req, res) => {
  try {
    const { nombre, apellido, email, password, telefono, rol, municipio, vereda } = req.body;
    const existe = await Usuario.findOne({ where: { email } });
    if (existe) return res.status(400).json({ error: 'Ya existe una cuenta con ese correo electrónico' });
    const usuario = await Usuario.create({ nombre, apellido, email, password, telefono, rol: rol || 'comprador', municipio, vereda });
    const { accessToken, refreshToken } = generarTokens(usuario);
    res.status(201).json({ usuario, accessToken, refreshToken });
  } catch (err) {
    res.status(500).json({ error: 'Error al crear la cuenta: ' + err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ where: { email } });
    if (!usuario || !usuario.activo) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    const valido = await usuario.verificarPassword(password);
    if (!valido) return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    const { accessToken, refreshToken } = generarTokens(usuario);
    res.json({ usuario, accessToken, refreshToken });
  } catch (err) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
};

const refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ error: 'Refresh token requerido' });
    const decoded = jwt.verify(refreshToken, jwtRefreshSecret);
    const usuario = await Usuario.findByPk(decoded.id);
    if (!usuario || !usuario.activo) return res.status(401).json({ error: 'Usuario inválido' });
    const tokens = generarTokens(usuario);
    res.json(tokens);
  } catch {
    res.status(401).json({ error: 'Refresh token inválido o expirado' });
  }
};

const logout = (req, res) => res.json({ mensaje: 'Sesión cerrada correctamente' });

const perfil = (req, res) => res.json(req.usuario);

module.exports = { registro, login, refresh, logout, perfil };
