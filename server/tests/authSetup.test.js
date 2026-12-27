const assert = require('assert');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const {
  createAuthHandlers,
  timingSafeTokenEquals,
  resetSetupRateLimit,
  SETUP_LOCK_KEY,
  SETUP_RATE_MAX_PER_IP,
} = require('../controllers/authController');

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  headers: {},
  cookies: {},
  clearedCookies: {},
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
  cookie(name, val, opts) {
    this.cookies[name] = { val, opts };
    return this;
  },
  clearCookie(name, opts) {
    this.clearedCookies[name] = opts;
    return this;
  },
});

const createMockReq = ({ body = {}, headers = {}, ip = '127.0.0.1', query = {}, admin = null } = {}) => ({
  body,
  query,
  ip,
  admin,
  socket: { remoteAddress: ip },
  get(header) {
    const key = Object.keys(headers).find((h) => h.toLowerCase() === header.toLowerCase());
    return key ? headers[key] : undefined;
  },
});

// Lightweight in-memory Admin store that uses the REAL Mongoose pre-save bcryptjs hook
const createFakeAdminModel = (initialAdmins = []) => {
  const docs = initialAdmins.map((a) => ({ ...a }));

  const matches = (doc, query) => {
    if (query.$or) return query.$or.some((sub) => matches(doc, sub));
    return Object.entries(query).every(([k, v]) => doc[k] === v);
  };

  return {
    _docs: docs,
    findOne(query) {
      const found = docs.find((d) => matches(d, query)) || null;
      const result = found
        ? {
            ...found,
            comparePassword: (cand) => bcrypt.compare(cand, found.password),
            async save() {
              const target = docs.find((d) => d._id === found._id);
              if (target) target.lastLogin = this.lastLogin;
              return this;
            },
          }
        : null;
      return Object.assign(Promise.resolve(result), {
        lean: async () => (found ? { ...found } : null),
      });
    },
    async create(payload) {
      if (docs.some((d) => d.username === payload.username || d.email === payload.email)) {
        const err = new Error('Duplicate key');
        err.code = 11000;
        throw err;
      }
      // Run real Admin schema validation + bcryptjs pre-save hashing
      const realDoc = new Admin(payload);
      await realDoc.validate();
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(payload.password, salt);
      const saved = {
        _id: realDoc._id,
        username: realDoc.username,
        email: realDoc.email,
        password: hashedPassword,
        role: realDoc.role,
        lastLogin: null,
      };
      docs.push(saved);
      return saved;
    },
  };
};

const createFakeLockModel = ({ failInitTimes = 0 } = {}) => {
  const locks = [];
  let initCalls = 0;
  let remainingInitFailures = failInitTimes;
  const callOrder = [];
  return {
    _locks: locks,
    _callOrder: callOrder,
    get _initCalls() {
      return initCalls;
    },
    async init() {
      initCalls += 1;
      callOrder.push('init');
      if (remainingInitFailures > 0) {
        remainingInitFailures -= 1;
        throw new Error('Transient index init failure');
      }
    },
    findOne(query) {
      callOrder.push('findOne');
      const found = locks.find((l) => l.lockKey === query.lockKey) || null;
      return Object.assign(Promise.resolve(found), {
        lean: async () => (found ? { ...found } : null),
      });
    },
    async create(payload) {
      callOrder.push('create');
      if (locks.some((l) => l.lockKey === payload.lockKey)) {
        const err = new Error('Duplicate lock');
        err.code = 11000;
        throw err;
      }
      const doc = { ...payload };
      locks.push(doc);
      return doc;
    },
    async updateOne(query, update) {
      const found = locks.find((l) => l.lockKey === query.lockKey);
      if (found && update.$set) Object.assign(found, update.$set);
    },
    async deleteOne(query) {
      const idx = locks.findIndex((l) => l.lockKey === query.lockKey);
      if (idx >= 0) locks.splice(idx, 1);
    },
  };
};

