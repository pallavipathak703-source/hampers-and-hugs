const crypto = require('crypto');
const dns = require('dns').promises;
const tls = require('tls');
const { parseOptions } = require('mongodb/lib/connection_string');
const ConnectionString = require('mongodb-connection-string-url').default;

// TEMPORARY READ-ONLY DIAGNOSTIC MODULE — remove after MongoDB Atlas diagnosis is complete.

const EXPECTED_SRV_HOST = 'cluster0.uv6vsgq.mongodb.net';
const EXPECTED_SHARD_HOSTS = [
  'ac-qhhlfjf-shard-00-00.uv6vsgq.mongodb.net:27017',
  'ac-qhhlfjf-shard-00-01.uv6vsgq.mongodb.net:27017',
  'ac-qhhlfjf-shard-00-02.uv6vsgq.mongodb.net:27017',
];
const EXPECTED_REPLICA_SET = 'atlas-5c4b6j-shard-0';
const EXPECTED_DB_PATH = '/hampers_and_hugs';
const PRIMARY_TEST_HOST = 'ac-qhhlfjf-shard-00-00.uv6vsgq.mongodb.net';
const MONGO_PORT = 27017;

const DNS_TIMEOUT_MS = 4000;
const DNS_RESOLVER_OPTIONS = { timeout: 2000, tries: 1 };
const TLS_TIMEOUT_MS = 5000;

const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_GLOBAL_MAX_REQUESTS = 20;
const MAX_RATE_LIMIT_ENTRIES = 256;

const rateLimitStore = new Map();
const globalRateLimitState = { windowStart: 0, count: 0 };

const sanitizeCode = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const str = String(value).trim();
  return /^[A-Za-z0-9_.-]{1,64}$/.test(str) ? str : null;
};

const timingSafeTokenEquals = (provided, expected) => {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
};

const checkGlobalRateLimit = (now = Date.now()) => {
  if (now - globalRateLimitState.windowStart >= RATE_LIMIT_WINDOW_MS) {
    globalRateLimitState.windowStart = now;
    globalRateLimitState.count = 1;
    return true;
  }
  if (globalRateLimitState.count >= RATE_LIMIT_GLOBAL_MAX_REQUESTS) {
    return false;
  }
  globalRateLimitState.count += 1;
  return true;
};

const pruneExpiredRateLimitEntries = (now = Date.now()) => {
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
      rateLimitStore.delete(key);
    }
  }
};

const checkRateLimit = (key, now = Date.now()) => {
  if (!checkGlobalRateLimit(now)) {
    return false;
  }

  const bucketKey = String(key || 'unknown');
  const existing = rateLimitStore.get(bucketKey);

  if (existing && now - existing.windowStart < RATE_LIMIT_WINDOW_MS) {
    if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
      return false;
    }
    existing.count += 1;
    return true;
  }

  if (existing) {
    rateLimitStore.delete(bucketKey);
  }

  if (rateLimitStore.size >= MAX_RATE_LIMIT_ENTRIES) {
    pruneExpiredRateLimitEntries(now);
  }

  while (rateLimitStore.size >= MAX_RATE_LIMIT_ENTRIES) {
    const oldestKey = rateLimitStore.keys().next().value;
    rateLimitStore.delete(oldestKey);
  }

  rateLimitStore.set(bucketKey, { windowStart: now, count: 1 });
  return true;
};

const resetRateLimitStore = () => {
  rateLimitStore.clear();
  globalRateLimitState.windowStart = 0;
  globalRateLimitState.count = 0;
};

const getRateLimitStoreSize = () => rateLimitStore.size;

const withTimeout = async (promise, timeoutMs, onTimeout) => {
  let timerId = null;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      if (typeof onTimeout === 'function') {
        try {
          onTimeout();
        } catch {
          // Ignore cleanup errors on timeout
        }
      }
      const err = new Error('Operation timed out');
      err.code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
};

