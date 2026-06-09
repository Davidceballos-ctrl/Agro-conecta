# 🌱 Agro-Conecta

**Plataforma digital B2B para el Departamento del Cauca, Colombia**

Agro-Conecta conecta directamente a productores agrícolas rurales del Cauca con compradores institucionales (restaurantes, hoteles, hospitales, distribuidores), eliminando la intermediación excesiva que reduce la rentabilidad del productor entre un 30% y 50%.

Desarrollado en el marco del **Contrato Nº 001-2026**, patrocinado por la **Universidad del Cauca**, con operación en plazas de mercado de Popayán y zonas rurales del Cauca.

---

## Capturas de pantalla

| Vista | Descripción |
|---|---|
| **Landing** | Página pública con hero, estadísticas y testimonios de productores del Cauca |
| **Login** | Acceso rápido con cuentas demo de admin, productor y comprador |
| **Dashboard Productor** | Mis ofertas activas, ingresos del mes, acceso rápido a publicar y consultar precios |
| **Publicar Oferta** | Selector visual de producto (iconos grandes), campo de precio con comparador IA |
| **Motor de Precios IA** | Precio sugerido, tendencia (↑↓→), rango de mercado, gráficas Recharts |
| **Mercado** | Grid de ofertas con filtros por categoría, municipio y precio |
| **Detalle de Oferta** | Fotos, info del productor, historial de precios en gráfica |
| **Panel Admin** | KPIs en tiempo real, reporte de mercado, gestión de usuarios con CSV |

---

## Requisitos previos

- Node.js 20+
- npm 9+
- Docker + docker-compose (opcional)

---

## Instalación rápida (desarrollo)

```bash
# 1. Backend — instalar dependencias y poblar BD con datos del Cauca
cd backend && npm install && node src/seeders/demo.seeder.js

# 2. Iniciar backend (puerto 3001)
npm start

# 3. Frontend (en otra terminal)
cd ../frontend && npm install && npm run dev
```

La app estará disponible en **http://localhost:5173**

---

## Credenciales demo

| Rol | Correo | Contraseña |
|---|---|---|
| 🔧 Administrador | `admin@agroconecta.co` | `Admin2026!` |
| 🌱 Productor | `carlos.munoz@gmail.com` | `Productor2026!` |
| 🏢 Comprador | `compras@lavina.co` | `Comprador2026!` |

---

## Variables de entorno

Ver [`backend/.env.example`](backend/.env.example) para la lista completa.

Variables principales:

```env
PORT=3001
JWT_SECRET=agro_conecta_secret_key_2026_cauca
JWT_EXPIRES_IN=1h
DATABASE_URL=./database.sqlite
FRONTEND_URL=http://localhost:5173
```

---

## Arquitectura técnica

```
┌─────────────────────────────────────────────────┐
│                  CLIENTE                        │
│  React 18 + Vite · Tailwind CSS · React Router  │
│  Recharts (gráficas) · Lucide (iconos)          │
│  Leaflet.js (mapa) · PWA offline-capable        │
└────────────────────┬────────────────────────────┘
                     │ HTTP/REST (Axios)
┌────────────────────▼────────────────────────────┐
│                  BACKEND API                    │
│  Node.js 20 + Express · JWT Auth · Multer       │
│  Helmet (seguridad) · CORS · Express-validator  │
│  Motor IA: Regresión ponderada de precios       │
└────────────────────┬────────────────────────────┘
                     │ Sequelize ORM
┌────────────────────▼────────────────────────────┐
│              BASE DE DATOS                      │
│  SQLite (desarrollo) → PostgreSQL/Amazon RDS    │
│  Tablas: Usuarios · Productos_Cauca            │
│          Ofertas · Transacciones               │
└─────────────────────────────────────────────────┘
```

---

## Docker (producción local)

```bash
docker-compose up --build
```

- Frontend → http://localhost:5173
- Backend → http://localhost:3001

---

## Guía de migración a AWS

| Componente | Local | AWS |
|---|---|---|
| Base de datos | SQLite | Amazon RDS (PostgreSQL 15) |
| Fotos de productos | `/uploads` local | Amazon S3 + CloudFront |
| API | `node src/app.js` | AWS EC2 o Lambda (con API Gateway) |
| Frontend | Vite dev server | S3 Static Hosting + CloudFront |
| Variables de entorno | `.env` | AWS Systems Manager Parameter Store |

Pasos:
1. Crear RDS PostgreSQL, cambiar `dialect: 'sqlite'` por `'postgres'` en `config/database.js`
2. Configurar bucket S3 y reemplazar `multer` por `multer-s3`
3. Crear instancia EC2, clonar repo, correr con PM2
4. Build del frontend (`npm run build`) y subir `dist/` a S3 con CloudFront

---

## Equipo del proyecto

| Nombre | Rol |
|---|---|
| Luis Adrián Orozco Pizo | Gerente de Proyecto |
| Daniel David Yanguas Soto | Backend / Base de datos / IA |
| Brayan David Ceballos Córdoba | Frontend / Móvil |
| Angel Esteban Gómez Quintero | QA / Infraestructura |

**Universidad del Cauca · Gerencia de Proyectos 2026**  
Contrato Nº 001-2026 · Popayán, Cauca, Colombia

---

*Presupuesto aprobado: USD $73,580 · MVP deadline: 1 de junio de 2026*
