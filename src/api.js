// Single HTTP entry point. Requests go to relative /api URLs: Vite's dev proxy
// forwards them to the backend, and in production the SPA is served by the
// backend itself. State-changing calls carry the CSRF header the backend's
// LocalOriginFilter requires.
const CSRF = { 'X-Requested-With': 'valuation-scanner' };

/**
 * Pulls the readable reason out of a failed response. The backend returns
 * {status, error, message, details?}; only `message`/`details` are for humans.
 */
export async function errorMessage(res, fallback = '') {
  const raw = await res.text().catch(() => '');
  if (!raw) return fallback || `HTTP ${res.status}`;
  try {
    const body = JSON.parse(raw);
    const details = Array.isArray(body.details) ? `: ${body.details.join('; ')}` : '';
    return (body.message || body.error || fallback) + details;
  } catch {
    return raw;
  }
}

export async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...options.headers };
  if (method !== 'GET') Object.assign(headers, CSRF);
  if (options.body !== undefined && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options = { ...options, body: JSON.stringify(options.body) };
  }
  return fetch(url, { ...options, method, headers });
}

/** GET/POST/... returning parsed JSON, throwing Error(message) on failure. */
export async function api(url, options = {}) {
  const res = await apiFetch(url, options);
  if (!res.ok) throw new Error(await errorMessage(res));
  if (res.status === 204) return null;
  const type = res.headers.get('Content-Type') || '';
  return type.includes('json') ? res.json() : res.text();
}

/** Poll a job until it leaves QUEUED/RUNNING. */
export async function waitForJob(jobId, onTick, intervalMs = 1000) {
  for (;;) {
    const job = await api(`/api/jobs/${jobId}`);
    if (onTick) onTick(job);
    if (job.state !== 'QUEUED' && job.state !== 'RUNNING') return job;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
