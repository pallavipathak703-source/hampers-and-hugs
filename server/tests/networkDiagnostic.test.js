const assert = require('assert');
const { EventEmitter } = require('events');
const {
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
} = require('../utils/networkDiagnostic');

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  headers: {},
  set(k, v) {
    this.headers[k] = v;
    return this;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const createMockReq = ({ token = '', ip = '127.0.0.1' } = {}) => ({
  ip,
  socket: { remoteAddress: ip },
  get(header) {
    return header.toLowerCase() === 'x-diagnostic-token' ? token : undefined;
  },
});

const run = async () => {
  // Verify configured constants match requirements
  assert.strictEqual(DNS_TIMEOUT_MS, 4000);
  assert.deepStrictEqual(DNS_RESOLVER_OPTIONS, { timeout: 2000, tries: 1 });
  assert.strictEqual(TLS_TIMEOUT_MS, 5000);
  assert.strictEqual(RATE_LIMIT_MAX_REQUESTS, 10);
  assert.strictEqual(RATE_LIMIT_GLOBAL_MAX_REQUESTS, 20);
  assert.strictEqual(MAX_RATE_LIMIT_ENTRIES, 256);

  // 1. sanitizeCode rejects unsafe strings containing URIs/credentials/spaces
  assert.strictEqual(sanitizeCode('ENOTFOUND'), 'ENOTFOUND');
  assert.strictEqual(sanitizeCode('MongoParseError'), 'MongoParseError');
  assert.strictEqual(sanitizeCode('ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR'), 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR');
  assert.strictEqual(sanitizeCode('mongodb://user:pass@host/db'), null);
  assert.strictEqual(sanitizeCode('bad code with spaces'), null);
  assert.strictEqual(sanitizeCode('a'.repeat(100)), null);
  assert.strictEqual(sanitizeCode(undefined), null);

  // 2. timingSafeTokenEquals handles missing, malformed, and different-length tokens safely
  assert.strictEqual(timingSafeTokenEquals('abc123', 'abc123'), true);
  assert.strictEqual(timingSafeTokenEquals('abc123', 'abc124'), false);
  assert.strictEqual(timingSafeTokenEquals('short', 'longer'), false);
  assert.strictEqual(timingSafeTokenEquals('', 'abc'), false);
  assert.strictEqual(timingSafeTokenEquals(null, 'abc'), false);
  assert.strictEqual(timingSafeTokenEquals(12345, 'abc'), false);

  // 3. inspectUriMetadata never leaks credentials or host strings
  const validNonSrv = `mongodb://secretUser:secretPass@${EXPECTED_SHARD_HOSTS.join(',')}/hampers_and_hugs?ssl=true&replicaSet=atlas-5c4b6j-shard-0&authSource=admin&retryWrites=true&w=majority`;
  const okMeta = inspectUriMetadata(validNonSrv);
  assert.strictEqual(okMeta.uriConfigured, true);
  assert.strictEqual(okMeta.isSrv, false);
  assert.strictEqual(okMeta.driverParseOk, true);
  assert.strictEqual(okMeta.hostCount, 3);
  assert.strictEqual(okMeta.hostsMatchExpected, true);
  assert.strictEqual(okMeta.replicaSetMatchesExpected, true);
  assert.strictEqual(okMeta.databaseNameMatchesExpected, true);
  const okStr = JSON.stringify(okMeta);
  assert(!okStr.includes('secretUser'));
  assert(!okStr.includes('secretPass'));
  assert(!okStr.includes('uv6vsgq'));

  const wrongHost = 'mongodb://u:p@typo-shard-00-00.example.net:27017/hampers_and_hugs?ssl=true&replicaSet=wrong';
  const wrongMeta = inspectUriMetadata(wrongHost);
  assert.strictEqual(wrongMeta.driverParseOk, true);
  assert.strictEqual(wrongMeta.hostsMatchExpected, false);
  assert.strictEqual(wrongMeta.replicaSetMatchesExpected, false);
  assert(!JSON.stringify(wrongMeta).includes('typo-shard'));
  assert(!JSON.stringify(wrongMeta).includes('example.net'));

  const validSrv = 'mongodb+srv://u:p@cluster0.uv6vsgq.mongodb.net/hampers_and_hugs?retryWrites=true&w=majority';
  const srvMeta = inspectUriMetadata(validSrv);
  assert.strictEqual(srvMeta.isSrv, true);
  assert.strictEqual(srvMeta.hostsMatchExpected, true);
  assert.strictEqual(srvMeta.databaseNameMatchesExpected, true);

  const quotedMeta = inspectUriMetadata(`"${validNonSrv}"`);
  assert.strictEqual(quotedMeta.driverParseOk, false);
  assert.strictEqual(quotedMeta.parseErrorName, 'MongoParseError');
  assert(!JSON.stringify(quotedMeta).includes('secretPass'));

  const missingMeta = inspectUriMetadata('');
  assert.strictEqual(missingMeta.uriConfigured, false);
  assert.strictEqual(missingMeta.driverParseOk, false);

  // 4. requireDiagnosticAuth fails closed when DIAGNOSTIC_TOKEN is unset
  const origToken = process.env.DIAGNOSTIC_TOKEN;
  delete process.env.DIAGNOSTIC_TOKEN;
  resetRateLimitStore();
  let nextCalled = false;
  let res = createMockRes();
  requireDiagnosticAuth(createMockReq({ token: 'anything' }), res, () => {
    nextCalled = true;
  });
  assert.strictEqual(nextCalled, false);
  assert.strictEqual(res.statusCode, 404);

  // Rejects wrong token with 403, accepts valid token
  process.env.DIAGNOSTIC_TOKEN = 'test-diag-token-value';
  resetRateLimitStore();
  res = createMockRes();
  requireDiagnosticAuth(createMockReq({ token: 'wrong-token' }), res, () => {
    nextCalled = true;
  });
  assert.strictEqual(nextCalled, false);
  assert.strictEqual(res.statusCode, 403);

  res = createMockRes();
  requireDiagnosticAuth(createMockReq({ token: 'test-diag-token-value' }), res, () => {
    nextCalled = true;
  });
  assert.strictEqual(nextCalled, true);

  // 5. Per-IP rate limit (10/min)
  resetRateLimitStore();
  for (let i = 0; i < 10; i++) {
    res = createMockRes();
    let passed = false;
    requireDiagnosticAuth(createMockReq({ token: 'test-diag-token-value', ip: '10.0.0.1' }), res, () => {
      passed = true;
    });
    assert.strictEqual(passed, true);
  }
  res = createMockRes();
  let passed11 = false;
  requireDiagnosticAuth(createMockReq({ token: 'test-diag-token-value', ip: '10.0.0.1' }), res, () => {
    passed11 = true;
  });
  assert.strictEqual(passed11, false);
  assert.strictEqual(res.statusCode, 429);

  // 6. Global rate limit (20/min across distinct IPs)
  resetRateLimitStore();
  for (let i = 0; i < 20; i++) {
    assert.strictEqual(checkRateLimit(`203.0.113.${i}`, 1000), true);
  }
  assert.strictEqual(checkRateLimit('203.0.113.200', 1000), false);
  // Resets after 1 minute window
  assert.strictEqual(checkRateLimit('203.0.113.200', 1000 + RATE_LIMIT_WINDOW_MS), true);

  // 7. Map size strictly bounded at 256 entries across rotating windows
  resetRateLimitStore();
  let now = 1000;
  for (let i = 0; i < 600; i++) {
    // Advance window every 15 requests so global limit resets while many IPs accumulate
    if (i > 0 && i % 15 === 0) now += 4000;
    if (i > 0 && i % 20 === 0) now += RATE_LIMIT_WINDOW_MS;
    checkRateLimit(`198.51.100.${i}`, now);
    assert(getRateLimitStoreSize() <= MAX_RATE_LIMIT_ENTRIES, 'rateLimitStore exceeded 256 entries');
  }
  // Also fill 300 distinct keys within same burst using alternating expired/active entries
  resetRateLimitStore();
  const t0 = 500000;
  for (let i = 0; i < 300; i++) {
    const windowOffset = Math.floor(i / 18) * (RATE_LIMIT_WINDOW_MS + 1);
    checkRateLimit(`192.0.2.${i}`, t0 + windowOffset);
    assert(getRateLimitStoreSize() <= MAX_RATE_LIMIT_ENTRIES, 'rateLimitStore exceeded cap during window rotation');
  }

  // Test strict eviction even when Map is seeded beyond window pressure (same active window check)
  resetRateLimitStore();
  for (let batch = 0; batch < 15; batch++) {
    const baseTime = 1000000 + batch * 1000;
    for (let j = 0; j < 20; j++) {
      checkRateLimit(`10.1.${batch}.${j}`, baseTime);
    }
    assert(getRateLimitStoreSize() <= MAX_RATE_LIMIT_ENTRIES);
  }

  if (origToken === undefined) delete process.env.DIAGNOSTIC_TOKEN;
  else process.env.DIAGNOSTIC_TOKEN = origToken;

  // 8. OS DNS timeout guard
  const osDnsTimeout = await checkOsDns('example.invalid', {
    timeoutMs: 30,
    lookupFn: () => new Promise(() => {}), // never resolves
  });
  assert.strictEqual(osDnsTimeout.ok, false);
  assert.strictEqual(osDnsTimeout.errorCode, 'ETIMEDOUT');

  // 9. Public DNS timeout guard + resolver options + cancel() invoked on timeout
  let capturedResolverOpts = null;
  let cancelCalls = 0;
  let serversSet = null;
  const pubDnsTimeout = await checkPublicDns('example.invalid', 'example.invalid', {
    timeoutMs: 30,
    createResolver: (resolverOpts) => {
      capturedResolverOpts = resolverOpts;
      return {
        setServers(servers) {
          serversSet = servers;
        },
        resolve4: () => new Promise(() => {}),
        resolveSrv: () => new Promise(() => {}),
        cancel() {
          cancelCalls += 1;
        },
      };
    },
  });
  assert.deepStrictEqual(capturedResolverOpts, { timeout: 2000, tries: 1 });
  assert.deepStrictEqual(serversSet, ['8.8.8.8', '1.1.1.1']);
  assert.strictEqual(pubDnsTimeout.aRecord.ok, false);
  assert.strictEqual(pubDnsTimeout.aRecord.errorCode, 'ETIMEDOUT');
  assert.strictEqual(pubDnsTimeout.srvRecord.ok, false);
  assert.strictEqual(pubDnsTimeout.srvRecord.errorCode, 'ETIMEDOUT');
  assert.strictEqual(cancelCalls, 2);

  // 10. TLS probe wall-clock timeout destroys socket
  let destroyedOnWallTimeout = 0;
  const tlsWallTimeout = await checkTlsHandshake('example.invalid', 27017, 30, {
    connectFn: () => {
      const sock = new EventEmitter();
      sock.destroy = () => {
        destroyedOnWallTimeout += 1;
      };
      return sock; // never connects, never emits timeout
    },
  });
  assert.strictEqual(tlsWallTimeout.ok, false);
  assert.strictEqual(tlsWallTimeout.authorized, false);
  assert.strictEqual(tlsWallTimeout.errorCode, 'ETIMEDOUT');
  assert.strictEqual(destroyedOnWallTimeout, 1);

  // 11. TLS probe destroys socket on success path
  let destroyedOnSuccess = 0;
  const tlsSuccess = await checkTlsHandshake('example.invalid', 27017, 1000, {
    connectFn: (_opts, onConnect) => {
      const sock = new EventEmitter();
      sock.authorized = true;
      sock.destroy = () => {
        destroyedOnSuccess += 1;
      };
      setImmediate(onConnect);
      return sock;
    },
  });
  assert.strictEqual(tlsSuccess.ok, true);
  assert.strictEqual(tlsSuccess.authorized, true);
  assert.strictEqual(tlsSuccess.errorCode, null);
  assert.strictEqual(destroyedOnSuccess, 1);

  // 12. TLS probe destroys socket on error path and sanitizes error code
  let destroyedOnError = 0;
  const tlsError = await checkTlsHandshake('example.invalid', 27017, 1000, {
    connectFn: () => {
      const sock = new EventEmitter();
      sock.destroy = () => {
        destroyedOnError += 1;
      };
      setImmediate(() => {
        const err = new Error('mongodb://secret:pass@host failed');
        err.code = 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR';
        sock.emit('error', err);
      });
      return sock;
    },
  });
  assert.strictEqual(tlsError.ok, false);
  assert.strictEqual(tlsError.errorCode, 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR');
  assert.strictEqual(destroyedOnError, 1);

  // 13. Real dns.promises.Resolver constructor accepts { timeout: 2000, tries: 1 }
  const realDns = require('dns').promises;
  const realResolver = new realDns.Resolver(DNS_RESOLVER_OPTIONS);
  assert.strictEqual(typeof realResolver.cancel, 'function');

  // 14. runNetworkDiagnostic returns only safe booleans/counts/codes
  const diag = await runNetworkDiagnostic({
    rawUri: validNonSrv,
    checkOsDns: async () => ({ ok: false, errorCode: 'ENOTFOUND' }),
    checkPublicDns: async () => ({
      aRecord: { ok: true, count: 1, errorCode: null },
      srvRecord: { ok: true, count: 3, errorCode: null },
    }),
    checkTlsHandshake: async () => ({ ok: false, authorized: false, errorCode: 'ETIMEDOUT' }),
  });
  assert.strictEqual(diag.temporaryDiagnostic, true);
  assert.strictEqual(diag.envCheck.hostsMatchExpected, true);
  assert.strictEqual(diag.osDns.ok, false);
  assert.strictEqual(diag.osDns.errorCode, 'ENOTFOUND');
  assert.strictEqual(diag.publicDns.aRecord.ok, true);
  assert.strictEqual(diag.publicDns.srvRecord.count, 3);
  assert.strictEqual(diag.tls.errorCode, 'ETIMEDOUT');
  const diagStr = JSON.stringify(diag);
  assert(!diagStr.includes('secretUser'));
  assert(!diagStr.includes('secretPass'));
  assert(!diagStr.includes('mongodb://'));
  assert(!diagStr.includes('uv6vsgq'));

  console.log('ALL_NETWORK_DIAGNOSTIC_TESTS_PASSED');
};

run().catch((err) => {
  console.error('TEST_FAILED:', err.message);
  process.exit(1);
});
