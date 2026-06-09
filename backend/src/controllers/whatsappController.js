const { Oferta, Producto, Usuario } = require('../models');

// ── Distancia Levenshtein para similitud de strings ─────────────────────────
function levenshtein(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = a[i-1] === b[j-1]
        ? m[i-1][j-1]
        : 1 + Math.min(m[i-1][j], m[i][j-1], m[i-1][j-1]);
  return m[a.length][b.length];
}

function similitud(a, b) {
  if (!a || !b) return 0;
  if (a.includes(b) || b.includes(a)) return 1.0;
  const dist = levenshtein(a, b);
  return Math.max(0, 1 - dist / Math.max(a.length, b.length));
}

function normalizar(str) {
  return str.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
}

// ── Extractor de cantidad y unidad ──────────────────────────────────────────
function extraerCantidadUnidad(t) {
  const numTexto = {
    'un ':1,'una ':1,'dos ':2,'tres ':3,'cuatro ':4,'cinco ':5,'seis ':6,'siete ':7,
    'ocho ':8,'nueve ':9,'diez ':10,'once ':11,'doce ':12,'quince ':15,
    'veinte ':20,'treinta ':30,'cuarenta ':40,'cincuenta ':50,'cien ':100,'ciento ':100,
    'doscientos ':200,'quinientos ':500,'media ':0.5,
  };
  const unidadMap = {
    'kg':  'kg', 'kilo': 'kg', 'kilos': 'kg', 'kilogramo': 'kg', 'kilogramos': 'kg',
    'arroba': 'arroba', 'arrobas': 'arroba',
    'bulto': 'bulto', 'bultos': 'bulto',
    'docena': 'docena', 'docenas': 'docena',
    'litro': 'litro', 'litros': 'litro',
    'tonelada': 'tonelada', 'toneladas': 'tonelada',
    'racimo': 'racimo', 'racimos': 'racimo',
    'lb': 'lb', 'libra': 'lb', 'libras': 'lb',
  };

  let cantidad = null;
  let unidad = 'kg';

  // Número dígito + unidad: "200 kilos", "50kg"
  const matchDigito = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|kilo(?:s|gramo)?s?|arroba[s]?|bulto[s]?|docena[s]?|litro[s]?|tonelada[s]?|racimo[s]?|lb|libra[s]?)/i);
  if (matchDigito) {
    cantidad = parseFloat(matchDigito[1].replace(',', '.'));
    unidad = unidadMap[matchDigito[2].toLowerCase()] || 'kg';
  } else {
    // Número en texto
    const matchNum = t.match(/(\d+(?:[.,]\d+)?)/);
    if (matchNum) cantidad = parseFloat(matchNum[1].replace(',', '.'));
    for (const [k, v] of Object.entries(numTexto)) {
      if (t.includes(k)) { cantidad = v; break; }
    }
    // Buscar unidad suelta
    for (const [k, v] of Object.entries(unidadMap)) {
      if (new RegExp(`\\b${k}\\b`).test(t)) { unidad = v; break; }
    }
  }
  return { cantidad, unidad };
}

// ── Extractor de fecha ───────────────────────────────────────────────────────
function extraerFecha(t) {
  const hoy = new Date();
  const dias = { 'lunes':1,'martes':2,'miercoles':3,'jueves':4,'viernes':5,'sabado':6,'domingo':0 };

  if (t.includes('hoy')) return hoy.toISOString().split('T')[0];
  if (t.includes('manana') || t.includes('mañana')) {
    const d = new Date(hoy); d.setDate(d.getDate() + 1); return d.toISOString().split('T')[0];
  }
  if (t.includes('esta semana')) {
    const d = new Date(hoy); d.setDate(d.getDate() + 3); return d.toISOString().split('T')[0];
  }
  if (t.includes('proxima semana') || t.includes('próxima semana')) {
    const d = new Date(hoy); d.setDate(d.getDate() + 7); return d.toISOString().split('T')[0];
  }
  for (const [dia, num] of Object.entries(dias)) {
    if (t.includes(dia)) {
      const d = new Date(hoy);
      const avanzar = (num - hoy.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + avanzar);
      return d.toISOString().split('T')[0];
    }
  }
  // Fecha numérica: "el 15 de junio", "15/06"
  const meses = { 'enero':0,'febrero':1,'marzo':2,'abril':3,'mayo':4,'junio':5,'julio':6,'agosto':7,'septiembre':8,'octubre':9,'noviembre':10,'diciembre':11 };
  for (const [mes, num] of Object.entries(meses)) {
    const m = t.match(new RegExp(`(\\d{1,2})\\s+(?:de\\s+)?${mes}`));
    if (m) {
      const d = new Date(hoy.getFullYear(), num, parseInt(m[1]));
      if (d < hoy) d.setFullYear(d.getFullYear() + 1);
      return d.toISOString().split('T')[0];
    }
  }
  return null;
}

