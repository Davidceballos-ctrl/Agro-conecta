const { Transaccion, Oferta, Producto } = require('../models');
const { Op, DataTypes } = require('sequelize');
const { sequelize } = require('../models');

// ── Modelo PrecioHistorico (SIPSA) — cargado inline ─────────────────────────
let _PrecioHistorico = null;
function getPrecioHistorico() {
  if (_PrecioHistorico) return _PrecioHistorico;
  try {
    _PrecioHistorico = sequelize.model('PrecioHistorico');
  } catch {
    _PrecioHistorico = sequelize.define('PrecioHistorico', {
      id:              { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      producto_nombre: { type: DataTypes.STRING, allowNull: false },
      producto_id:     { type: DataTypes.UUID },
      precio_kg:       { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      precio_minimo:   { type: DataTypes.DECIMAL(12, 2) },
      precio_maximo:   { type: DataTypes.DECIMAL(12, 2) },
      municipio:       { type: DataTypes.STRING },
      plaza:           { type: DataTypes.STRING },
      fecha:           { type: DataTypes.DATEONLY, allowNull: false },
      fuente:          { type: DataTypes.STRING, defaultValue: 'SIPSA' },
    }, { tableName: 'PreciosHistoricos', timestamps: true });
  }
  return _PrecioHistorico;
}

// ── Helpers estadísticos ─────────────────────────────────────────────────────
function mediaMovilPonderada(precios) {
  if (!precios.length) return 0;
  let suma = 0, pesos = 0;
  precios.forEach((p, i) => {
    const peso = i + 1;
    suma += p * peso;
    pesos += peso;
  });
  return suma / pesos;
}

/**
 * Tendencia con umbral configurable.
 * - Compara la media de la primera mitad vs segunda mitad
 * - Umbral 3%: cambios reales sin ruido
 */
function calcularTendencia(precios, umbral = 3) {
  if (precios.length < 2) return 'estable';
  const mitad = Math.floor(precios.length / 2);
  const primera = precios.slice(0, mitad).reduce((a, b) => a + b, 0) / mitad;
  const segunda = precios.slice(mitad).reduce((a, b) => a + b, 0) / (precios.length - mitad);
  const diff = ((segunda - primera) / primera) * 100;
  if (diff > umbral) return 'subiendo';
  if (diff < -umbral) return 'bajando';
  return 'estable';
}

// ── Motor principal ──────────────────────────────────────────────────────────
async function calcularPrecioSugerido(productoId, municipio = null) {
  const hace8semanas = new Date();
  hace8semanas.setDate(hace8semanas.getDate() - 56);

  // 1️⃣ Transacciones reales (fuente más confiable)
  const transacciones = await Transaccion.findAll({
    where: {
      productor_id: { [Op.ne]: null },
      fecha_transaccion: { [Op.gte]: hace8semanas },
      estado: 'entregada',
    },
    include: [{
      model: Oferta,
      as: 'oferta',
      where: { producto_id: productoId },
      required: true,
    }],
    order: [['fecha_transaccion', 'ASC']],
  });
  const preciosTransacciones = transacciones.map(t => parseFloat(t.precio_acordado));

  // 2️⃣ Datos SIPSA históricos (hasta 12 meses atrás, ordenados por fecha)
  let preciosSipsa = [];
  let tendenciaSipsa = 'estable';
  let sipsaMin = null, sipsaMax = null;
  let ultimoSipsa = null, penultimoSipsa = null;

  try {
    const PrecioHistorico = getPrecioHistorico();
    const producto = await Producto.findByPk(productoId, { attributes: ['nombre'] });
    if (producto) {
      // Sin filtro de fecha: los datos SIPSA son de 2023 (serie histórica de referencia)
      const registrosSipsa = await PrecioHistorico.findAll({
        where: { producto_id: productoId },
        order: [['fecha', 'ASC']],
      });

      preciosSipsa = registrosSipsa.map(r => parseFloat(r.precio_kg));

      if (preciosSipsa.length >= 2) {
        // Tendencia con umbral 3% sobre datos SIPSA
        tendenciaSipsa = calcularTendencia(preciosSipsa, 3);
        sipsaMin = Math.min(...preciosSipsa);
        sipsaMax = Math.max(...preciosSipsa);

        // Últimos 2 periodos para mostrar variación reciente
        ultimoSipsa     = preciosSipsa[preciosSipsa.length - 1];
        penultimoSipsa  = preciosSipsa[preciosSipsa.length - 2];
      }
    }
  } catch (e) {
    // Tabla SIPSA no disponible — continuar sin ella
  }

  // 3️⃣ Ofertas activas como respaldo
  let preciosOfertas = [];
  if (preciosTransacciones.length < 3 && preciosSipsa.length < 3) {
    const ofertas = await Oferta.findAll({
      where: { producto_id: productoId, estado: 'activa' },
      attributes: ['precio_unitario'],
    });
    preciosOfertas = ofertas.map(o => parseFloat(o.precio_unitario));
  }

  // 4️⃣ Combinar fuentes para precio sugerido
  // Prioridad: transacciones > SIPSA reciente > ofertas activas
  let preciosParaSugerir = preciosTransacciones.length >= 3
    ? preciosTransacciones
    : preciosSipsa.length >= 3
      ? preciosSipsa.slice(-6)   // últimos 6 periodos SIPSA
      : [...preciosTransacciones, ...preciosOfertas];

  if (!preciosParaSugerir.length) {
    return {
      precio_sugerido: 0, precio_promedio: 0, precio_maximo: 0, precio_minimo: 0,
      tendencia: 'sin_datos', basado_en_transacciones: 0,
      confianza: 'baja', fuente: 'sin_datos', actualizado_en: new Date(),
    };
  }

  const promedio      = preciosParaSugerir.reduce((a, b) => a + b, 0) / preciosParaSugerir.length;
  const ponderado     = mediaMovilPonderada(preciosParaSugerir);
  const precioSugerido = Math.round(ponderado / 50) * 50;

  // Min/max: usar rango SIPSA si disponible (más representativo del mercado)
  const precioMin = sipsaMin ?? Math.min(...preciosParaSugerir);
  const precioMax = sipsaMax ?? Math.max(...preciosParaSugerir);

  // Tendencia: preferir SIPSA (más datos) sobre transacciones (pocas)
  const tendencia = preciosSipsa.length >= 3
    ? tendenciaSipsa
    : calcularTendencia(preciosTransacciones.length >= 2 ? preciosTransacciones : preciosParaSugerir);

  // Variación reciente (% cambio último periodo SIPSA)
  let variacion_pct = null;
  if (ultimoSipsa && penultimoSipsa && penultimoSipsa > 0) {
    variacion_pct = Math.round(((ultimoSipsa - penultimoSipsa) / penultimoSipsa) * 100 * 10) / 10;
  }

  // Confianza
  const totalDatos = preciosTransacciones.length + preciosSipsa.length;
  const confianza  = preciosTransacciones.length >= 10 ? 'alta'
    : preciosTransacciones.length >= 3 || preciosSipsa.length >= 6 ? 'media'
    : 'baja';

  // Fuente
  const fuente = preciosTransacciones.length >= 3 ? 'transacciones'
    : preciosSipsa.length >= 3 ? 'SIPSA'
    : 'ofertas';

  return {
    producto_id:              productoId,
    precio_sugerido:          precioSugerido,
    precio_promedio:          Math.round(promedio),
    precio_maximo:            Math.round(precioMax),
    precio_minimo:            Math.round(precioMin),
    tendencia,
    variacion_pct,                         // % cambio reciente
    basado_en_transacciones:  transacciones.length,
    registros_sipsa:          preciosSipsa.length,
    confianza,
    fuente,                                // 'transacciones' | 'SIPSA' | 'ofertas'
    actualizado_en:           new Date(),
  };
}

module.exports = { calcularPrecioSugerido };
