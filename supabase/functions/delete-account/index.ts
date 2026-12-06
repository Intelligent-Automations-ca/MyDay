// MyDay - delete the signed-in user's account (Google Play account-deletion
// requirement). POST, authenticated. The user id comes ONLY from the verified
// JWT, never from the request body.
//
// Order (safe to retry; every step is idempotent and the auth user is removed
// last, so a failure part-way leaves a still-working account to try again):
//   1. remove uploaded files (avatar + medicine photos) from storage
//   2. remove guardian devices this user registered as a guardian of others
//      (myday_guardian_accounts -> myday_guardian_devices; the account link
//      cascades, the device row does not)
//   3. delete every user-owned row, children before parents. Most of these
//      would also cascade from auth.users; deleting explicitly means nothing
//      depends on cascade behaviour of a table added later by a migration.
//      myday_guardians (this user as PATIENT) cascades to its devices.
//   4. auth.admin.deleteUser
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { corsHeaders } from '../_shared/security.js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ALLOWED_ORIGINS = Deno.env.get('ALLOWED_ORIGINS') || '';

// myday-cards: health-card photos (0013). The current client no longer uploads
// there, but older accounts may still have files in it.
const BUCKETS = ['myday-avatars', 'myday-med-photos', 'myday-cards'];

// Children first. All have a user_id column (user_id uuid ... references auth.users).
const USER_TABLES = [
  'myday_dose_action_tokens', 'myday_notification_log', 'myday_notification_prefs',
  'myday_refills', 'myday_doses', 'myday_medications',
  'myday_appointments', 'myday_game_results', 'myday_family_devices', 'myday_contacts',
  'myday_diary', 'myday_health_cards', 'myday_health_logs',
  'myday_guardians', // cascades to myday_guardian_devices / myday_guardian_accounts
  'myday_profiles',
];

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'), ALLOWED_ORIGINS);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: 'Please sign in again.' }, 401);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data: u, error: authErr } = await admin.auth.getUser(token);
  const userId = u?.user?.id;
  if (authErr || !userId) return json({ error: 'Please sign in again.' }, 401);

  const fail = (step: string, err: unknown) => {
    console.log(JSON.stringify({ fn: 'delete-account', outcome: 'failed', step, message: String((err as any)?.message || err).slice(0, 200) }));
    return json({ error: 'Could not delete the account. Nothing has been lost; please try again.' }, 500);
  };

  // 1. Storage. Files live under "<userId>/".
  for (const bucket of BUCKETS) {
    const paths: string[] = [];
    for (let page = 0; page < 50; page++) {
      const { data, error } = await admin.storage.from(bucket).list(userId, { limit: 1000, offset: page * 1000 });
      if (error) { if (/not found/i.test(error.message)) break; return fail(`storage-list:${bucket}`, error); }
      if (!data?.length) break;
      paths.push(...data.map((f: any) => `${userId}/${f.name}`));
      if (data.length < 1000) break;
    }
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 100));
      if (error) return fail(`storage-remove:${bucket}`, error);
    }
  }

  // 2. Where this user was somebody else's guardian, remove that whole link so
  //    the patient's Care team no longer lists a person who has left. Deleting
  //    the myday_guardians row cascades to its devices and account links (0006,
  //    0016). The patient can simply invite someone again.
  const { data: links, error: linkErr } = await admin.from('myday_guardian_accounts').select('device_id').eq('guardian_user_id', userId);
  if (linkErr && linkErr.code !== '42P01') return fail('guardian-links', linkErr);
  const deviceIds = (links || []).map((l: any) => l.device_id);
  if (deviceIds.length) {
    const { data: devs, error: devErr } = await admin.from('myday_guardian_devices').select('guardian_id').in('id', deviceIds);
    if (devErr) return fail('guardian-devices', devErr);
    const guardianIds = [...new Set((devs || []).map((d: any) => d.guardian_id))];
    if (guardianIds.length) {
      const { error } = await admin.from('myday_guardians').delete().in('id', guardianIds);
      if (error) return fail('guardian-rows', error);
    }
  }

  // 3. User-owned rows (a table missing in this project is skipped).
  for (const table of USER_TABLES) {
    const { error } = await admin.from(table).delete().eq('user_id', userId);
    if (error && error.code !== '42P01') return fail(`table:${table}`, error);
  }

  // 4. The login itself. "Not found" means a previous attempt already did it.
  const { error: delErr } = await admin.auth.admin.deleteUser(userId);
  if (delErr && !/not.?found/i.test(delErr.message) && (delErr as any).status !== 404) return fail('auth-delete', delErr);

  console.log(JSON.stringify({ fn: 'delete-account', outcome: 'deleted' }));
  return json({ ok: true });
});
