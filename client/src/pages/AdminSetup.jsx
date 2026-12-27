import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  KeyRound,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { apiUrl, parseJsonResponse, getFriendlyFetchError } from '../utils/api';

export default function AdminSetup() {
  const [statusLoading, setStatusLoading] = useState(true);
  const [setupEnabled, setSetupEnabled] = useState(false);
  const [statusError, setStatusError] = useState('');

  const [setupToken, setSetupToken] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdAdmin, setCreatedAdmin] = useState(null);

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await fetch(apiUrl('/api/auth/setup-status'), {
          credentials: 'include',
          cache: 'no-store',
        });
        const data = await parseJsonResponse(res);
        if (!active) return;
        if (!res.ok) {
          setSetupEnabled(false);
          setStatusError(data.message || 'Could not verify setup status.');
        } else {
          setSetupEnabled(Boolean(data.enabled));
        }
      } catch (err) {
        if (!active) return;
        setSetupEnabled(false);
        setStatusError(getFriendlyFetchError(err, 'Could not connect to the backend API.'));
      } finally {
        if (active) setStatusLoading(false);
      }
    };

    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedToken = setupToken.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedToken) {
      setError('Please enter your one-time setup authorization token.');
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(trimmedUsername)) {
      setError('Username must be 3–32 characters (letters, numbers, dots, underscores, or hyphens).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/setup'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-setup-token': trimmedToken,
        },
        body: JSON.stringify({
          username: trimmedUsername,
          email: trimmedEmail,
          password,
        }),
      });

      const data = await parseJsonResponse(res);

      // Clear sensitive inputs from memory immediately on success
      if (res.ok && data.success) {
        setSetupToken('');
        setPassword('');
        setConfirmPassword('');
        setCreatedAdmin(data.admin);
        setSetupEnabled(false);
      } else {
        setError(data.message || 'Setup failed. Please verify your token and details.');
      }
    } catch (err) {
      setError(getFriendlyFetchError(err, 'Setup request failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-14 bg-gradient-to-b from-cream-100/50 to-white">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-blush-200 shadow-luxe space-y-6 animate-fadeIn">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-burgundy-900 text-white flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-7 h-7 text-rosegold-light" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-burgundy-950">
            One-Time Admin Setup
          </h1>
          <p className="text-xs text-stone-500">
            Protected superadmin registration for Hampers &amp; Hugs
          </p>
        </div>

        {/* Loading status */}
        {statusLoading && (
          <div className="py-8 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-burgundy-900 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-stone-500">Checking setup availability...</span>
          </div>
        )}

        {/* Success State */}
        {!statusLoading && createdAdmin && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Superadmin account created</span>
              </div>
              <p>
                Username: <strong className="font-mono">{createdAdmin.username}</strong>
                <br />
                Email: <strong className="font-mono">{createdAdmin.email}</strong>
                <br />
                Role: <strong className="uppercase">{createdAdmin.role}</strong>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] space-y-1">
              <p className="font-bold">Important security step:</p>
              <p>
                One-time setup is now locked. Remove <code className="font-mono bg-white px-1 py-0.5 rounded border border-amber-200">ADMIN_SETUP_TOKEN</code> from your Render environment variables right away.
              </p>
            </div>

            <Link
              to="/admin/login"
              className="w-full py-3.5 rounded-xl bg-burgundy-900 text-white font-bold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Go to Admin Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Disabled / Unavailable State */}
        {!statusLoading && !createdAdmin && !setupEnabled && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-stone-700 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-burgundy-900">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Setup is currently disabled</span>
              </div>
              <p className="text-[11px] leading-relaxed text-stone-600">
                {statusError ||
                  'One-time admin setup is either already completed or ADMIN_SETUP_TOKEN is not configured on the backend server.'}
              </p>
            </div>
            <Link
              to="/admin/login"
              className="w-full py-3 rounded-xl border border-blush-300 text-burgundy-900 font-bold text-xs tracking-wider uppercase hover:bg-blush-50 transition-all flex items-center justify-center gap-2"
            >
              <span>Back to Admin Login</span>
            </Link>
          </div>
        )}

        {/* Setup Form */}
        {!statusLoading && !createdAdmin && setupEnabled && (
          <>
            <div className="p-3.5 rounded-xl bg-blush-50 border border-blush-200 text-[11px] text-stone-600 space-y-1">
              <p className="font-bold text-burgundy-900">Protected single-use setup</p>
              <p>
                Enter the temporary <code className="font-mono bg-white px-1 rounded border border-blush-200">ADMIN_SETUP_TOKEN</code> configured in Render. Existing admins, products, orders, and settings will not be modified.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  One-Time Setup Token
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    autoComplete="off"
                    value={setupToken}
                    onChange={(e) => setSetupToken(e.target.value)}
                    placeholder="Paste ADMIN_SETUP_TOKEN"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  New Admin Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. pallavi_admin"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  New Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  New Password (min 10 characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={10}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-blush-200 text-xs focus:ring-2 focus:ring-burgundy-800 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-burgundy-900 text-white font-bold text-xs tracking-wider uppercase hover:bg-burgundy-800 shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? 'Creating Superadmin...' : 'Create Superadmin Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
