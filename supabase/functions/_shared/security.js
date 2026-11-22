// Small, pure security helpers shared by the Edge Functions.
//
// Plain JS on purpose (like guardianAccess.js): Deno imports this file
// directly, and node's test runner imports the same file, so the checks that
// guard the cron endpoints, push delivery and CORS are covered by
// test/security.test.js rather than living only inside deployed functions.

/**
 * Hosts of the real Web Push services. A push subscription's endpoint is
 * supplied by the browser — or by anyone calling our API — and the server
 * POSTs to it, so an unchecked endpoint turns the push sender into a request
 * relay to arbitrary URLs (SSRF). Every mainstream browser uses one of these:
 *   Chrome / Edge on Android / Samsung / Opera / Brave -> fcm.googleapis.com
 *   older Chrome                                        -> android.googleapis.com
 *   Firefox                                             -> *.push.services.mozilla.com
 *   Safari (macOS, iOS 16.4+ home-screen apps)          -> web.push.apple.com
 *   Edge on Windows                                     -> *.notify.windows.com
 */
export const PUSH_HOST_SUFFIXES = Object.freeze([
  'fcm.googleapis.com',
  'android.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
]);

/** True only for an https URL on a known Web Push service, with no tricks. */
export function isAllowedPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  let u;
  try { u = new URL(endpoint); } catch { return false; }
  if (u.protocol !== 'https:') return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== '443') return false;
  const host = u.hostname.toLowerCase();
  return PUSH_HOST_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
}

/** A browser PushSubscription JSON with an allowed endpoint and sane keys. */
export function isValidPushSubscription(sub) {
  if (!sub || typeof sub !== 'object') return false;
  if (!isAllowedPushEndpoint(sub.endpoint)) return false;
  const k = sub.keys;
  const b64url = /^[A-Za-z0-9_-]+={0,2}$/;
  return !!k && typeof k.p256dh === 'string' && typeof k.auth === 'string'
    && k.p256dh.length >= 40 && k.p256dh.length <= 200 && b64url.test(k.p256dh)
    && k.auth.length >= 8 && k.auth.length <= 100 && b64url.test(k.auth);
}

/** Constant-time string comparison, so a secret cannot be guessed byte by byte. */
export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/**
 * Cron-only endpoints (send-reminders, missed-dose-check, daily-summary) are
 * deployed without JWT verification so pg_cron can reach them. Without this
 * check anyone on the internet could trigger a sweep of every user and a wave
 * of pushes. pg_cron sends the shared secret in `x-cron-secret`.
 *
 * Fails CLOSED: with no secret configured nobody is authorised.
 */
export function isCronAuthorized(headers, secret) {
  if (!secret || typeof secret !== 'string' || secret.length < 16) return false;
  const got = headers?.get?.('x-cron-secret') || '';
  return timingSafeEqual(got, secret);
}

/**
 * CORS headers. With ALLOWED_ORIGINS unset this keeps today's behaviour ('*'),
 * which is safe here because no endpoint uses cookies — every credential is an
 * explicit bearer token or body token. With ALLOWED_ORIGINS set (comma list,
 * e.g. "https://myday.example,https://myday.pages.dev") only those origins get
 * a CORS grant, so another website cannot drive these endpoints from a
 * visitor's browser.
 */
export function corsHeaders(requestOrigin, allowedOrigins) {
  const base = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
  const list = String(allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length) return { ...base, 'Access-Control-Allow-Origin': '*' };
  const origin = String(requestOrigin || '');
  return {
    ...base,
    Vary: 'Origin',
    // Not echoing an unlisted origin is what denies it; 'null' never matches.
    'Access-Control-Allow-Origin': list.includes(origin) ? origin : list[0],
  };
}

/**
 * The caller's IP for rate-limit keys. Supabase's edge puts the real client
 * address in x-forwarded-for; prefer cf-connecting-ip / x-real-ip when the
 * platform provides them (they cannot be prepended by the client). The value
 * is clipped so a forged header cannot bloat the rate-limit table.
 */
export function clientKey(headers) {
  const h = (n) => (headers?.get?.(n) || '').trim();
  const ip = h('cf-connecting-ip') || h('x-real-ip') || h('x-forwarded-for').split(',')[0].trim();
  return (ip || 'unknown').slice(0, 64);
}

/**
 * Reads a JSON request body with a HARD byte cap, enforced while streaming.
 * A Content-Length check alone is not enough: a chunked request has no
 * Content-Length, so it must be counted as it arrives. Always resolves:
 *   { body: object }                      (empty body, arrays and scalars -> {})
 *   { error: 'too_large'|'bad_request', status: 413|400 }
 */
export async function readJsonBody(req, maxBytes) {
  const declared = Number(req?.headers?.get?.('content-length') || 0);
  if (declared > maxBytes) return { error: 'too_large', status: 413 };
  let text = '';
  try {
    const reader = req.body?.getReader?.();
    if (!reader) return { body: {} };
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* already closed */ }
        return { error: 'too_large', status: 413 };
      }
      chunks.push(value);
    }
    const all = new Uint8Array(total);
    let o = 0;
    for (const c of chunks) { all.set(c, o); o += c.length; }
    text = new TextDecoder().decode(all);
  } catch { return { error: 'bad_request', status: 400 }; }
  if (!text.trim()) return { body: {} };
  try {
    const b = JSON.parse(text);
    return { body: b && typeof b === 'object' && !Array.isArray(b) ? b : {} };
  } catch { return { error: 'bad_request', status: 400 }; }
}

/** Basic sign-up input validation. Returns an error message or null. */
export function validateSignup({ email, password, full_name }) {
  const e = String(email || '').trim().toLowerCase();
  if (!e || e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'Please enter a valid email address.';
  const p = String(password || '');
  if (p.length < 6) return 'Password must be at least 6 characters.';
  // bcrypt (GoTrue) ignores everything past 72 bytes; refuse rather than truncate silently.
  if (new TextEncoder().encode(p).length > 72) return 'Password must be 72 characters or fewer.';
  if (String(full_name || '').trim().length > 100) return 'Please use a shorter name (100 characters or fewer).';
  return null;
}
