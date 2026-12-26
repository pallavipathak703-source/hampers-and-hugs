const dns = require('dns');
const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastErrorCategory = null;
let lastErrorName = null;
let lastErrorCode = null;
let dnsRetryAttempted = false;
let listenersAttached = false;

const sanitizeErrorToken = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const str = String(value).trim();
  return /^[A-Za-z0-9_.-]{1,64}$/.test(str) ? str : null;
};

const clearDbError = () => {
  lastErrorCategory = null;
  lastErrorName = null;
  lastErrorCode = null;
};

const recordDbError = (error) => {
  lastErrorCategory = classifyDbError(error);
  lastErrorName = sanitizeErrorToken(error?.name);
  lastErrorCode = sanitizeErrorToken(error?.code);
};

const classifyDbError = (error) => {
  const msg = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '').toUpperCase();
  if (!(process.env.MONGODB_URI || '').trim()) return 'MONGODB_URI_MISSING';
  if (msg.includes('authentication failed') || msg.includes('bad auth') || code === '18') {
    return 'AUTH_FAILED';
  }
  if (msg.includes('querysrv')) {
    if (msg.includes('enotfound') || code === 'ENOTFOUND') return 'QUERY_SRV_ENOTFOUND';
    if (msg.includes('econnrefused') || code === 'ECONNREFUSED') return 'QUERY_SRV_ECONNREFUSED';
    if (msg.includes('etimeout') || code === 'ETIMEOUT') return 'QUERY_SRV_TIMEOUT';
    return 'QUERY_SRV_ERROR';
  }
  if (msg.includes('querytxt')) return 'QUERY_TXT_ERROR';
  if (msg.includes('enotfound') || code === 'ENOTFOUND') return 'HOST_ENOTFOUND';
  if (msg.includes('econnrefused') || code === 'ECONNREFUSED') return 'TCP_ECONNREFUSED';
  if (msg.includes('ip') || msg.includes('whitelist') || msg.includes('ssl') || msg.includes('tlsv1')) {
    return 'NETWORK_ACCESS_OR_TLS_BLOCKED';
  }
  if (msg.includes('timed out') || msg.includes('serverselection')) {
    return 'SERVER_SELECTION_TIMEOUT';
  }
  return 'CONNECTION_ERROR';
};

const isSrvDnsError = (error) => {
  const msg = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '').toUpperCase();
  return (
    msg.includes('querysrv') ||
    msg.includes('querytxt') ||
    code === 'ECONNREFUSED' ||
    code === 'ENOTFOUND' ||
    code === 'ETIMEOUT'
  );
};

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    clearDbError();
  });
  mongoose.connection.on('error', (err) => {
    recordDbError(err);
    console.error(`MongoDB runtime error (${lastErrorCategory})`);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.');
  });
};

const connectDB = async () => {
  attachListeners();
  dnsRetryAttempted = false;

  const uri = (process.env.MONGODB_URI || '').trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && !uri) {
    lastErrorCategory = 'MONGODB_URI_MISSING';
    lastErrorName = null;
    lastErrorCode = null;
    console.error('MONGODB_URI is not configured in production environment.');
    return;
  }

  const targetUri = uri || 'mongodb://127.0.0.1:27017/hampers_and_hugs';
  const usesSrv = targetUri.startsWith('mongodb+srv://');
  const connectOptions = { serverSelectionTimeoutMS: 10000 };

  try {
    const conn = await mongoose.connect(targetUri, connectOptions);
    clearDbError();
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return;
  } catch (error) {
    if (usesSrv && isSrvDnsError(error)) {
      const initialCategory = classifyDbError(error);
      console.warn(`Initial Atlas SRV lookup failed (${initialCategory}); retrying with public DNS fallback...`);
      dnsRetryAttempted = true;
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        const conn = await mongoose.connect(targetUri, connectOptions);
        clearDbError();
        console.log(`MongoDB Connected via public DNS fallback: ${conn.connection.host}`);
        return;
      } catch (retryError) {
        recordDbError(retryError);
        console.error(`Error connecting to MongoDB after DNS fallback (${lastErrorCategory})`);
        console.warn('Server running, but MongoDB connection failed.');
        return;
      }
    }

    recordDbError(error);
    console.error(`Error connecting to MongoDB (${lastErrorCategory})`);
    console.warn('Server running, but MongoDB connection failed.');
  }
};

const getDbStatus = () => ({
  state: READY_STATES[mongoose.connection.readyState] || 'unknown',
  connected: mongoose.connection.readyState === 1,
  uriConfigured: Boolean((process.env.MONGODB_URI || '').trim()),
  usesAtlasSrv: Boolean((process.env.MONGODB_URI || '').trim().startsWith('mongodb+srv://')),
  dnsRetryAttempted,
  lastErrorCategory,
  lastErrorName,
  lastErrorCode,
});

module.exports = connectDB;
module.exports.getDbStatus = getDbStatus;
