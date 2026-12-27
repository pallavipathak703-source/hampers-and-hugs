const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { getDbStatus } = require('./config/db');
const {
  requireDiagnosticAuth,
  createNetworkDiagnosticHandler,
} = require('./utils/networkDiagnostic');
const errorHandler = require('./middleware/errorHandler');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust Render / reverse proxy headers so secure cookies work accurately in production
app.set('trust proxy', 1);

// Connect to MongoDB
connectDB();

// CORS configuration
const isProduction = process.env.NODE_ENV === 'production';

const normalizeOrigin = (value) => {
  if (!value || typeof value !== 'string') return null;
  try {
    const parsed = new URL(value.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
};

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const devOrigins = isProduction
  ? []
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5174', 'http://127.0.0.1:5174'];

const allowedOrigins = new Set([...envOrigins, ...devOrigins]);

if (isProduction && envOrigins.length === 0) {
  console.warn('⚠️ CLIENT_URL is not set (or invalid) in production; cross-origin browser requests will be blocked.');
}

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no Origin header (health checks, curl, server-to-server, mobile apps)
      if (!origin) return callback(null, true);

      const normalized = normalizeOrigin(origin);
      if (!normalized) return callback(null, false);

      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }

      // Allow any localhost/127.0.0.1 port during local development only
      if (!isProduction && (normalized.startsWith('http://localhost:') || normalized.startsWith('http://127.0.0.1:'))) {
        return callback(null, true);
      }

      // Safely deny disallowed origins without throwing a 500 error
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Setup-Token', 'X-Diagnostic-Token'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health Check (never exposes secrets or connection strings)
app.get('/api/health', (req, res) => {
  const database = getDbStatus();
  res.status(200).json({
    status: database.connected ? 'online' : 'degraded',
    timestamp: new Date().toISOString(),
    service: 'Hampers & Hugs API',
    tagline: 'A little hamper, a lot of hugs.',
    database,
  });
});

// Temporary protected read-only DNS/TLS diagnostic (remove after Atlas diagnosis)
app.get('/api/health/network', requireDiagnosticAuth, createNetworkDiagnosticHandler());

// Mount Routes
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/custom-requests', require('./routes/customRequestRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/payment', require('./routes/paymentRoutes'));
app.use('/api/settings', require('./routes/settingRoutes'));

// 404 Handler for undefined API routes
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.originalUrl}`,
    });
  }
  next();
});

// Central Error Handler
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`🌸 Hampers & Hugs Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`🔗 Local API: http://localhost:${PORT}/api/health`);
});

module.exports = app;