const inspectUriMetadata = (rawUri) => {
  const uri = typeof rawUri === 'string' ? rawUri.trim() : '';
  if (!uri) {
    return {
      uriConfigured: false,
      isSrv: null,
      driverParseOk: false,
      parseErrorName: null,
      hostCount: null,
      hostsMatchExpected: false,
      replicaSetMatchesExpected: null,
      databaseNameMatchesExpected: null,
    };
  }

  let isSrv = uri.startsWith('mongodb+srv://');
  try {
    const cs = new ConnectionString(uri);
    parseOptions(uri, { serverSelectionTimeoutMS: 10000 });
    isSrv = cs.isSRV;
    const normalizedHosts = cs.hosts.map((h) => h.toLowerCase()).sort();
    const expectedSorted = [...EXPECTED_SHARD_HOSTS].sort();
    const hostsMatchExpected = cs.isSRV
      ? normalizedHosts.length === 1 && normalizedHosts[0] === EXPECTED_SRV_HOST
      : normalizedHosts.length === expectedSorted.length &&
        normalizedHosts.every((host, idx) => host === expectedSorted[idx]);

    return {
      uriConfigured: true,
      isSrv,
      driverParseOk: true,
      parseErrorName: null,
      hostCount: cs.hosts.length,
      hostsMatchExpected,
      replicaSetMatchesExpected: cs.isSRV
        ? null
        : cs.searchParams.get('replicaSet') === EXPECTED_REPLICA_SET,
      databaseNameMatchesExpected: cs.pathname === EXPECTED_DB_PATH,
    };
  } catch (err) {
    return {
      uriConfigured: true,
      isSrv,
      driverParseOk: false,
      parseErrorName: sanitizeCode(err?.name),
      hostCount: null,
      hostsMatchExpected: false,
      replicaSetMatchesExpected: null,
      databaseNameMatchesExpected: null,
    };
  }
};

const checkOsDns = async (host = PRIMARY_TEST_HOST, opts = {}) => {
  const lookupFn = opts.lookupFn || ((h) => dns.lookup(h));
  const timeoutMs = opts.timeoutMs ?? DNS_TIMEOUT_MS;
  try {
    await withTimeout(lookupFn(host), timeoutMs);
    return { ok: true, errorCode: null };
  } catch (err) {
    return { ok: false, errorCode: sanitizeCode(err?.code || err?.name) };
  }
};

const checkPublicDns = async (host = PRIMARY_TEST_HOST, srvHost = EXPECTED_SRV_HOST, opts = {}) => {
  const timeoutMs = opts.timeoutMs ?? DNS_TIMEOUT_MS;
  const createResolver =
    opts.createResolver || ((resolverOpts) => new dns.Resolver(resolverOpts));

  const resolver = createResolver(DNS_RESOLVER_OPTIONS);
  if (typeof resolver.setServers === 'function') {
    resolver.setServers(['8.8.8.8', '1.1.1.1']);
  }

  const cancelPending = () => {
    if (typeof resolver.cancel === 'function') {
      resolver.cancel();
    }
  };

  let aRecord;
  try {
    const addresses = await withTimeout(
      resolver.resolve4(host),
      timeoutMs,
      cancelPending
    );
    aRecord = { ok: addresses.length > 0, count: addresses.length, errorCode: null };
  } catch (err) {
    aRecord = { ok: false, count: 0, errorCode: sanitizeCode(err?.code || err?.name) };
  }

  let srvRecord;
  try {
    const records = await withTimeout(
      resolver.resolveSrv(`_mongodb._tcp.${srvHost}`),
      timeoutMs,
      cancelPending
    );
    srvRecord = { ok: records.length > 0, count: records.length, errorCode: null };
  } catch (err) {
    srvRecord = { ok: false, count: 0, errorCode: sanitizeCode(err?.code || err?.name) };
  }

  return { aRecord, srvRecord };
};

