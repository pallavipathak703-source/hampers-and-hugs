const crypto = require('crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const AdminSetupLock = require('../models/AdminSetupLock');

const SETUP_LOCK_KEY = 'one-time-admin-setup';
const SETUP_RATE_WINDOW_MS = 15 * 60 * 1000;
const SETUP_RATE_MAX_PER_IP = 5;
const SETUP_RATE_MAX_GLOBAL = 15;
const MAX_RATE_ENTRIES = 256;

const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const setupRateStore = new Map();
const setupGlobalRate = { windowStart: 0, count: 0 };

const isProduction = () => process.env.NODE_ENV === 'production';

const getCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? 'none' : 'lax',
  path: '/',
});

const timingSafeTokenEquals = (provided, expected) => {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
};

const pruneSetupRateEntries = (now) => {
  for (const [key, entry] of setupRateStore.entries()) {
    if (now - entry.windowStart >= SETUP_RATE_WINDOW_MS) {
      setupRateStore.delete(key);
    }
  }
};

const checkSetupRateLimit = (clientKey, now = Date.now()) => {
  if (now - setupGlobalRate.windowStart >= SETUP_RATE_WINDOW_MS) {
    setupGlobalRate.windowStart = now;
    setupGlobalRate.count = 1;
  } else if (setupGlobalRate.count >= SETUP_RATE_MAX_GLOBAL) {
    return false;
  } else {
    setupGlobalRate.count += 1;
  }

  const key = String(clientKey || 'unknown');
  const existing = setupRateStore.get(key);
  if (existing && now - existing.windowStart < SETUP_RATE_WINDOW_MS) {
    if (existing.count >= SETUP_RATE_MAX_PER_IP) {
      return false;
    }
    existing.count += 1;
    return true;
  }

  if (existing) setupRateStore.delete(key);
  if (setupRateStore.size >= MAX_RATE_ENTRIES) {
    pruneSetupRateEntries(now);
  }
  while (setupRateStore.size >= MAX_RATE_ENTRIES) {
    setupRateStore.delete(setupRateStore.keys().next().value);
  }

  setupRateStore.set(key, { windowStart: now, count: 1 });
  return true;
};

const resetSetupRateLimit = () => {
  setupRateStore.clear();
  setupGlobalRate.windowStart = 0;
  setupGlobalRate.count = 0;
};

const getConfiguredSetupToken = (env = process.env) => {
  const token = env.ADMIN_SETUP_TOKEN;
  return typeof token === 'string' ? token.trim() : '';
};

const generateToken = (id, jwtSecret, env = process.env) => {
  return jwt.sign({ id }, jwtSecret, {
    expiresIn: env.JWT_EXPIRES_IN || '7d',
  });
};

const isDbReady = (conn = mongoose.connection) => Boolean(conn && conn.readyState === 1);

const validateSetupPayload = (body) => {
  const rawUsername = body?.username;
  const rawEmail = body?.email;
  const rawPassword = body?.password;

  if (
    typeof rawUsername !== 'string' ||
    typeof rawEmail !== 'string' ||
    typeof rawPassword !== 'string'
  ) {
    return {
      ok: false,
      message: 'Please provide valid username, email, and password.',
    };
  }

  const username = rawUsername.trim().toLowerCase();
  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (!USERNAME_REGEX.test(username)) {
    return {
      ok: false,
      message: 'Username must be 3–32 characters (letters, numbers, dots, underscores, or hyphens).',
    };
  }

  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      message: 'Please enter a valid email address.',
    };
  }

  if (password.length < 10) {
    return {
      ok: false,
      message: 'Password must be at least 10 characters long.',
    };
  }

  if (password.length > 128) {
    return {
      ok: false,
      message: 'Password must be 128 characters or fewer.',
    };
  }

  return { ok: true, username, email, password };
};