// ── Extractor de precio ──────────────────────────────────────────────────────
function extraerPrecio(t) {
  // "$2500", "dos mil quinientos pesos", "2.500", "2500 pesos"
  const millares = { 'mil':1000,'millon':1000000,'millo':1000000 };
  const match = t.match(/\$?\s*(\d[\d.,]*)\s*(mil|millon(?:es)?|millo)?(?:\s*pesos?)?/i);
  if (match) {
    let num = parseFloat(match[1].replace(/[.,]/g, m => m === '.' && match[1].indexOf(',') > -1 ? '' : m === ',' ? '.' : ''));
    if (match[2]) num *= millares[match[2].toLowerCase().replace(/es$/,'')] || 1;
    return Math.round(num);
  }
  return null;
}

// ── Extractor de municipio ───────────────────────────────────────────────────
function extraerMunicipio(t) {
  const municipios = [
    'Popayán','Silvia','Totoró','Cajibío','El Tambo','Piendamó','Morales','Rosas',
    'La Sierra','Inzá','Páez','Belálcazar','Santander de Quilichao','Puerto Tejada',
    'Patía','Mercaderes','La Vega','Almaguer','Bolívar','Florencia',
  ];
  const tNorm = normalizar(t);
  for (const m of municipios) {
    if (tNorm.includes(normalizar(m))) return m;
  }
  // Búsqueda aproximada
  for (const m of municipios) {
    if (similitud(tNorm, normalizar(m)) > 0.75) return m;
  }
  return null;
}

// ── Parser principal ─────────────────────────────────────────────────────────
function parsearTextoOferta(texto) {
  const t = normalizar(texto);
  const { cantidad, unidad } = extraerCantidadUnidad(t);
  const municipio = extraerMunicipio(t);
  const fecha_disponible = extraerFecha(t);
  const precio = extraerPrecio(t);

  return {
    cantidad, unidad, municipio, fecha_disponible, precio,
    confianza: {
      cantidad: cantidad ? 0.9 : 0,
      municipio: municipio ? 0.9 : 0,
      fecha: fecha_disponible ? 0.8 : 0,
      precio: precio ? 0.85 : 0,
    },
  };
}

// ── Controllers ──────────────────────────────────────────────────────────────
const recibirMensaje = async (req, res) => {
  try {
    const { texto } = req.body;
    if (!texto) return res.status(400).json({ error: 'Se requiere texto del mensaje' });
    const parsed = parsearTextoOferta(texto);
    res.json({
      mensaje: '¡Mensaje recibido! 🌱 Procesando tu oferta...',
      datos_detectados: parsed,
      respuesta_simulada: `Recibí tu oferta. Detecté: ${parsed.cantidad || '?'} ${parsed.unidad} · ${parsed.municipio || 'municipio no detectado'} · ${parsed.fecha_disponible || 'fecha no detectada'}. Responde SÍ para publicar.`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const parsearVoz = async (req, res) => {
  try {
    const { texto } = req.body;
    if (!texto || !texto.trim()) return res.status(400).json({ error: 'El texto de voz está vacío' });

    const productos = await Producto.findAll({ where: { activo: true } });
    const tNorm = normalizar(texto);

    // Buscar producto con similitud Levenshtein — puntuar todos
    const scores = productos.map(p => {
      const pNorm = normalizar(p.nombre);
      let maxS = similitud(tNorm, pNorm);
      // Buscar en palabras del texto
      const palabras = tNorm.split(/\s+/);
      for (const palabra of palabras) {
        if (palabra.length < 3) continue;
        const s = Math.max(similitud(palabra, pNorm), similitud(tNorm, pNorm));
        if (s > maxS) maxS = s;
      }
      // Match exacto de nombre en texto (boost)
      if (tNorm.includes(pNorm) || pNorm.split(' ').some(w => w.length > 4 && tNorm.includes(w))) {
        maxS = 1.0;
      }
      return { producto: p, sim: maxS };
    });

    scores.sort((a, b) => b.sim - a.sim);
    const top = scores[0];
    const productoEncontrado = top && top.sim >= 0.55 ? top.producto : null;

    // Top 3 sugerencias cuando no hay match exacto
    const sugerencias = productoEncontrado ? [] :
      scores.slice(0, 3).filter(s => s.sim > 0.25).map(s => ({
        id: s.producto.id,
        nombre: s.producto.nombre,
        emoji: s.producto.emoji,
        unidad_medida: s.producto.unidad_medida,
      }));

    const parsed = parsearTextoOferta(texto);

    res.json({
      ...parsed,
      producto: productoEncontrado ? {
        id: productoEncontrado.id,
        nombre: productoEncontrado.nombre,
        emoji: productoEncontrado.emoji,
        unidad_medida: productoEncontrado.unidad_medida,
      } : null,
      sugerencias_producto: sugerencias,
      confianza_producto: top?.sim || 0,
      texto_original: texto,
      advertencias: [
        !productoEncontrado && 'No reconocí el producto. Selecciónalo de la lista.',
        !parsed.cantidad && 'No detecté cantidad. Di por ejemplo: "50 kilos".',
        !parsed.municipio && 'No detecté municipio. Di de dónde eres.',
        !parsed.fecha_disponible && 'No detecté fecha. Di "hoy", "mañana" o un día de la semana.',
      ].filter(Boolean),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { recibirMensaje, parsearVoz };
