const { Usuario, Oferta, Transaccion, Producto, GestorLogistica } = require('../models');
const { Op, fn, col, literal } = require('sequelize');
const ExcelJS = require('exceljs');

// ── KPIs ─────────────────────────────────────────────────────────────────────
const kpis = async (req, res) => {
  try {
    const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0,0,0,0);
    const [totalUsuarios, productores, compradores, gestores, ofertasActivas, transaccionesMes, volumenMes] = await Promise.all([
      Usuario.count(),
      Usuario.count({ where: { rol: 'productor' } }),
      Usuario.count({ where: { rol: 'comprador' } }),
      Usuario.count({ where: { rol: 'gestor' } }),
      Oferta.count({ where: { estado: 'activa' } }),
      Transaccion.count({ where: { createdAt: { [Op.gte]: inicioMes } } }),
      Transaccion.sum('precio_total', { where: { createdAt: { [Op.gte]: inicioMes }, estado: { [Op.ne]: 'cancelada' } } }),
    ]);
    res.json({ totalUsuarios, productores, compradores, gestores, ofertasActivas, transaccionesMes, volumenMes: volumenMes || 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── Reporte de mercado ────────────────────────────────────────────────────────
const reporteMercado = async (req, res) => {
  try {
    const productos = await Producto.findAll({ where: { activo: true } });
    const reporte = await Promise.all(productos.map(async (p) => {
      const [ofertasCount, transacciones] = await Promise.all([
        Oferta.count({ where: { producto_id: p.id, estado: 'activa' } }),
        Transaccion.findAll({
          where: { estado: 'entregada' },
          include: [{ model: Oferta, as: 'oferta', where: { producto_id: p.id }, required: true }],
          attributes: ['precio_acordado'],
        }),
      ]);
      const precios = transacciones.map(t => parseFloat(t.precio_acordado));
      const promedio = precios.length ? precios.reduce((a, b) => a + b, 0) / precios.length : 0;
      return { producto: p.nombre, categoria: p.categoria, emoji: p.emoji, ofertasActivas: ofertasCount, precioPromedio: Math.round(promedio), transacciones: transacciones.length };
    }));
    res.json(reporte.filter(r => r.ofertasActivas > 0 || r.transacciones > 0));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── Helpers CSV/Excel ─────────────────────────────────────────────────────────
function convertirCSV(datos, campos) {
  if (!datos.length) return '';
  const headers = campos.map(c => c.label);
  const filas = datos.map(row =>
    campos.map(c => {
      const val = row[c.key];
      if (val === null || val === undefined) return '';
      const str = String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(',')
  );
  return [headers.join(','), ...filas].join('\n');
}

const VERDE = 'FF2D7D32';
const BLANCO = 'FFFFFFFF';

function estilizarHeader(worksheet) {
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: BLANCO }, size: 11 };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 22;
}

// ── EXPORT CSV Usuarios ───────────────────────────────────────────────────────
const usuariosCSV = async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: ['id','nombre','apellido','email','rol','municipio','activo','reputacion_promedio','total_calificaciones','createdAt'],
      order: [['createdAt','DESC']],
      raw: true,
    });
    const campos = [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'apellido', label: 'Apellido' },
      { key: 'email', label: 'Email' },
      { key: 'rol', label: 'Rol' },
      { key: 'municipio', label: 'Municipio' },
      { key: 'activo', label: 'Activo' },
      { key: 'reputacion_promedio', label: 'Reputación' },
      { key: 'total_calificaciones', label: 'Calificaciones' },
      { key: 'createdAt', label: 'Fecha Registro' },
    ];
    const csv = convertirCSV(usuarios, campos);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="usuarios-agro-conecta.csv"');
    res.send('﻿' + csv); // BOM para que Excel reconozca UTF-8
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── EXPORT Excel Usuarios ─────────────────────────────────────────────────────
const usuariosExcel = async (req, res) => {
  try {
    const usuarios = await Usuario.findAll({
      attributes: ['id','nombre','apellido','email','rol','municipio','activo','reputacion_promedio','total_calificaciones','createdAt'],
      order: [['createdAt','DESC']],
      raw: true,
    });

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Agro-Conecta';
    wb.created = new Date();

    const ws = wb.addWorksheet('Usuarios', { pageSetup: { orientation: 'landscape' } });
    ws.columns = [
      { header: 'Nombre',         key: 'nombre',              width: 20 },
      { header: 'Apellido',       key: 'apellido',            width: 20 },
      { header: 'Email',          key: 'email',               width: 30 },
      { header: 'Rol',            key: 'rol',                 width: 14 },
      { header: 'Municipio',      key: 'municipio',           width: 18 },
      { header: 'Activo',         key: 'activo',              width: 10 },
      { header: 'Reputación ⭐',  key: 'reputacion_promedio', width: 14 },
      { header: 'Calificaciones', key: 'total_calificaciones',width: 16 },
      { header: 'Fecha Registro', key: 'createdAt',           width: 18 },
    ];
    estilizarHeader(ws);

    for (const u of usuarios) {
      ws.addRow({
        nombre: u.nombre,
        apellido: u.apellido,
        email: u.email,
        rol: u.rol,
        municipio: u.municipio || '',
        activo: u.activo ? 'Sí' : 'No',
        reputacion_promedio: parseFloat(u.reputacion_promedio || 5).toFixed(1),
        total_calificaciones: u.total_calificaciones || 0,
        createdAt: u.createdAt ? new Date(u.createdAt).toLocaleDateString('es-CO') : '',
      });
    }

    ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="usuarios-${new Date().toISOString().split('T')[0]}.xlsx"`);
    const buffer = await wb.xlsx.writeBuffer();
    res.send(buffer);
  } catch (err) {
    console.error('Error exportando Excel usuarios:', err);
    res.status(500).json({ error: err.message });
  }
};

// ── EXPORT Excel Transacciones ────────────────────────────────────────────────
const transaccionesExcel = async (req, res) => {
  try {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Agro-Conecta';
    const ws = wb.addWorksheet('Transacciones');
    ws.columns = [
      { header: 'ID',               key: 'id',            width: 12 },
      { header: 'Producto',         key: 'producto',      width: 22 },
      { header: 'Productor',        key: 'productor',     width: 22 },
      { header: 'Comprador',        key: 'comprador',     width: 22 },
      { header: 'Cantidad',         key: 'cantidad',      width: 12 },
      { header: 'Precio Unit. COP', key: 'precio_unit',   width: 16 },
      { header: 'Total COP',        key: 'precio_total',  width: 16 },
      { header: 'Logística COP',    key: 'logistica',     width: 14 },
      { header: 'Modalidad',        key: 'modalidad',     width: 20 },
      { header: 'Estado',           key: 'estado',        width: 14 },
      { header: 'Fecha',            key: 'fecha',         width: 16 },
    ];
    estilizarHeader(ws);

    // Insertar en chunks para no saturar memoria
    const CHUNK = 2000;
    let offset = 0;
    while (true) {
      const trans = await Transaccion.findAll({
        include: [
          { model: Oferta, as: 'oferta', include: [{ model: Producto, as: 'producto', attributes: ['nombre'] }] },
          { model: Usuario, as: 'productor', attributes: ['nombre','apellido'] },
          { model: Usuario, as: 'comprador', attributes: ['nombre','apellido'] },
        ],
        offset, limit: CHUNK,
        order: [['fecha_transaccion','DESC']],
      });
      if (!trans.length) break;
      for (const t of trans) {
        ws.addRow({
          id: t.id.slice(0, 8),
          producto: t.oferta?.producto?.nombre || '',
          productor: `${t.productor?.nombre || ''} ${t.productor?.apellido || ''}`.trim(),
          comprador: `${t.comprador?.nombre || ''} ${t.comprador?.apellido || ''}`.trim(),
          cantidad: t.cantidad_comprada,
          precio_unit: parseFloat(t.precio_acordado || 0),
          precio_total: parseFloat(t.precio_total || 0),
          logistica: parseFloat(t.costo_logistica || 0),
          modalidad: t.modalidad_entrega || '',
          estado: t.estado,
          fecha: t.fecha_transaccion ? new Date(t.fecha_transaccion).toLocaleDateString('es-CO') : '',
        });
      }
      offset += CHUNK;
      if (trans.length < CHUNK) break;
    }

    // Formatear números como moneda
    ws.getColumn('precio_unit').numFmt = '#,##0';
    ws.getColumn('precio_total').numFmt = '#,##0';
    ws.getColumn('logistica').numFmt = '#,##0';
    ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="transacciones-${new Date().toISOString().split('T')[0]}.xlsx"`);
    const buffer = await wb.xlsx.writeBuffer();
    res.send(buffer);
  } catch (err) {
    console.error('Error exportando Excel transacciones:', err);
    res.status(500).json({ error: err.message });
  }
};

// ── EXPORT Excel Ofertas ──────────────────────────────────────────────────────
const ofertasExcel = async (req, res) => {
  try {
    const ofertas = await Oferta.findAll({
      include: [
        { model: Producto, as: 'producto', attributes: ['nombre','categoria','unidad_medida'] },
        { model: Usuario, as: 'productor', attributes: ['nombre','apellido','municipio'] },
      ],
      order: [['createdAt','DESC']],
    });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Ofertas');
    ws.columns = [
      { header: 'Producto',       key: 'producto',   width: 22 },
      { header: 'Categoría',      key: 'categoria',  width: 16 },
      { header: 'Productor',      key: 'productor',  width: 24 },
      { header: 'Municipio',      key: 'municipio',  width: 16 },
      { header: 'Cantidad Disp.', key: 'cantidad',   width: 14 },
      { header: 'Unidad',         key: 'unidad',     width: 12 },
      { header: 'Precio COP',     key: 'precio',     width: 14 },
      { header: 'Estado',         key: 'estado',     width: 16 },
      { header: 'Canal',          key: 'canal',      width: 12 },
      { header: 'Clima',          key: 'clima',      width: 10 },
      { header: 'Vistas',         key: 'vistas',     width: 10 },
      { header: 'Publicado',      key: 'fecha',      width: 16 },
    ];
    estilizarHeader(ws);

    for (const o of ofertas) {
      ws.addRow({
        producto: o.producto?.nombre || '',
        categoria: o.producto?.categoria || '',
        productor: `${o.productor?.nombre || ''} ${o.productor?.apellido || ''}`.trim(),
        municipio: o.municipio_origen || o.productor?.municipio || '',
        cantidad: o.cantidad_disponible,
        unidad: o.producto?.unidad_medida || '',
        precio: parseFloat(o.precio_unitario || 0),
        estado: o.estado,
        canal: o.canal_publicacion || 'app',
        clima: o.afectada_por_clima ? 'Sí' : 'No',
        vistas: o.vistas || 0,
        fecha: o.createdAt ? new Date(o.createdAt).toLocaleDateString('es-CO') : '',
      });
    }

    ws.getColumn('precio').numFmt = '#,##0';
    ws.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }];

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ofertas-${new Date().toISOString().split('T')[0]}.xlsx"`);
    const buffer = await wb.xlsx.writeBuffer();
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── Forzar actualización climática ────────────────────────────────────────────
const forzarActualizacionClima = async (req, res) => {
  try {
    const { checkAlertas } = require('../jobs/alertasClimaticas.job');
    // Ejecutar en background, responder inmediatamente
    checkAlertas().catch(e => console.error('Error en checkAlertas forzado:', e));
    res.json({ ok: true, mensaje: 'Actualización climática iniciada. Revisa los logs del servidor.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { kpis, reporteMercado, usuariosCSV, usuariosExcel, transaccionesExcel, ofertasExcel, forzarActualizacionClima };