const run = async () => {
  const SETUP_TOKEN = 'unit-test-only-one-time-token-9f8e7d6c';
  const JWT_SECRET = 'unit-test-only-jwt-secret-1234567890';

  // 1. Timing-safe comparison edge cases
  assert.strictEqual(timingSafeTokenEquals(SETUP_TOKEN, SETUP_TOKEN), true);
  assert.strictEqual(timingSafeTokenEquals(SETUP_TOKEN, SETUP_TOKEN + 'x'), false);
  assert.strictEqual(timingSafeTokenEquals('', SETUP_TOKEN), false);
  assert.strictEqual(timingSafeTokenEquals(null, SETUP_TOKEN), false);
  assert.strictEqual(timingSafeTokenEquals(12345, SETUP_TOKEN), false);

  // 2. Fail closed when ADMIN_SETUP_TOKEN is missing/empty
  {
    resetSetupRateLimit();
    const fakeAdmin = createFakeAdminModel();
    const fakeLock = createFakeLockModel();
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: fakeLock,
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: '' },
    });

    const statusRes = createMockRes();
    await handlers.getSetupStatus(createMockReq(), statusRes);
    assert.strictEqual(statusRes.statusCode, 200);
    assert.deepStrictEqual(statusRes.body, { enabled: false });
    assert.strictEqual(statusRes.headers['Cache-Control'], 'no-store');

    const setupRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        body: { username: 'newadmin', email: 'new@example.com', password: 'StrongPassword#2026' },
      }),
      setupRes,
      (e) => { throw e; }
    );
    assert.strictEqual(setupRes.statusCode, 404);
    assert.strictEqual(fakeAdmin._docs.length, 0);
  }

  // 3. Reject missing/wrong header token and ignore query-string token
  {
    resetSetupRateLimit();
    const fakeAdmin = createFakeAdminModel();
    const fakeLock = createFakeLockModel();
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: fakeLock,
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });

    const missingRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        query: { token: SETUP_TOKEN },
        body: { username: 'newadmin', email: 'new@example.com', password: 'StrongPassword#2026' },
      }),
      missingRes,
      (e) => { throw e; }
    );
    assert.strictEqual(missingRes.statusCode, 403);

    const wrongRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        headers: { 'x-setup-token': 'wrong-token' },
        body: { username: 'newadmin', email: 'new@example.com', password: 'StrongPassword#2026' },
      }),
      wrongRes,
      (e) => { throw e; }
    );
    assert.strictEqual(wrongRes.statusCode, 403);
    assert.strictEqual(fakeAdmin._docs.length, 0);
  }

  // 4. Rate limit blocks repeated attempts per IP
  {
    resetSetupRateLimit();
    const handlers = createAuthHandlers({
      Admin: createFakeAdminModel(),
      AdminSetupLock: createFakeLockModel(),
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });
    for (let i = 0; i < SETUP_RATE_MAX_PER_IP; i += 1) {
      const r = createMockRes();
      await handlers.setupAdmin(createMockReq({ ip: '10.0.0.9', headers: { 'x-setup-token': 'bad' } }), r, (e) => { throw e; });
      assert.strictEqual(r.statusCode, 403);
    }
    const blocked = createMockRes();
    await handlers.setupAdmin(createMockReq({ ip: '10.0.0.9', headers: { 'x-setup-token': SETUP_TOKEN } }), blocked, (e) => { throw e; });
    assert.strictEqual(blocked.statusCode, 429);
  }

  // 5. Validation rejects weak passwords, invalid usernames/emails, and object injection
  {
    resetSetupRateLimit();
    const handlers = createAuthHandlers({
      Admin: createFakeAdminModel(),
      AdminSetupLock: createFakeLockModel(),
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });

    const badCases = [
      { username: 'ab', email: 'ok@example.com', password: 'StrongPassword#2026' },
      { username: 'bad user!', email: 'ok@example.com', password: 'StrongPassword#2026' },
      { username: 'valid_user', email: 'not-an-email', password: 'StrongPassword#2026' },
      { username: 'valid_user', email: 'ok@example.com', password: 'short' },
      { username: { $ne: null }, email: 'ok@example.com', password: 'StrongPassword#2026' },
    ];
    for (const payload of badCases) {
      resetSetupRateLimit();
      const res = createMockRes();
      await handlers.setupAdmin(
        createMockReq({ headers: { 'x-setup-token': SETUP_TOKEN }, body: payload }),
        res,
        (e) => { throw e; }
      );
      assert.strictEqual(res.statusCode, 400);
    }
  }

  // 6. Duplicate username/email returns 409, preserves existing admin, and does NOT burn lock
  {
    resetSetupRateLimit();
    const existingPasswordHash = await bcrypt.hash('ExistingAdmin#2026', 10);
    const fakeAdmin = createFakeAdminModel([
      {
        _id: 'existing-id-1',
        username: 'oldadmin',
        email: 'old@hampersandhugs.com',
        password: existingPasswordHash,
        role: 'superadmin',
      },
    ]);
    const fakeLock = createFakeLockModel();
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: fakeLock,
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });

    const dupRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        headers: { 'x-setup-token': SETUP_TOKEN },
        body: { username: 'oldadmin', email: 'brandnew@example.com', password: 'StrongPassword#2026' },
      }),
      dupRes,
      (e) => { throw e; }
    );
    assert.strictEqual(dupRes.statusCode, 409);
    assert.strictEqual(fakeLock._locks.length, 0);
    assert.strictEqual(fakeAdmin._docs.length, 1);
    assert.strictEqual(fakeAdmin._docs[0].password, existingPasswordHash);
  }

  // 7. Successful creation hashes password, preserves existing admin, sets superadmin, locks setup, and enables login
  {
    resetSetupRateLimit();
    const existingHash = await bcrypt.hash('ExistingAdmin#2026', 10);
    const fakeAdmin = createFakeAdminModel([
      {
        _id: 'existing-id-1',
        username: 'oldadmin',
        email: 'old@hampersandhugs.com',
        password: existingHash,
        role: 'superadmin',
      },
    ]);
    const fakeLock = createFakeLockModel();
    const prodCookieOpts = () => ({ httpOnly: true, secure: true, sameSite: 'none', path: '/' });
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: fakeLock,
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
      getCookieOptions: prodCookieOpts,
    });

    // Status enabled before setup
    const beforeStatus = createMockRes();
    await handlers.getSetupStatus(createMockReq(), beforeStatus);
    assert.deepStrictEqual(beforeStatus.body, { enabled: true });

    const rawPassword = 'BrandNewStrong#Password2026';
    const createRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        headers: { 'x-setup-token': SETUP_TOKEN },
        body: { username: 'Pallavi_Owner', email: 'Owner@Example.com', password: rawPassword },
      }),
      createRes,
      (e) => { throw e; }
    );
    assert.strictEqual(createRes.statusCode, 201);
    assert.strictEqual(createRes.body.success, true);
    assert.strictEqual(createRes.body.admin.username, 'pallavi_owner');
    assert.strictEqual(createRes.body.admin.email, 'owner@example.com');
    assert.strictEqual(createRes.body.admin.role, 'superadmin');
    // Never leak password hash or setup token in response
    const serialized = JSON.stringify(createRes.body);
    assert.ok(!serialized.includes(rawPassword));
    assert.ok(!serialized.includes(SETUP_TOKEN));
    assert.ok(!serialized.includes('password'));

    // Verify existing admin untouched + new password hashed with bcrypt
    assert.strictEqual(fakeAdmin._docs.length, 2);
    assert.strictEqual(fakeAdmin._docs[0].password, existingHash);
    const createdDoc = fakeAdmin._docs[1];
    assert.notStrictEqual(createdDoc.password, rawPassword);
    assert.ok(createdDoc.password.startsWith('$2'));
    assert.strictEqual(await bcrypt.compare(rawPassword, createdDoc.password), true);

    // One-time lock exists and disables setup-status + blocks second call
    assert.strictEqual(fakeLock._locks.length, 1);
    assert.strictEqual(fakeLock._locks[0].lockKey, SETUP_LOCK_KEY);

    const afterStatus = createMockRes();
    await handlers.getSetupStatus(createMockReq(), afterStatus);
    assert.deepStrictEqual(afterStatus.body, { enabled: false });

    const secondRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        headers: { 'x-setup-token': SETUP_TOKEN },
        body: { username: 'another_admin', email: 'another@example.com', password: rawPassword },
      }),
      secondRes,
      (e) => { throw e; }
    );
    assert.strictEqual(secondRes.statusCode, 409);

    // Login works with email OR username + returns valid JWT + cross-origin prod cookie
    const loginRes = createMockRes();
    await handlers.login(
      createMockReq({ body: { usernameOrEmail: 'owner@example.com', password: rawPassword } }),
      loginRes,
      (e) => { throw e; }
    );
    assert.strictEqual(loginRes.statusCode, 200);
    assert.strictEqual(loginRes.body.success, true);
    assert.strictEqual(loginRes.body.admin.role, 'superadmin');
    const decoded = jwt.verify(loginRes.body.token, JWT_SECRET);
    assert.strictEqual(String(decoded.id), String(createdDoc._id));
    assert.strictEqual(loginRes.cookies.adminToken.opts.sameSite, 'none');
    assert.strictEqual(loginRes.cookies.adminToken.opts.secure, true);
    assert.strictEqual(loginRes.cookies.adminToken.opts.httpOnly, true);

    // Wrong password rejected cleanly
    const badLoginRes = createMockRes();
    await handlers.login(
      createMockReq({ body: { usernameOrEmail: 'pallavi_owner', password: 'WrongPassword!' } }),
      badLoginRes,
      (e) => { throw e; }
    );
    assert.strictEqual(badLoginRes.statusCode, 401);

    // Object injection in login rejected with 400
    const injLoginRes = createMockRes();
    await handlers.login(
      createMockReq({ body: { usernameOrEmail: { $ne: '' }, password: rawPassword } }),
      injLoginRes,
      (e) => { throw e; }
    );
    assert.strictEqual(injLoginRes.statusCode, 400);

    // Logout clears cookie with matching cross-origin options
    const logoutRes = createMockRes();
    await handlers.logout(createMockReq(), logoutRes);
    assert.strictEqual(logoutRes.statusCode, 200);
    assert.strictEqual(logoutRes.clearedCookies.adminToken.sameSite, 'none');
    assert.strictEqual(logoutRes.clearedCookies.adminToken.secure, true);
    assert.strictEqual(logoutRes.clearedCookies.adminToken.httpOnly, true);
  }

  // 8. Clean 503 when DB disconnected or JWT_SECRET missing
  {
    const downDbHandlers = createAuthHandlers({
      Admin: createFakeAdminModel(),
      AdminSetupLock: createFakeLockModel(),
      isDbReady: () => false,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });
    const res = createMockRes();
    await downDbHandlers.login(
      createMockReq({ body: { usernameOrEmail: 'admin', password: 'somePassword123' } }),
      res,
      (e) => { throw e; }
    );
    assert.strictEqual(res.statusCode, 503);

    const noSecretHandlers = createAuthHandlers({
      Admin: createFakeAdminModel(),
      AdminSetupLock: createFakeLockModel(),
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET: '' },
    });
    const res2 = createMockRes();
    await noSecretHandlers.login(
      createMockReq({ body: { usernameOrEmail: 'admin', password: 'somePassword123' } }),
      res2,
      (e) => { throw e; }
    );
    assert.strictEqual(res2.statusCode, 503);
  }

  // 9. Trimmed JWT_SECRET consistency between signing and verification
  {
    const paddedSecret = `  ${JWT_SECRET}  \n`;
    const hashed = await bcrypt.hash('StrongTrimTest#2026', 10);
    const fakeAdmin = createFakeAdminModel([
      {
        _id: 'trim-admin-1',
        username: 'trimadmin',
        email: 'trim@example.com',
        password: hashed,
        role: 'superadmin',
      },
    ]);
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: createFakeLockModel(),
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET: paddedSecret },
    });
    const loginRes = createMockRes();
    await handlers.login(
      createMockReq({ body: { usernameOrEmail: 'trimadmin', password: 'StrongTrimTest#2026' } }),
      loginRes,
      (e) => { throw e; }
    );
    assert.strictEqual(loginRes.statusCode, 200);
    // Must verify with trimmed JWT_SECRET (matching authMiddleware.js)
    const verified = jwt.verify(loginRes.body.token, JWT_SECRET);
    assert.strictEqual(String(verified.id), 'trim-admin-1');
  }

  // 10. AdminSetupLock.init() runs before create(), retries after failure, and blocks concurrent requests
  {
    resetSetupRateLimit();
    const fakeAdmin = createFakeAdminModel();
    const fakeLock = createFakeLockModel({ failInitTimes: 1 });
    const handlers = createAuthHandlers({
      Admin: fakeAdmin,
      AdminSetupLock: fakeLock,
      isDbReady: () => true,
      env: { NODE_ENV: 'production', JWT_SECRET, ADMIN_SETUP_TOKEN: SETUP_TOKEN },
    });

    // First attempt fails during init() — no admin created, no lock persisted
    let caughtErr = null;
    const failRes = createMockRes();
    await handlers.setupAdmin(
      createMockReq({
        ip: '10.0.0.2',
        headers: { 'x-setup-token': SETUP_TOKEN },
        body: { username: 'owner_one', email: 'one@example.com', password: 'StrongPassword#2026' },
      }),
      failRes,
      (e) => { caughtErr = e; }
    );
    assert.ok(caughtErr && /index init failure/i.test(caughtErr.message));
    assert.strictEqual(fakeAdmin._docs.length, 0);
    assert.strictEqual(fakeLock._locks.length, 0);

    // Simultaneous requests: init() succeeds once before create(), exactly one request wins
    const resA = createMockRes();
    const resB = createMockRes();
    await Promise.all([
      handlers.setupAdmin(
        createMockReq({
          ip: '10.0.0.3',
          headers: { 'x-setup-token': SETUP_TOKEN },
          body: { username: 'owner_a', email: 'a@example.com', password: 'StrongPassword#2026' },
        }),
        resA,
        (e) => { throw e; }
      ),
      handlers.setupAdmin(
        createMockReq({
          ip: '10.0.0.4',
          headers: { 'x-setup-token': SETUP_TOKEN },
          body: { username: 'owner_b', email: 'b@example.com', password: 'StrongPassword#2026' },
        }),
        resB,
        (e) => { throw e; }
      ),
    ]);

    const statuses = [resA.statusCode, resB.statusCode].sort();
    assert.deepStrictEqual(statuses, [201, 409]);
    assert.strictEqual(fakeAdmin._docs.length, 1);
    assert.strictEqual(fakeLock._locks.length, 1);
    assert.strictEqual(fakeLock._callOrder[0], 'init');
    assert.ok(fakeLock._callOrder.indexOf('init') < fakeLock._callOrder.indexOf('create'));
    assert.ok(fakeLock._initCalls >= 2);
  }

  console.log('ALL authSetup security & unit tests passed!');
};

run().catch((err) => {
  console.error('authSetup tests failed:', err);
  process.exit(1);
});
