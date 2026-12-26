const DEFAULT_PRODUCTION_API_URL = 'https://hampers-and-hugs.onrender.com';

const configuredBase = import.meta.env.VITE_API_URL;
const rawBase =
  configuredBase !== undefined
    ? configuredBase
    : import.meta.env.PROD
      ? DEFAULT_PRODUCTION_API_URL
      : '';

export const API_BASE_URL = String(rawBase).trim().replace(/\/+$/, '');

export const apiUrl = (path) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};
