// MyDay - frictionless sign-up. Creates a pre-confirmed account via the service
// role so new users can sign in immediately (no email-confirmation step, which
// would be a barrier for older users). The client then signs in normally.
//
// Because the admin API bypasses Supabase Auth's own sign-up rate limits and
// email confirmation, this function is the only throttle on account creation:
//   * per-IP and global rate limits (myday_rate_hit, 2026-11-21 migration),
//   * strict input validation (lengths, email shape, bcrypt's 72-byte limit),
//   * user_metadata limited to a clipped display name,
//   * generic error messages — internal Auth errors are logged, not returned.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { clientKey, corsHeaders, validateSignup } from '../_shared/security.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ALLOWED_ORIGINS = Deno.env.get('ALLOWED_ORIGINS') || '';

// A household signs up once or twice; a script signs up thousands.
const PER_IP_PER_HOUR = 5;
const GLOBAL_PER_HOUR = 200;

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'), ALLOWED_ORIGINS);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (Number(req.headers.get('content-length') || 0) > 10_000) return json({ error: 'Bad request.' }, 413);

  let body: any = {};
  try { body = await req.json(); } catch {}
  const invalid = validateSignup(body || {});
  if (invalid) return json({ error: invalid }, 400);
  const email = String(body.email).trim().toLowerCase();
  const password = String(body.password);
  const full_name = String(body.full_name || '').trim().slice(0, 100);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Rate limits. If the limiter itself is unavailable (migration not yet
  // applied) sign-up stays open rather than locking new users out; that is
  // logged so it is visible.
  const ip = clientKey(req.headers);
  const [perIp, global] = await Promise.all([
    admin.rpc('myday_rate_hit', { p_bucket: 'signup_ip', p_key: ip, p_max: PER_IP_PER_HOUR, p_window_seconds: 3600 }),
    admin.rpc('myday_rate_hit', { p_bucket: 'signup_global', p_key: 'all', p_max: GLOBAL_PER_HOUR, p_window_seconds: 3600 }),
  ]);
  if (perIp.error || global.error) console.log(JSON.stringify({ fn: 'signup', outcome: 'rate-limiter-unavailable' }));
  if (perIp.data === true || global.data === true) {
    return json({ error: 'Too many new accounts from here. Please wait an hour and try again.' }, 429);
  }

  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
  if (error) {
    if (/already registered|already exists|duplicate/i.test(error.message)) {
      return json({ error: 'An account with this email already exists. Try signing in.' }, 400);
    }
    if (/password/i.test(error.message) && /weak|short|character|pwned|leak/i.test(error.message)) {
      return json({ error: 'Please choose a stronger password.' }, 400);
    }
    console.log(JSON.stringify({ fn: 'signup', outcome: 'create-failed', status: (error as any).status ?? null }));
    return json({ error: 'Could not create the account. Please try again.' }, 400);
  }
  return json({ ok: true, user_id: data.user?.id });
});
