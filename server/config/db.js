const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastErrorCategory = null;
let listenersAttached = false;

const classifyDbError = (error) => {
  const msg = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '');
  if (!process.env.MONGODB_URI) return 'MONGODB_URI_MISSING';
  if (msg.includes('authentication failed') || msg.includes('bad auth') || code === '18') {
    return 'AUTH_FAILED';
  }
  if (msg.includes('querysrv') || msg.includes('enotfound') || msg.includes('econnrefused')) {
    return 'DNS_OR_SRV_ERROR';
  }
  if (msg.includes('ip') || msg.includes('whitelist') || msg.includes('ssl') || msg.includes('tlsv1')) {
    return 'NETWORK_ACCESS_OR_TLS_BLOCKED';
  }
  if (msg.includes('timed out') || msg.includes('serverselection')) {
    return 'SERVER_SELECTION_TIMEOUT';
  }
  return 'CONNECTION_ERROR';
};

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    lastErrorCategory = null;
  });
  mongoose.connection.on('error', (err) => {
    lastErrorCategory = classifyDbError(err);
    console.error(`MongoDB runtime error (${lastErrorCategory})`);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });
};

const connectDB = async () => {
  attachListeners();

  const uri = (process.env.MONGODB_URI || '').trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && !uri) {
    lastErrorCategory = 'MONGODB_URI_MISSING';
    console.error('MONGODB_URI is not configured in production environment.');
    return;
  }

  const targetUri = uri || 'mongodb://127.0.0.1:27017/hampers_and_hugs';

  try {
    const conn = await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 10000,
    });
    lastErrorCategory = null;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    lastErrorCategory = classifyDbError(error);
    console.error(`Error connecting to MongoDB (${lastErrorCategory})`);
    console.warn('Server running, but MongoDB connection failed.');
  }
};

const getDbStatus = () => ({
  state: READY_STATES[mongoose.connection.readyState] || 'unknown',
  connected: mongoose.connection.readyState === 1,
  uriConfigured: Boolean((process.env.MONGODB_URI || '').trim()),
  usesAtlasSrv: Boolean((process.env.MONGODB_URI || '').trim().startsWith('mongodb+srv://')),
  lastErrorCategory,
});

module.exports = connectDB;
module.exports.getDbStatus = getDbStatus;