const createAuthHandlers = (deps = {}) => {
  const AdminModel = deps.Admin || Admin;
  const LockModel = deps.AdminSetupLock || AdminSetupLock;
  const getDbReady = deps.isDbReady || (() => isDbReady());
  const env = deps.env || process.env;
  const cookieOpts = deps.getCookieOptions || getCookieOptions;
  let lockIndexReady = false;

  const ensureSetupLockIndex = async () => {
    if (lockIndexReady) return;
    if (typeof LockModel.init === 'function') {
      await LockModel.init();
    }
    lockIndexReady = true;
  };

  // @desc    Admin Login
  // @route   POST /api/auth/login
  // @access  Public
  const login = async (req, res, next) => {
    try {
      const { usernameOrEmail, username, email, password } = req.body || {};
      const identifier = usernameOrEmail ?? username ?? email;

      if (typeof identifier !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Please provide both username/email and password',
        });
      }

      const normalizedIdentifier = identifier.trim().toLowerCase();
      if (!normalizedIdentifier || !password) {
        return res.status(400).json({
          success: false,
          message: 'Please provide both username/email and password',
        });
      }

      if (!getDbReady()) {
        return res.status(503).json({
          success: false,
          message: 'Database is currently unavailable. Please try again shortly.',
        });
      }

      const jwtSecret = typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET.trim() : '';
      if (!jwtSecret) {
        return res.status(503).json({
          success: false,
          message: 'Authentication service is not configured.',
        });
      }

      // Find admin by username or email
      const admin = await AdminModel.findOne({
        $or: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }],
      });

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials',
        });
      }

      const isMatch = await admin.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials',
        });
      }

      admin.lastLogin = new Date();
      await admin.save();

      const token = generateToken(admin._id, jwtSecret, env);

      // Send HTTP-only cookie compatible with cross-origin & same-origin setups
      res.cookie('adminToken', token, {
        ...cookieOpts(),
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      return res.status(200).json({
        success: true,
        message: 'Login successful',
        token,
        admin: {
          id: admin._id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
        },
      });
    } catch (error) {
      return next(error);
    }
  };

  // @desc    Admin Logout
  // @route   POST /api/auth/logout
  // @access  Private (Admin)
  const logout = async (req, res) => {
    res.clearCookie('adminToken', cookieOpts());
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  };

  // @desc    Get Current Admin Profile
  // @route   GET /api/auth/me
  // @access  Private (Admin)
  const getCurrentAdmin = async (req, res) => {
    return res.status(200).json({
      success: true,
      admin: req.admin,
    });
  };

  // @desc    Check whether one-time admin setup is currently enabled (no secrets exposed)
  // @route   GET /api/auth/setup-status
  // @access  Public (returns only { enabled: boolean })
  const getSetupStatus = async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const configuredToken = getConfiguredSetupToken(env);
    if (!configuredToken || !getDbReady()) {
      return res.status(200).json({ enabled: false });
    }

    try {
      // Ensure the unique index on AdminSetupLock exists before accepting setup requests
      await ensureSetupLockIndex();

      const existingLock = await LockModel.findOne({ lockKey: SETUP_LOCK_KEY }).lean();
      return res.status(200).json({ enabled: !existingLock });
    } catch {
      return res.status(200).json({ enabled: false });
    }
  };

  // @desc    One-time protected superadmin account setup (creates new account only, never modifies existing)
  // @route   POST /api/auth/setup
  // @access  Protected by ADMIN_SETUP_TOKEN via x-setup-token header (fails closed when unset)
  const setupAdmin = async (req, res, next) => {
    res.set('Cache-Control', 'no-store');

    const configuredToken = getConfiguredSetupToken(env);
    if (!configuredToken) {
      // Fail closed so no public setup endpoint exists in normal operation
      return res.status(404).json({
        success: false,
        message: 'Not found',
      });
    }

    const clientKey = req.ip || req.socket?.remoteAddress || 'unknown';
    if (!checkSetupRateLimit(clientKey)) {
      return res.status(429).json({
        success: false,
        message: 'Too many setup attempts. Please wait 15 minutes and try again.',
      });
    }

    // Reject query-string tokens to prevent accidental logging in URLs/proxies
    const providedToken = String(req.get?.('x-setup-token') || '').trim();
    if (!timingSafeTokenEquals(providedToken, configuredToken)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or missing setup authorization token.',
      });
    }

    if (!getDbReady()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please try again shortly.',
      });
    }

    const validation = validateSetupPayload(req.body);
    if (!validation.ok) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { username, email, password } = validation;
    let lockAcquired = false;
    let adminCreated = false;

    try {
      // Ensure the unique index on AdminSetupLock exists before accepting setup requests
      await ensureSetupLockIndex();

      const existingLock = await LockModel.findOne({ lockKey: SETUP_LOCK_KEY }).lean();
      if (existingLock) {
        return res.status(409).json({
          success: false,
          message: 'One-time admin setup has already been completed.',
        });
      }

      // Check for duplicate username or email BEFORE locking so typos do not consume the lock
      const duplicate = await AdminModel.findOne({
        $or: [{ username }, { email }],
      }).lean();

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'An admin account with that username or email already exists.',
        });
      }

      // Atomically reserve the one-time setup lock (unique index prevents race conditions)
      try {
        await LockModel.create({ lockKey: SETUP_LOCK_KEY, usedAt: new Date() });
        lockAcquired = true;
      } catch (lockErr) {
        if (lockErr?.code === 11000) {
          return res.status(409).json({
            success: false,
            message: 'One-time admin setup has already been completed.',
          });
        }
        throw lockErr;
      }

      // Create new superadmin via Mongoose model so existing bcryptjs pre('save') hook hashes password
      const newAdmin = await AdminModel.create({
        username,
        email,
        password,
        role: 'superadmin',
      });
      adminCreated = true;

      // Record created admin ID on the lock (best-effort; never fail if update has a transient error)
      try {
        await LockModel.updateOne(
          { lockKey: SETUP_LOCK_KEY },
          { $set: { createdAdminId: newAdmin._id } }
        );
      } catch {
        // Non-fatal
      }

      return res.status(201).json({
        success: true,
        message:
          'Superadmin account created successfully. Remove ADMIN_SETUP_TOKEN from your Render environment immediately.',
        admin: {
          id: newAdmin._id,
          username: newAdmin.username,
          email: newAdmin.email,
          role: newAdmin.role,
        },
      });
    } catch (error) {
      if (lockAcquired && !adminCreated) {
        try {
          await LockModel.deleteOne({ lockKey: SETUP_LOCK_KEY });
        } catch {
          // Ignore rollback failure
        }
      }
      if (error?.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'An admin account with that username or email already exists.',
        });
      }
      return next(error);
    }
  };

  return {
    login,
    logout,
    getCurrentAdmin,
    getSetupStatus,
    setupAdmin,
  };
};

const defaultHandlers = createAuthHandlers();

module.exports = {
  ...defaultHandlers,
  createAuthHandlers,
  timingSafeTokenEquals,
  getCookieOptions,
  checkSetupRateLimit,
  resetSetupRateLimit,
  validateSetupPayload,
  SETUP_LOCK_KEY,
  SETUP_RATE_MAX_PER_IP,
};
