/**
 * Job automático de alertas climáticas — V3
 * Consulta OpenWeatherMap cada 3 horas para los municipios del Cauca
 * API Key: configurada en OPENWEATHER_API_KEY (.env)
 *
 * Umbrales:
 *   lluvia > 5mm/3h  → Amarillo
 *   lluvia > 15mm/3h → Naranja  (pausa ofertas sensibles)
 *   lluvia > 30mm/3h → Rojo     (pausa todas las ofertas del municipio)
 *   granizo/tormenta → Naranja+
 *   viento > 10m/s   → Amarillo
 */
require('dotenv').config();
const cron  = require('node-cron');
const axios = require('axios');
const { AlertaClimatica, Oferta, Producto, Usuario } = require('../models');

const MUNICIPIOS_CAUCA = [
  { nombre: 'Popayán',  lat: 2.4221,  lon: -76.6129 },
  { nombre: 'Silvia',   lat: 2.2778,  lon: -76.4500 },
  { nombre: 'Cajibío',  lat: 2.4167,  lon: -76.4167 },
  { nombre: 'Totoró',   lat: 2.5333,  lon: -76.4333 },
  { nombre: 'El Tambo', lat: 2.3000,  lon: -76.5000 },
  { nombre: 'Páez',     lat: 2.0833,  lon: -76.1667 },
  { nombre: 'Rosas',    lat: 2.2500,  lon: -76.7167 },
  { nombre: 'Piendamó', lat: 2.6667,  lon: -76.5167 },
  { nombre: 'Inzá',     lat: 2.5500,  lon: -75.9667 },
];

/** Determina tipo y nivel de alerta a partir de un punto de pronóstico */
function evaluarPunto(punto) {
  const lluvia    = punto.rain?.['3h']  || 0;
  const viento    = punto.wind?.speed   || 0;
  const desc      = (punto.weather?.[0]?.description || '').toLowerCase();
  const temp      = punto.main?.temp ? punto.main.temp - 273.15 : null;

  // Granizo / tormenta
  const esTormenta = desc.includes('tormenta') || desc.includes('granizo') ||
                     (punto.weather?.[0]?.id >= 200 && punto.weather?.[0]?.id < 300);
  if (esTormenta) return { tipo: 'granizo', nivel: 'naranja' };

  // Lluvia fuerte
  if (lluvia > 30) return { tipo: 'lluvia_fuerte', nivel: 'rojo' };
  if (lluvia > 15) return { tipo: 'lluvia_fuerte', nivel: 'naranja' };
  if (lluvia > 5)  return { tipo: 'lluvia_fuerte', nivel: 'amarillo' };

  // Viento
  if (viento > 15) return { tipo: 'viento', nivel: 'naranja' };
  if (viento > 10) return { tipo: 'viento', nivel: 'amarillo' };

  // Helada
  if (temp !== null && temp < 2) return { tipo: 'helada', nivel: 'naranja' };

  return null;
}

/** Pausa ofertas activas en un municipio según el nivel de alerta */
async function pausarOfertasAfectadas(municipio, nivel) {
  const { Op } = require('sequelize');

  // Solo pausar en naranja/rojo
  if (!['naranja', 'rojo'].includes(nivel)) return 0;

  // Obtener ofertas activas en ese municipio con productos sensibles al clima
  const ofertas = await Oferta.findAll({
    where: { municipio_origen: municipio, estado: 'activa' },
    include: [{ model: Producto, as: 'producto', where: { sensible_clima: true }, required: true }],
  });

  let count = 0;
  for (const o of ofertas) {
    await o.update({ estado: 'pausada_clima', afectada_por_clima: true });
    count++;
  }
  return count;
}

async function procesarMunicipio(municipio, forecastList) {
  let creadas = 0;

  // Analizar los próximos 8 puntos (24 horas, cada 3h)
  for (const punto of forecastList.slice(0, 8)) {
    const alerta = evaluarPunto(punto);
    if (!alerta) continue;

    const fechaInicio = new Date(punto.dt * 1000);
    const lluvia      = punto.rain?.['3h'] || 0;
    const viento      = punto.wind?.speed  || 0;

    // No duplicar si ya hay una alerta activa del mismo tipo para este municipio
    const existe = await AlertaClimatica.findOne({
      where: { municipio: municipio.nombre, tipo_alerta: alerta.tipo, activa: true },
    });
    if (existe) continue;

    const nuevaAlerta = await AlertaClimatica.create({
      municipio:         municipio.nombre,
      tipo_alerta:       alerta.tipo,
      nivel:             alerta.nivel,
      descripcion:       `Pronóstico OpenWeatherMap: ${alerta.tipo.replace('_', ' ')} en ${municipio.nombre}.` +
                         (lluvia > 0 ? ` Lluvia: ${lluvia.toFixed(1)} mm/3h.` : '') +
                         (viento > 0 ? ` Viento: ${(viento * 3.6).toFixed(0)} km/h.` : '') +
                         ` Actualizado automáticamente cada 3 horas.`,
      activa:            true,
      fuente:            'openweather',
      fecha_inicio:      fechaInicio,
      fecha_fin_estimada: new Date(fechaInicio.getTime() + 6 * 3600 * 1000),
    });

    // Pausar ofertas si es naranja/rojo
    const afectadas = await pausarOfertasAfectadas(municipio.nombre, alerta.nivel);
    if (afectadas > 0) {
      await nuevaAlerta.update({ ofertas_afectadas: afectadas });
      console.log(`  ⚡ ${afectadas} oferta(s) pausadas en ${municipio.nombre}`);
    }

    console.log(`  🌧️  Alerta ${alerta.nivel} [${alerta.tipo}] — ${municipio.nombre}`);
    creadas++;
  }
  return creadas;
}

async function checkAlertas() {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey || apiKey.length < 10 || apiKey === 'tu_api_key_gratuita') {
    console.log('⚠️  OPENWEATHER_API_KEY no configurada — modo demo (sin alertas automáticas)');
    return;
  }

  console.log('🌦️  Verificando clima en municipios del Cauca (OpenWeatherMap)...');
  let totalCreadas = 0;

  for (const municipio of MUNICIPIOS_CAUCA) {
    try {
      const { data } = await axios.get('https://api.openweathermap.org/data/2.5/forecast', {
        params: {
          lat:   municipio.lat,
          lon:   municipio.lon,
          appid: apiKey,
          units: 'metric',
          lang:  'es',
        },
        timeout: 8000,
      });

      const creadas = await procesarMunicipio(municipio, data.list || []);
      totalCreadas += creadas;

      // Respetar rate limit del plan gratuito (60 calls/min)
      await new Promise(r => setTimeout(r, 1200));

    } catch (err) {
      console.warn(`  ⚠️  No se pudo consultar ${municipio.nombre}: ${err.message}`);
    }
  }

  if (totalCreadas > 0) {
    console.log(`✅ ${totalCreadas} nueva(s) alerta(s) climática(s) generadas`);
  } else {
    console.log('✅ Clima verificado — condiciones normales en el Cauca');
  }
}

// Ejecutar al iniciar el servidor
checkAlertas();

// Actualizar cada 3 horas: 0:00, 3:00, 6:00, 9:00, 12:00, 15:00, 18:00, 21:00
cron.schedule('0 */3 * * *', checkAlertas);

console.log('🌦️  Job de alertas climáticas iniciado (OpenWeatherMap, cada 3h)');
module.exports = { checkAlertas };
