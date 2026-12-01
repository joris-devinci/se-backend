import { apiConfig } from './config.js';

export const API_BASE_URL = apiConfig.baseUrl.replace(/\/+$/, '');

function readFieldErrors(data) {
  const error = data?.error && typeof data.error === 'object' ? data.error : data;
  const fields = {};
  if (error?.fields && typeof error.fields === 'object' && !Array.isArray(error.fields)) {
    for (const [field, message] of Object.entries(error.fields)) {
      if (typeof message === 'string') fields[field] = message;
    }
  }
  if (Array.isArray(error?.errors)) {
    for (const item of error.errors) {
      if (typeof item?.field === 'string' && typeof item.message === 'string') fields[item.field] = item.message;
    }
  }
  return fields;
}

export class ApiError extends Error {
  // Accept both the scaffold's options object and main's (message, status, fields).
  constructor(message, options = {}, legacyFields = {}) {
    const { status = 0, code = 'REQUEST_ERROR', details = null, cause, fields } =
      typeof options === 'number' ? { status: options, fields: legacyFields } : options ?? {};
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.fields = fields ?? readFieldErrors(details);
  }
}

function readCsrfCookie() {
  if (typeof document === 'undefined') return '';
  try {
    const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : '';
  } catch { return ''; }
}

export function createApiClient({ baseUrl = apiConfig.baseUrl, timeoutMs = 10000, fetchImpl = (...args) => globalThis.fetch(...args),
  credentials = 'include', getCsrfToken = readCsrfCookie } = {}) {
  let accessToken = '';
  const prefix = baseUrl.replace(/\/+$/, '');

  async function request(path, { method = 'GET', query, body, headers: extraHeaders, signal,
    timeoutMs: requestTimeout = timeoutMs, protectedRequest = false, cache = 'no-store' } = {}) {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
      throw new TypeError('API paths must start with one slash and be relative to the configured API base URL.');
    }
    if (!Number.isFinite(requestTimeout) || requestTimeout <= 0) throw new TypeError('API timeout must be positive.');
    if (signal?.aborted) throw new ApiError('Request cancelled.', { code: 'ABORTED' });
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      for (const entry of Array.isArray(value) ? value : [value]) {
        if (entry !== undefined && entry !== null) params.append(key, String(entry));
      }
    }
    const queryString = params.toString();
    const url = `${prefix}${path}${queryString ? `${path.includes('?') ? '&' : '?'}${queryString}` : ''}`;
    const headers = new Headers(extraHeaders);
    if (!headers.has('Accept')) headers.set('Accept', 'application/json');
    if (accessToken && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${accessToken}`);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
      const csrfToken = getCsrfToken();
      if (csrfToken && !headers.has('X-XSRF-TOKEN')) headers.set('X-XSRF-TOKEN', csrfToken);
    }
    let payload;
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      payload = body;
      // The browser supplies the multipart boundary.
      headers.delete('Content-Type');
    } else if (body !== undefined) {
      payload = JSON.stringify(body);
      if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, requestTimeout);
    try {
      const response = await fetchImpl(url, { method, headers, body: payload, credentials, cache, signal: controller.signal });
      if (response.status === 401 && protectedRequest && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:expired'));
      }
      if (response.status === 204 || response.status === 205) return undefined;
      const text = await response.text();
      let data = null;
      if (text.trim()) {
        try { data = JSON.parse(text); }
        catch (cause) {
          if (response.ok) throw new ApiError('Expected a JSON response. Check the API base URL and backend response.', {
            status: response.status, code: 'INVALID_RESPONSE', cause,
          });
        }
      }
      if (!response.ok) {
        const error = data?.error && typeof data.error === 'object' ? data.error : data;
        const message = response.status >= 500
          ? 'The server could not complete the request. Please try again.'
          : typeof error?.detail === 'string' ? error.detail
            : typeof error?.message === 'string' ? error.message : `Request failed (${response.status}).`;
        throw new ApiError(message, {
          status: response.status, code: typeof error?.code === 'string' ? error.code : `HTTP_${response.status}`, details: data,
        });
      }
      return !text.trim() ? undefined : data;
    } catch (cause) {
      if (cause instanceof ApiError) throw cause;
      if (signal?.aborted) throw new ApiError('Request cancelled.', { code: 'ABORTED', cause });
      if (timedOut) throw new ApiError('The server took too long to respond.', { code: 'TIMEOUT', cause });
      throw new ApiError('Cannot reach the server. Please try again.', { code: 'NETWORK_ERROR', cause });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }

  return {
    request,
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
    // Optional Bearer-token integration. No credentials are written to browser storage.
    setAccessToken: (token) => { accessToken = typeof token === 'string' ? token : ''; },
  };
}

// Creating the client makes no requests. Authentication uses the compatibility
// entry point below; storefront services remain available through this client.
export const apiClient = createApiClient(apiConfig);

// Preserve main's public entry point and null result for empty logout responses.
export async function apiRequest(path, options = {}) {
  const data = await apiClient.request(path, options);
  if (data === undefined) return null;
  if (data === null || typeof data !== 'object') {
    throw new ApiError('The server returned an unexpected response. Please try again.', {
      status: 502, code: 'INVALID_RESPONSE', details: data,
    });
  }
  return data;
}
