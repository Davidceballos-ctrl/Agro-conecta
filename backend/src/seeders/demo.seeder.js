require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const { sequelize, Usuario, Producto, Oferta, Transaccion, GestorLogistica, AlertaClimatica, Calificacion } = require('../models');

const productos = [
  { nombre: 'Papa pastusa', categoria: 'tuberculos', unidad_medida: 'kg', emoji: '🥔', sensible_clima: true, descripcion: 'Papa pastusa fresca del Cauca, ideal para sopas y hervidos' },
  { nombre: 'Papa criolla', categoria: 'tuberculos', unidad_medida: 'kg', emoji: '🥔', sensible_clima: true, descripcion: 'Papa criolla pequeña y amarilla, cultivada en altura' },
  { nombre: 'Papa capira', categoria: 'tuberculos', unidad_medida: 'arroba', emoji: '🥔', sensible_clima: true, descripcion: 'Papa capira de primera calidad para frituras' },
  { nombre: 'Choclo (mazorca)', categoria: 'granos', unidad_medida: 'docena', emoji: '🌽', sensible_clima: false, descripcion: 'Mazorca tierna cosechada en el Cauca' },
  { nombre: 'Frijol bola roja', categoria: 'granos', unidad_medida: 'kg', emoji: '🫘', sensible_clima: false, descripcion: 'Frijol bola roja seco, producción local' },
  { nombre: 'Arveja', categoria: 'granos', unidad_medida: 'kg', emoji: '🫛', sensible_clima: false, descripcion: 'Arveja verde tierna para sopas y guisos' },
  { nombre: 'Aguacate hass', categoria: 'frutas', unidad_medida: 'kg', emoji: '🥑', sensible_clima: false, descripcion: 'Aguacate hass de El Tambo, cremoso y maduro' },
  { nombre: 'Lulo', categoria: 'frutas', unidad_medida: 'kg', emoji: '🍊', sensible_clima: true, descripcion: 'Lulo fresco para jugo, producción orgánica del Cauca' },
  { nombre: 'Mora de castilla', categoria: 'frutas', unidad_medida: 'kg', emoji: '🫐', sensible_clima: true, descripcion: 'Mora de castilla recién cosechada, alta en antioxidantes' },
  { nombre: 'Tomate de árbol', categoria: 'frutas', unidad_medida: 'kg', emoji: '🍅', sensible_clima: true, descripcion: 'Tomate de árbol maduro para jugos y salsas' },
  { nombre: 'Zanahoria', categoria: 'hortalizas', unidad_medida: 'kg', emoji: '🥕', sensible_clima: false, descripcion: 'Zanahoria fresca y crujiente' },
  { nombre: 'Remolacha', categoria: 'hortalizas', unidad_medida: 'kg', emoji: '🫐', sensible_clima: false, descripcion: 'Remolacha roja para ensaladas y jugos' },
  { nombre: 'Repollo', categoria: 'verduras', unidad_medida: 'kg', emoji: '🥬', sensible_clima: false, descripcion: 'Repollo blanco grande y fresco' },
  { nombre: 'Lechuga', categoria: 'verduras', unidad_medida: 'kg', emoji: '🥬', sensible_clima: true, descripcion: 'Lechuga crespa hidropónica de Silvia' },
  { nombre: 'Cilantro', categoria: 'hortalizas', unidad_medida: 'kg', emoji: '🌿', sensible_clima: true, descripcion: 'Cilantro fresco aromático, cosechado hoy' },
  { nombre: 'Plátano dominico', categoria: 'frutas', unidad_medida: 'racimo', emoji: '🍌', sensible_clima: false, descripcion: 'Plátano dominico maduro de la zona cálida del Cauca' },
  { nombre: 'Yuca', categoria: 'tuberculos', unidad_medida: 'kg', emoji: '🍠', sensible_clima: false, descripcion: 'Yuca blanca tierna para hervir o freír' },
  { nombre: 'Arracacha', categoria: 'tuberculos', unidad_medida: 'kg', emoji: '🌰', sensible_clima: false, descripcion: 'Arracacha amarilla, producto típico caucano' },
  { nombre: 'Trucha arcoíris', categoria: 'carnes', unidad_medida: 'kg', emoji: '🐟', sensible_clima: false, descripcion: 'Trucha arcoíris fresca del lago La Cocha' },
  { nombre: 'Leche fresca', categoria: 'lacteos', unidad_medida: 'litro', emoji: '🥛', sensible_clima: false, descripcion: 'Leche fresca de vaca, producción diaria' },
  { nombre: 'Cuajada caucana', categoria: 'lacteos', unidad_medida: 'kg', emoji: '🧀', sensible_clima: false, descripcion: 'Cuajada artesanal caucana, tradición ancestral' },
];

