// TODO: [01] Objetivo definido: sistema de gestión para el taller Atelier Brynovan
// TODO: [05] Backend en Node.js con Express 5 y MySQL
// TODO [Punto 5] Backend en NodeJS: Express 5 monta las rutas de /api.
require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swagger = require('./swagger');
const { probarConexion } = require('./config/bd');
const productoRutas = require('./rutas/productoRutas');
const inventarioRutas = require('./rutas/inventarioRutas');
const facturaRutas = require('./rutas/facturaRutas');
const authRutas = require('./rutas/authRutas');
const recuperacionRutas = require('./rutas/recuperacionRutas');
const estadisticaRutas = require('./rutas/estadisticaRutas');

const PUERTO = Number(process.env.PORT || 3000);

const app = express();
app.set('trust proxy', 1);

// CORS: en .env podés restringir los orígenes (separados por coma)
const origenesCors = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: origenesCors.includes('*') ? '*' : origenesCors,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.use(express.json());

// Estado de la API y de la conexión a la base
app.get('/api/health', async (req, res) => {
  try {
    const info = await probarConexion();
    res.json({
      status: 'ok',
      db: 'conectada',
      version: info.version,
      base: info.bd,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({ status: 'error', db: 'sin conexión', detalle: error.message });
  }
});

app.use('/api/productos', productoRutas);
app.use('/api/inventario', inventarioRutas);
app.use('/api/facturas', facturaRutas);
app.use('/api/auth', authRutas);
app.use('/api/auth', recuperacionRutas);
app.use('/api/estadisticas', estadisticaRutas);

// Documentación interactiva de la API
app.get('/api/docs.json', (req, res) => res.json(swagger));
app.use('/api/docs', ...swaggerUi.serve, swaggerUi.setup(swagger, {
  customSiteTitle: 'Atelier Brynovan API',
}));

const frontendDist = path.join(__dirname, 'frontend', 'dist');
const frontendIndex = path.join(frontendDist, 'index.html');

// TODO: [17] Configuración para servir el frontend compilado en despliegue gratuito (Render)
if (fs.existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(frontendIndex);
    }
    next();
  });
} else {
  // Raíz: ayuda rápida con los endpoints disponibles
  app.get('/', (req, res) => {
    res.json({
      api: 'Atelier Brynovan',
      mensaje: 'Usá una de las rutas de /api',
      endpoints: {
        health: 'GET /api/health',
        productos: [
          'GET /api/productos',
          'POST /api/productos',
          'GET /api/productos/:id',
          'PUT /api/productos/:id',
          'DELETE /api/productos/:id',
        ],
        inventario: [
          'GET /api/productos/:id/inventario',
          'POST /api/productos/:id/inventario',
          'GET /api/inventario/alertas',
        ],
        facturas: [
          'GET /api/facturas',
          'POST /api/facturas',
          'GET /api/facturas/:id',
          'PUT /api/facturas/:id/anular',
        ],
        auth: [
          'GET /api/auth/captcha',
          'POST /api/auth/registro (solo si no hay usuarios)',
          'POST /api/auth/login',
          'POST /api/auth/logout',
          'GET /api/auth/me',
          'PUT /api/auth/email',
          'PUT /api/auth/password',
          'GET /api/auth/logs (solo admin)',
          'POST /api/auth/olvidar',
          'POST /api/auth/restablecer',
        ],
        documentacion: 'GET /api/docs',
        estadisticas: [
          'GET /api/estadisticas/ventas?desde=YYYY-MM-DD&hasta=YYYY-MM-DD&agrupacion=dia|mes',
        ],
      },
    });
  });
}

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((error, req, res, next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' });
  }
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

(async () => {
  if (!process.env.JWT_SECRET) {
    console.warn('Aviso: falta JWT_SECRET en .env; el login no va a funcionar.');
  }

  try {
    const info = await probarConexion();
    console.log(`Base conectada -> MariaDB ${info.version} / "${info.bd}"`);
  } catch (error) {
    console.warn(
      `Aviso: no se pudo conectar a la base (${error.message}). ` +
        'El servidor arranca igual; revisá que MySQL esté encendido en XAMPP.'
    );
  }

  app.listen(PUERTO, () => {
    console.log(`TiendaPO API escuchando en http://localhost:${PUERTO}`);
  });
})();
