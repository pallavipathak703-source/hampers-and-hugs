// Production uses same-origin `/api/*` rewrites configured in vercel.json and client/vercel.json
// (proxied to https://hampers-and-hugs.onrender.com/api/:path*) to avoid cross-origin CORS/cookie issues.
// Set VITE_API_URL only when you intentionally want to override the backend origin directly.
const configuredBase = import.meta.env.VITE_API_URL;
const rawBase = configuredBase !== undefined ? configuredBase : '';

export const API_BASE_URL = String(rawBase).trim().replace(/\/+$/, '');

export const apiUrl = (path) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};

export const parseJsonResponse = async (res) => {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await res.json();
  }
  const text = await res.text().catch(() => '');
  return {
    success: false,
    message:
      res.status === 502 || res.status === 503 || res.status === 504
        ? 'Backend server is currently unavailable or redeploying (502/503). Please verify the Render service is live and try again.'
        : text && text.length < 180 && !text.trim().startsWith('<')
          ? text.trim()
          : `Unexpected server response (${res.status}).`,
  };
};

export const getFriendlyFetchError = (err, fallback = 'Unable to reach the server.') => {
  const msg = String(err?.message || '');
  if (
    err?.name === 'TypeError' ||
    /failed to fetch|networkerror|load failed/i.test(msg)
  ) {
    return 'Cannot connect to the backend API right now. Please confirm the Render backend service is running and try again.';
  }
  return msg || fallback;
};