async function seed() {
  try {
    await sequelize.sync({ force: true });
    console.log('🗄️  Tablas creadas (V2)...');

    const prods = await Producto.bulkCreate(productos);
    console.log(`✅ ${prods.length} productos creados`);

    // Admin
    const admin = await Usuario.create({
      nombre: 'Administrador', apellido: 'Agro-Conecta',
      email: 'admin@agroconecta.co', password: 'Admin2026!',
      rol: 'admin', municipio: 'Popayán', activo: true, nivel_digital: 'avanzado',
    });

    // Productores
    const productoresData = [
      { nombre: 'Carlos', apellido: 'Muñoz Pito', email: 'carlos.munoz@gmail.com', telefono: '3142567890', municipio: 'Silvia', vereda: 'La Palma', nivel_digital: 'basico' },
      { nombre: 'Rosa', apellido: 'Yule Tombé', email: 'rosa.yule@gmail.com', telefono: '3156789012', municipio: 'Totoró', vereda: 'Novirao', nivel_digital: 'sin_smartphone' },
      { nombre: 'Jairo', apellido: 'Anacona Güetio', email: 'jairo.anacona@gmail.com', telefono: '3123456789', municipio: 'Cajibío', vereda: 'El Jardín', nivel_digital: 'avanzado' },
      { nombre: 'María', apellido: 'Trochez Capaz', email: 'maria.trochez@gmail.com', telefono: '3167890123', municipio: 'El Tambo', vereda: 'Guachicono', nivel_digital: 'basico' },
      { nombre: 'Segundo', apellido: 'Palechor Daza', email: 'segundo.palechor@gmail.com', telefono: '3134567890', municipio: 'Rosas', vereda: 'La Unión', nivel_digital: 'avanzado' },
    ];
    const productores = await Promise.all(productoresData.map(p => Usuario.create({ ...p, password: 'Productor2026!', rol: 'productor', activo: true, reputacion_promedio: (4 + Math.random()).toFixed(1), total_calificaciones: Math.floor(Math.random() * 20) + 3 })));
    console.log(`✅ ${productores.length} productores creados`);

    // Compradores
    const compradoresData = [
      { nombre: 'Hotel Dann', apellido: 'Monasterio', email: 'compras@hotelmonasterio.com', telefono: '3189012345', municipio: 'Popayán' },
      { nombre: 'Hospital San', apellido: 'José Popayán', email: 'nutricion@hsanjose.gov.co', telefono: '3201234567', municipio: 'Popayán' },
      { nombre: 'Restaurante', apellido: 'Donde Pato', email: 'compras@lavina.co', telefono: '3212345678', municipio: 'Popayán' },
    ];
    const compradores = await Promise.all(compradoresData.map(c => Usuario.create({ ...c, password: 'Comprador2026!', rol: 'comprador', activo: true })));
    console.log(`✅ ${compradores.length} compradores creados`);

    // Gestores
    const gestoresUsuarios = await Promise.all([
      Usuario.create({ nombre: 'Pablo', apellido: 'Muñoz Castrillón', email: 'pablo.gestor@gmail.com', password: 'Gestor2026!', rol: 'gestor', telefono: '3145678901', municipio: 'Popayán', activo: true, nivel_digital: 'avanzado' }),
      Usuario.create({ nombre: 'Edilma', apellido: 'Hurtado Mora', email: 'edilma.gestor@gmail.com', password: 'Gestor2026!', rol: 'gestor', telefono: '3156789013', municipio: 'Popayán', activo: true, nivel_digital: 'basico' }),
    ]);
    const gestoresData = [
      { usuario_id: gestoresUsuarios[0].id, nombre_completo: 'Pablo Muñoz Castrillón', telefono: '3145678901', municipios_cobertura: ['Popayán','Cajibío','El Tambo','Piendamó'], tiene_vehiculo: true, tipo_vehiculo: 'camioneta', capacidad_kg: 800, tarifa_base_km: 850, tarifa_por_kg: 35, certificado: true, reputacion: 4.7, total_calificaciones: 15 },
      { usuario_id: gestoresUsuarios[1].id, nombre_completo: 'Edilma Hurtado Mora', telefono: '3156789013', municipios_cobertura: ['Popayán','Silvia','Totoró','Piendamó'], tiene_vehiculo: true, tipo_vehiculo: 'moto', capacidad_kg: 80, tarifa_base_km: 420, tarifa_por_kg: 50, certificado: true, reputacion: 4.9, total_calificaciones: 22 },
    ];
    const gestores = await Promise.all(gestoresData.map(g => GestorLogistica.create(g)));
    console.log(`✅ ${gestores.length} gestores creados`);

    // Alerta climática demo
    await AlertaClimatica.create({
      municipio: 'Silvia', tipo_alerta: 'lluvia_fuerte', nivel: 'amarillo',
      descripcion: 'Lluvias intensas previstas para los próximos 3 días en el altiplano de Silvia. Cosechas de papa y mora pueden verse afectadas.',
      activa: true, fuente: 'manual_admin',
      fecha_fin_estimada: new Date(Date.now() + 3 * 24 * 3600 * 1000),
    });
    await AlertaClimatica.create({
      municipio: 'Totoró', tipo_alerta: 'granizo', nivel: 'naranja',
      descripcion: 'Alerta por granizo en Totoró. Productores deben proteger cultivos.',
      activa: true, fuente: 'manual_admin',
      fecha_fin_estimada: new Date(Date.now() + 1 * 24 * 3600 * 1000),
    });
    console.log('✅ 2 alertas climáticas demo creadas');

    // Precios de referencia
    const preciosRef = [2800,3200,28000,18000,5200,4500,6800,4200,8500,3800,2200,2500,3500,4800,12000,15000,2800,3500,22000,2500,18000];
    const ofertasData = [];
    for (let i = 0; i < prods.length; i++) {
      const productor = productores[i % productores.length];
      const precio = preciosRef[i] || 3000;
      const fecha = new Date(); fecha.setDate(fecha.getDate() + Math.floor(Math.random() * 30) + 5);
      const conf = new Date(); conf.setDate(conf.getDate() + Math.floor(Math.random() * 5) + 2);
      const afectada = (productor.municipio === 'Silvia' || productor.municipio === 'Totoró') && prods[i].sensible_clima;
      ofertasData.push({
        productor_id: productor.id,
        producto_id: prods[i].id,
        cantidad_minima: Math.floor(Math.random() * 30) + 10,
        cantidad_maxima: Math.floor(Math.random() * 100) + 50,
        cantidad_disponible: Math.floor(Math.random() * 200) + 30,
        precio_unitario: precio + Math.floor(Math.random() * 400) - 200,
        precio_sugerido_ia: precio,
        municipio_origen: productor.municipio,
        vereda_origen: productor.vereda,
        descripcion_adicional: `Producto fresco de ${productor.municipio}, disponible para entrega.`,
        fecha_disponible: new Date(),
        fecha_confirmacion: conf,
        fecha_vencimiento: fecha,
        estado: afectada ? 'activa' : 'activa',
        afectada_por_clima: afectada,
        canal_publicacion: i === 1 ? 'whatsapp' : i === 4 ? 'gestor' : 'app',
        punto_entrega: ['plaza_mercado', 'finca', 'domicilio'][i % 3],
        imagenes: [],
        vistas: Math.floor(Math.random() * 80),
      });
    }
    const ofertas = await Oferta.bulkCreate(ofertasData);
    console.log(`✅ ${ofertas.length} ofertas creadas`);

    // Transacciones
    const estados = ['entregada','entregada','entregada','confirmada','pendiente','cancelada','entregada','entregada'];
    const modalidades = ['gestor_certificado','plaza_mercado','recoge_comprador','gestor_certificado','plaza_mercado','recoge_comprador','gestor_certificado','plaza_mercado'];
    const transaccionesData = estados.map((estado, i) => {
      const oferta = ofertas[i % ofertas.length];
      const cantidad = Math.floor(Math.random() * 80) + 10;
      const precio = parseFloat(oferta.precio_unitario);
      const fecha = new Date(); fecha.setDate(fecha.getDate() - Math.floor(Math.random() * 55) - 5);
      const costoLog = modalidades[i] === 'gestor_certificado' ? Math.round((Math.random() * 20000 + 8000) / 500) * 500 : 0;
      return {
        oferta_id: oferta.id,
        comprador_id: compradores[i % compradores.length].id,
        productor_id: oferta.productor_id,
        gestor_id: modalidades[i] === 'gestor_certificado' ? gestores[i % gestores.length].id : null,
        cantidad_comprada: cantidad,
        precio_acordado: precio,
        precio_total: cantidad * precio,
        costo_logistica: costoLog,
        modalidad_entrega: modalidades[i],
        estado,
        notas: i % 2 === 0 ? 'Entrega en plaza de mercado de Popayán' : null,
        fecha_transaccion: fecha,
        calificado_por_comprador: estado === 'entregada',
        calificado_por_productor: estado === 'entregada',
        fecha_entrega_real: estado === 'entregada' ? fecha : null,
      };
    });
    const transacciones = await Transaccion.bulkCreate(transaccionesData);

    // Calificaciones para transacciones entregadas
    const entregadas = transacciones.filter(t => t.estado === 'entregada');
    for (const t of entregadas) {
      await Calificacion.create({
        transaccion_id: t.id,
        calificador_id: t.comprador_id,
        calificado_id: t.productor_id,
        tipo: 'comprador_a_productor',
        puntaje: Math.floor(Math.random() * 2) + 4,
        comentario: ['Excelente producto, muy fresco', 'Llegó en buen estado', 'Cantidad exacta, muy puntual'][Math.floor(Math.random() * 3)],
        aspectos: { calidad: Math.floor(Math.random()*2)+4, puntualidad: Math.floor(Math.random()*2)+4, cantidad_exacta: Math.floor(Math.random()*2)+4 },
      });
    }
    console.log(`✅ ${transacciones.length} transacciones y ${entregadas.length} calificaciones creadas`);

    console.log('\n🌱 ==========================================');
    console.log('   AGRO-CONECTA V2 — Datos de demo listos');
    console.log('==========================================');
    console.log('🔑 Credenciales:');
    console.log('   Admin:     admin@agroconecta.co / Admin2026!');
    console.log('   Productor: carlos.munoz@gmail.com / Productor2026!');
    console.log('   Comprador: compras@lavina.co / Comprador2026!');
    console.log('   Gestor:    pablo.gestor@gmail.com / Gestor2026!');
    console.log('==========================================\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error en seeder:', err.message);
    process.exit(1);
  }
}

seed();
