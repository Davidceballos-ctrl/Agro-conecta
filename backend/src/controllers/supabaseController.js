/**
 * supabaseController.js
 * Gestiona la configuración y sincronización con Supabase.
 * Las credenciales se guardan en /data/supabase-config.json (servidor local).
 * La sincronización usa la API REST de Supabase directamente (axios).
 */

const path = require('path');
const fs   = require('fs');
const axios = require('axios');
const { Usuario, Producto, Oferta, Transaccion } = require('../models');

// ── Ruta del archivo de configuración ────────────────────────────────────────
const CONFIG_PATH = path.join(__dirname, '../../data/supabase-config.json');

function leerConfig() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) return { url: '', key: '', activo: false };
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return { url: '', key: '', activo: false };
  }
}

function guardarConfig(data) {
  const dir = path.dirname(CONFIG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ── GET /admin/supabase/config ────────────────────────────────────────────────
const getConfig = (req, res) => {
  const cfg = leerConfig();
  // Enmascarar la key: sólo mostrar los primeros 12 caracteres
  const keyMasked = cfg.key
    ? cfg.key.slice(0, 12) + '••••••••••••••••••••••••'
    : '';
  res.json({ url: cfg.url || '', keyMasked, activo: cfg.activo || false, tieneKey: !!cfg.key });
};

// ── POST /admin/supabase/config ───────────────────────────────────────────────
const saveConfig = (req, res) => {
  const { url, key } = req.body;
  if (!url) return res.status(400).json({ error: 'La URL del proyecto es requerida.' });
  if (!url.startsWith('https://')) return res.status(400).json({ error: 'La URL debe comenzar con https://' });

  const actual = leerConfig();

  // Si el frontend envía '__keep__' o vacío, conservar la key ya guardada
  let keyFinal = key && key !== '__keep__' ? key.trim() : actual.key;
  if (!keyFinal) return res.status(400).json({ error: 'La API Key es requerida.' });

  guardarConfig({ url: url.trim(), key: keyFinal, activo: true, updatedAt: new Date().toISOString() });
  res.json({ ok: true, mensaje: 'Configuración de Supabase guardada correctamente.' });
};

// ── POST /admin/supabase/test ─────────────────────────────────────────────────
const testConexion = async (req, res) => {
  const cfg = leerConfig();
  if (!cfg.url || !cfg.key) return res.status(400).json({ error: 'No hay configuración guardada. Guarda la URL y API key primero.' });
  try {
    // Intentar listar tablas con la API REST de Supabase
    const r = await axios.get(`${cfg.url}/rest/v1/`, {
      headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
      timeout: 8000,
    });
    res.json({ ok: true, mensaje: 'Conexión exitosa con Supabase.', status: r.status });
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.hint || e.message;
    res.status(400).json({ ok: false, error: `Error de conexión: ${msg}` });
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function getHeaders(cfg) {
  return {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates',
  };
}

async function upsertSupabase(cfg, tabla, registros) {
  if (!registros.length) return { insertados: 0, tabla };
  // Supabase upsert — POST con Prefer: resolution=merge-duplicates
  const r = await axios.post(
    `${cfg.url}/rest/v1/${tabla}`,
    registros,
    { headers: getHeaders(cfg), timeout: 30000 }
  );
  return { insertados: registros.length, tabla, status: r.status };
}

// ── POST /admin/supabase/sync/usuarios ────────────────────────────────────────
const sincronizarUsuarios = async (req, res) => {
  const cfg = leerConfig();
  if (!cfg.url || !cfg.key) return res.status(400).json({ error: 'Configura Supabase primero.' });

  try {
    const usuarios = await Usuario.findAll({
      attributes: ['id','nombre','apellido','email','rol','municipio','activo','reputacion_promedio','total_calificaciones','createdAt'],
      raw: true,
    });

    // Agrupar por rol para el log
    const porRol = usuarios.reduce((acc, u) => {
      acc[u.rol] = (acc[u.rol] || 0) + 1;
      return acc;
    }, {});

    const registros = usuarios.map(u => ({
      id: u.id,
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      rol: u.rol,
      municipio: u.municipio || null,
      activo: u.activo,
      reputacion_promedio: parseFloat(u.reputacion_promedio || 5),
      total_calificaciones: u.total_calificaciones || 0,
      created_at: u.createdAt,
    }));

    const resultado = await upsertSupabase(cfg, 'ac_usuarios', registros);
    res.json({
      ok: true,
      mensaje: `${registros.length} usuarios sincronizados con Supabase.`,
      desglose: porRol,
      ...resultado,
    });
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.hint || e.message;
    res.status(500).json({ error: `Error sincronizando usuarios: ${msg}` });
  }
};

// ── POST /admin/supabase/sync/productos ───────────────────────────────────────
const sincronizarProductos = async (req, res) => {
  const cfg = leerConfig();
  if (!cfg.url || !cfg.key) return res.status(400).json({ error: 'Configura Supabase primero.' });

  try {
    const productos = await Producto.findAll({ raw: true });
    const porCategoria = productos.reduce((acc, p) => {
      acc[p.categoria] = (acc[p.categoria] || 0) + 1;
      return acc;
    }, {});

    const registros = productos.map(p => ({
      id: p.id,
      nombre: p.nombre,
      categoria: p.categoria,
      unidad_medida: p.unidad_medida,
      emoji: p.emoji || null,
      descripcion: p.descripcion || null,
      activo: p.activo,
      sensible_clima: p.sensible_clima || false,
    }));

    const resultado = await upsertSupabase(cfg, 'ac_productos', registros);
    res.json({
      ok: true,
      mensaje: `${registros.length} productos sincronizados con Supabase.`,
      categorias: porCategoria,
      ...resultado,
    });
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.hint || e.message;
    res.status(500).json({ error: `Error sincronizando productos: ${msg}` });
  }
};

// ── POST /admin/supabase/sync/ofertas ─────────────────────────────────────────
const sincronizarOfertas = async (req, res) => {
  const cfg = leerConfig();
  if (!cfg.url || !cfg.key) return res.status(400).json({ error: 'Configura Supabase primero.' });

  try {
    const ofertas = await Oferta.findAll({
      attributes: ['id','productor_id','producto_id','precio_unitario','cantidad_disponible',
        'municipio_origen','estado','canal_publicacion','afectada_por_clima','vistas','createdAt'],
      raw: true,
    });

    const registros = ofertas.map(o => ({
      id: o.id,
      productor_id: o.productor_id,
      producto_id: o.producto_id,
      precio_unitario: parseFloat(o.precio_unitario || 0),
      cantidad_disponible: o.cantidad_disponible || 0,
      municipio_origen: o.municipio_origen || null,
      estado: o.estado,
      canal_publicacion: o.canal_publicacion || 'app',
      afectada_por_clima: o.afectada_por_clima || false,
      vistas: o.vistas || 0,
      created_at: o.createdAt,
    }));

    const resultado = await upsertSupabase(cfg, 'ac_ofertas', registros);
    res.json({
      ok: true,
      mensaje: `${registros.length} ofertas sincronizadas con Supabase.`,
      ...resultado,
    });
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.hint || e.message;
    res.status(500).json({ error: `Error sincronizando ofertas: ${msg}` });
  }
};

// ── POST /admin/supabase/sync/transacciones ───────────────────────────────────
const sincronizarTransacciones = async (req, res) => {
  const cfg = leerConfig();
  if (!cfg.url || !cfg.key) return res.status(400).json({ error: 'Configura Supabase primero.' });

  try {
    const trans = await Transaccion.findAll({
      attributes: ['id','oferta_id','comprador_id','productor_id','gestor_id',
        'cantidad_comprada','precio_acordado','precio_total','costo_logistica',
        'modalidad_entrega','estado','fecha_transaccion'],
      raw: true,
    });

    const registros = trans.map(t => ({
      id: t.id,
      oferta_id: t.oferta_id,
      comprador_id: t.comprador_id,
      productor_id: t.productor_id,
      gestor_id: t.gestor_id || null,
      cantidad_comprada: t.cantidad_comprada,
      precio_acordado: parseFloat(t.precio_acordado || 0),
      precio_total: parseFloat(t.precio_total || 0),
      costo_logistica: parseFloat(t.costo_logistica || 0),
      modalidad_entrega: t.modalidad_entrega || null,
      estado: t.estado,
      fecha_transaccion: t.fecha_transaccion,
    }));

    const resultado = await upsertSupabase(cfg, 'ac_transacciones', registros);
    res.json({
      ok: true,
      mensaje: `${registros.length} transacciones sincronizadas con Supabase.`,
      ...resultado,
    });
  } catch (e) {
    const msg = e.response?.data?.message || e.response?.data?.hint || e.message;
    res.status(500).json({ error: `Error sincronizando transacciones: ${msg}` });
  }
};

module.exports = {
  getConfig, saveConfig, testConexion,
  sincronizarUsuarios, sincronizarProductos, sincronizarOfertas, sincronizarTransacciones,
};
