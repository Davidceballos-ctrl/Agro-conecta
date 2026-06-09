// Distancias reales por carretera entre municipios del Cauca (en km)
const DISTANCIAS_CAUCA = {
  'Popayán-Cajibío': 28, 'Cajibío-Popayán': 28,
  'Popayán-El Tambo': 42, 'El Tambo-Popayán': 42,
  'Popayán-Silvia': 55, 'Silvia-Popayán': 55,
  'Popayán-Piendamó': 35, 'Piendamó-Popayán': 35,
  'Popayán-Morales': 68, 'Morales-Popayán': 68,
  'Popayán-Totoró': 52, 'Totoró-Popayán': 52,
  'Popayán-Rosas': 78, 'Rosas-Popayán': 78,
  'Popayán-La Sierra': 85, 'La Sierra-Popayán': 85,
  'Popayán-Inzá': 112, 'Inzá-Popayán': 112,
  'Popayán-Páez (Belalcázar)': 135, 'Páez (Belalcázar)-Popayán': 135,
  'Silvia-Totoró': 20, 'Totoró-Silvia': 20,
  'Silvia-Piendamó': 28, 'Piendamó-Silvia': 28,
  'Cajibío-El Tambo': 38, 'El Tambo-Cajibío': 38,
  'Cajibío-Piendamó': 22, 'Piendamó-Cajibío': 22,
  'El Tambo-La Sierra': 55, 'La Sierra-El Tambo': 55,
  'Rosas-La Sierra': 25, 'La Sierra-Rosas': 25,
  'Inzá-Páez (Belalcázar)': 48, 'Páez (Belalcázar)-Inzá': 48,
};

function getDistancia(origen, destino) {
  const key1 = `${origen}-${destino}`;
  const key2 = `${destino}-${origen}`;
  return DISTANCIAS_CAUCA[key1] || DISTANCIAS_CAUCA[key2] || 80; // 80km por defecto si no hay dato
}

// Mínimos por tipo de vehículo (Colombia rural, 2025)
const MINIMOS_VEHICULO = { moto: 10000, bicicleta: 6000, camioneta: 25000, camion: 60000 };

function calcularTarifa(gestor, origen, destino, pesoKg) {
  const distanciaKm = getDistancia(origen, destino);
  const porDistancia = distanciaKm * parseFloat(gestor.tarifa_base_km);
  const porPeso = pesoKg * parseFloat(gestor.tarifa_por_kg);
  let tarifa = porDistancia + porPeso;
  const minimo = MINIMOS_VEHICULO[gestor.tipo_vehiculo] || 30000;
  if (tarifa < minimo) tarifa = minimo;
  tarifa = Math.round(tarifa / 500) * 500;
  const tiempoEstimado = Math.ceil(distanciaKm / 40);
  return {
    gestor_id: gestor.id,
    tipo_vehiculo: gestor.tipo_vehiculo,
    distancia_km: distanciaKm,
    tarifa_total: tarifa,          // alias principal
    tarifa_calculada: tarifa,      // alias legacy
    desglose: { por_distancia: Math.round(porDistancia), por_peso: Math.round(porPeso) },
    tiempo_estimado_horas: tiempoEstimado,
    capacidad_kg: gestor.capacidad_kg,
  };
}

module.exports = { calcularTarifa, DISTANCIAS_CAUCA, getDistancia };
