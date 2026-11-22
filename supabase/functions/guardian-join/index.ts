// MyDay - guardian join endpoint (unauthenticated, service role).
//
// A guardian is a different person on their own iPad/phone with no MyDay
// account. They connect in one of two ways:
//   - CODE  (the main route): the patient reads out a 6-digit code and the
//           guardian types it into MyDay. Nothing to send, nothing to click.
//   - LINK  (the fallback): the patient shares /guardian?invite=<token>.
// Either identifier is the bearer of authority and expires with the invite.
//
//   { action:'info',      code|token }                  -> who invited me
//   { action:'subscribe', code|token, name?, subscription } -> save my device
//
// A 6-digit code is short enough to guess, so code lookups are rate-limited
// per caller IP (8 failures per 15 minutes) and a correct code clears the
// counter. Token lookups are 128-bit and not throttled.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { authorizeCode } from '../_shared/guardianAccess.js';
import { clientKey as callerKey, corsHeaders, isValidPushSubscription, readJsonBody } from '../_shared/security.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ALLOWED_ORIGINS = Deno.env.get('ALLOWED_ORIGINS') || '';

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'), ALLOWED_ORIGINS);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  const parsed = await readJsonBody(req, 8_000);
  if (parsed.error) return json({ error: 'Bad request.' }, parsed.status);
  const body: any = parsed.body;
  const action = body.action || 'info';
  // A legacy invite token is 32 hex characters; anything else is not one.
  const token = String(body.token || '').trim().slice(0, 128);
  const code = String(body.code || '').replace(/\D/g, '');

  if (!token && code.length !== 6) {
    return json({ error: 'Please enter the 6-digit code from the other person’s MyDay app.' }, 400);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Throttle guessing, but only for the short code path.
  const clientKey = callerKey(req.headers);
  const throttled = !token;
  if (throttled) {
    const { data: over } = await admin.rpc('myday_join_rate_limited', { p_key: clientKey });
    if (over) return json({ error: 'Too many tries. Please wait 15 minutes and try again.' }, 429);
  }

  const query = admin.from('myday_guardians').select('id, user_id, name, status, expires_at, code_expires_at, code_used_at');
  const { data: guardian } = token
    ? await query.eq('token', token).maybeSingle()
    : await query.eq('code', code).maybeSingle();

  if (!guardian || guardian.status === 'revoked') {
    return json({ error: 'That code was not recognised. Please check the digits and try again.' }, 404);
  }
  if (new Date(guardian.expires_at).getTime() < Date.now()) {
    return json({ error: 'This code has expired. Ask them to make a new one in MyDay.' }, 410);
  }
  // The 6-digit code is only a credential while it is fresh and unused: the
  // same single-use, 15-minute rule guardian-data enforces (migration 0008).
  // Previously this path honoured a code for the whole invite lifetime
  // (14-30 days) and any number of times.
  if (!token) {
    const verdict = authorizeCode({ guardian });
    if (!verdict.ok) return json({ error: verdict.message }, verdict.status);
  }
  // Correct code: this caller is clearly not guessing.
  if (throttled) await admin.rpc('myday_join_rate_clear', { p_key: clientKey });

  const { data: prof } = await admin.from('myday_profiles').select('full_name').eq('user_id', guardian.user_id).maybeSingle();
  const patientName = prof?.full_name || 'Someone';

  if (action === 'info') {
    return json({ ok: true, patient_name: patientName, guardian_name: guardian.name, status: guardian.status });
  }

  if (action === 'subscribe') {
    const sub = body.subscription;
    if (!isValidPushSubscription(sub)) {
      return json({ error: 'Could not read this device’s alert settings. Please try again.' }, 400);
    }
    const name = String(body.name || '').trim().slice(0, 60);

    // Burn the code atomically BEFORE saving the device, so two racing
    // requests cannot both pair with one code.
    if (!token) {
      const nowIso = new Date().toISOString();
      const { data: burned } = await admin.from('myday_guardians')
        .update({ code_used_at: nowIso })
        .eq('id', guardian.id).is('code_used_at', null).gt('code_expires_at', nowIso)
        .select('id');
      if (!burned?.length) return json({ error: 'That code has already been used. Ask them to show you a new one.' }, 410);
    }

    const { error: devErr } = await admin.from('myday_guardian_devices')
      .upsert({ guardian_id: guardian.id, endpoint: sub.endpoint, subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, push_enabled: true }, { onConflict: 'guardian_id,endpoint' });
    if (devErr) return json({ error: 'Could not turn on alerts. Please try again.' }, 500);

    const patch: Record<string, unknown> = { status: 'active', activated_at: new Date().toISOString() };
    if (name) patch.name = name;
    await admin.from('myday_guardians').update(patch).eq('id', guardian.id);

    return json({ ok: true, patient_name: patientName });
  }

  return json({ error: 'Unknown action.' }, 400);
});