const checkTlsHandshake = (
  host = PRIMARY_TEST_HOST,
  port = MONGO_PORT,
  timeoutMs = TLS_TIMEOUT_MS,
  opts = {}
) =>
  new Promise((resolve) => {
    const connectFn = opts.connectFn || tls.connect;
    let settled = false;
    let socket = null;
    let wallClockTimer = null;

    const cleanupSocket = () => {
      if (socket && typeof socket.destroy === 'function') {
        try {
          socket.destroy();
        } catch {
          // Ignore destroy errors during cleanup
        }
      }
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (wallClockTimer !== null) {
        clearTimeout(wallClockTimer);
        wallClockTimer = null;
      }
      cleanupSocket();
      resolve(result);
    };

    wallClockTimer = setTimeout(() => {
      finish({ ok: false, authorized: false, errorCode: 'ETIMEDOUT' });
    }, timeoutMs);

    try {
      socket = connectFn(
        { host, port, servername: host, timeout: timeoutMs },
        () => {
          const authorized = Boolean(socket?.authorized);
          finish({ ok: true, authorized, errorCode: null });
        }
      );

      if (socket && typeof socket.on === 'function') {
        socket.on('error', (err) => {
          finish({
            ok: false,
            authorized: false,
            errorCode: sanitizeCode(err?.code || err?.name),
          });
        });

        socket.on('timeout', () => {
          finish({ ok: false, authorized: false, errorCode: 'ETIMEDOUT' });
        });
      }
    } catch (err) {
      finish({
        ok: false,
        authorized: false,
        errorCode: sanitizeCode(err?.code || err?.name),
      });
    }
  });

const runNetworkDiagnostic = async (deps = {}) => {
  const uri = deps.rawUri !== undefined ? deps.rawUri : process.env.MONGODB_URI;
  const doOsDns = deps.checkOsDns || checkOsDns;
  const doPublicDns = deps.checkPublicDns || checkPublicDns;
  const doTls = deps.checkTlsHandshake || checkTlsHandshake;

  const envCheck = inspectUriMetadata(uri);
  const [osDns, publicDns, tlsResult] = await Promise.all([
    doOsDns(),
    doPublicDns(),
    doTls(),
  ]);

  return {
    temporaryDiagnostic: true,
    timestamp: new Date().toISOString(),
    envCheck,
    osDns,
    publicDns,
    tls: tlsResult,
  };
};

const requireDiagnosticAuth = (req, res, next) => {
  const configuredToken = (process.env.DIAGNOSTIC_TOKEN || '').trim();
  if (!configuredToken) {
    // Fail closed when DIAGNOSTIC_TOKEN is not configured in environment
    return res.status(404).json({ success: false, message: 'Not found' });
  }

  const clientKey = req.ip || req.socket?.remoteAddress || 'unknown';
  if (!checkRateLimit(clientKey)) {
    return res.status(429).json({ success: false, message: 'Too many requests' });
  }

  const providedToken = String(req.get('x-diagnostic-token') || '').trim();
  if (!timingSafeTokenEquals(providedToken, configuredToken)) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }

  next();
};

const createNetworkDiagnosticHandler = (deps = {}) => async (req, res) => {
  const result = await runNetworkDiagnostic(deps);
  res.set('Cache-Control', 'no-store');
  return res.status(200).json(result);
};

module.exports = {
  EXPECTED_SRV_HOST,
  EXPECTED_SHARD_HOSTS,
  DNS_TIMEOUT_MS,
  DNS_RESOLVER_OPTIONS,
  TLS_TIMEOUT_MS,
  RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_GLOBAL_MAX_REQUESTS,
  MAX_RATE_LIMIT_ENTRIES,
  sanitizeCode,
  timingSafeTokenEquals,
  checkRateLimit,
  resetRateLimitStore,
  getRateLimitStoreSize,
  inspectUriMetadata,
  checkOsDns,
  checkPublicDns,
  checkTlsHandshake,
  runNetworkDiagnostic,
  requireDiagnosticAuth,
  createNetworkDiagnosticHandler,
};
