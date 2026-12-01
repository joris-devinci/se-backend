// VITE_* values are public build-time settings. Never put secrets here.
const env = import.meta.env ?? {};
const configuredTimeout = Number(env.VITE_API_TIMEOUT_MS);

export const apiConfig = {
  // Shoes, users and carts share the same backend server root.
  baseUrl: env.VITE_API_BASE_URL?.trim() || 'http://localhost:8080',
  timeoutMs: Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 10000,
};
