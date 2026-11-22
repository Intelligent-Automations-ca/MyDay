// Security helpers: push-endpoint allowlist (SSRF), cron shared secret, CORS,
// sign-up validation, and clearing a person's data from a shared device.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  isAllowedPushEndpoint, isValidPushSubscription, isCronAuthorized, timingSafeEqual,
  corsHeaders, clientKey, validateSignup, readJsonBody,
} from '../supabase/functions/_shared/security.js';
import { clearPrivateDeviceData, isPrivateKey } from '../src/lib/privateData.js';
import { authorizeCode } from '../supabase/functions/_shared/guardianAccess.js';

const headers = (o) => new Headers(o);

test('only real Web Push services are accepted as push endpoints', () => {
  for (const ok of [
    'https://fcm.googleapis.com/fcm/send/abc:def',
    'https://web.push.apple.com/QGq-xyz',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAA',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAA',
    'https://android.googleapis.com/gcm/send/abc',
  ]) assert.equal(isAllowedPushEndpoint(ok), true, ok);
  for (const bad of [
    'http://fcm.googleapis.com/fcm/send/abc',            // not https
    'https://fcm.googleapis.com.evil.example/x',         // suffix trick
    'https://evilfcm.googleapis.com.example/x',
    'https://notfcm.googleapis.com.attacker.test/x',
    'https://169.254.169.254/latest/meta-data',          // metadata service
    'https://localhost/x', 'https://127.0.0.1/x',
    'https://user:pass@fcm.googleapis.com/x',            // credentials
    'https://fcm.googleapis.com:8443/x',                 // odd port
    'https://push.example.test', 'javascript:alert(1)', '', null, 42,
    `https://fcm.googleapis.com/${'a'.repeat(3000)}`,
  ]) assert.equal(isAllowedPushEndpoint(bad), false, String(bad).slice(0, 60));
});

test('push subscriptions need an allowed endpoint and well-formed keys', () => {
  const keys = { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) };
  assert.equal(isValidPushSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys }), true);
  assert.equal(isValidPushSubscription({ endpoint: 'https://attacker.test/hook', keys }), false);
  assert.equal(isValidPushSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: 'short', auth: 'A'.repeat(22) } }), false);
  assert.equal(isValidPushSubscription({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: '<script>'.repeat(10), auth: 'A'.repeat(22) } }), false);
  assert.equal(isValidPushSubscription(null), false);
});

test('cron endpoints fail closed without a strong shared secret', () => {
  const secret = 'a-long-random-cron-secret-value';
  assert.equal(isCronAuthorized(headers({ 'x-cron-secret': secret }), secret), true);
  assert.equal(isCronAuthorized(headers({ 'x-cron-secret': `${secret}x` }), secret), false);
  assert.equal(isCronAuthorized(headers({}), secret), false);
  // Not configured -> nobody, never everybody.
  assert.equal(isCronAuthorized(headers({ 'x-cron-secret': '' }), ''), false);
  assert.equal(isCronAuthorized(headers({ 'x-cron-secret': 'short' }), 'short'), false);
  assert.equal(timingSafeEqual('abc', 'abc'), true);
  assert.equal(timingSafeEqual('abc', 'abd'), false);
  assert.equal(timingSafeEqual('abc', 'abcd'), false);
});

test('CORS keeps today\'s wildcard until an allowlist is configured, then grants only listed origins', () => {
  assert.equal(corsHeaders('https://anything.test', '')['Access-Control-Allow-Origin'], '*');
  const list = 'https://myday.example, https://myday.pages.dev';
  assert.equal(corsHeaders('https://myday.pages.dev', list)['Access-Control-Allow-Origin'], 'https://myday.pages.dev');
  assert.notEqual(corsHeaders('https://evil.test', list)['Access-Control-Allow-Origin'], 'https://evil.test');
  assert.notEqual(corsHeaders('null', list)['Access-Control-Allow-Origin'], 'null');
  assert.equal(corsHeaders('https://evil.test', list).Vary, 'Origin');
});

test('rate-limit keys prefer platform IP headers and are length-bounded', () => {
  assert.equal(clientKey(headers({ 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '1.1.1.1' })), '203.0.113.9');
  assert.equal(clientKey(headers({ 'x-forwarded-for': '198.51.100.7, 10.0.0.1' })), '198.51.100.7');
  assert.equal(clientKey(headers({})), 'unknown');
  assert.ok(clientKey(headers({ 'x-forwarded-for': 'x'.repeat(500) })).length <= 64);
});

test('sign-up input is validated before any account is created', () => {
  assert.equal(validateSignup({ email: 'mary@example.com', password: 'secret12', full_name: 'Mary' }), null);
  assert.match(validateSignup({ email: 'not-an-email', password: 'secret12' }), /valid email/);
  assert.match(validateSignup({ email: `${'a'.repeat(250)}@x.co`, password: 'secret12' }), /valid email/);
  assert.match(validateSignup({ email: 'mary@example.com', password: '123' }), /at least 6/);
  assert.match(validateSignup({ email: 'mary@example.com', password: 'p'.repeat(73) }), /72/);
  assert.match(validateSignup({ email: 'mary@example.com', password: 'secret12', full_name: 'n'.repeat(101) }), /shorter name/);
});

test('guardian-join now applies the single-use, 15-minute code rule', async () => {
  // The legacy endpoint used to honour a code for the invite's whole lifetime.
  const src = await readFile(new URL('../supabase/functions/guardian-join/index.ts', import.meta.url), 'utf8');
  assert.match(src, /authorizeCode\(\{ guardian \}\)/);
  assert.match(src, /\.is\('code_used_at', null\)\.gt\('code_expires_at'/);
  const now = Date.now();
  const g = { id: 'g', user_id: 'u', status: 'active', code_used_at: null, expires_at: new Date(now + 14 * 864e5).toISOString() };
  assert.equal(authorizeCode({ guardian: { ...g, code_expires_at: new Date(now - 1000).toISOString() }, now }).ok, false);
  assert.equal(authorizeCode({ guardian: { ...g, code_expires_at: new Date(now + 60000).toISOString(), code_used_at: new Date(now).toISOString() }, now }).ok, false);
});

function memoryStorage(entries) {
  const m = new Map(Object.entries(entries));
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    keys: () => [...m.keys()],
  };
}

test('signing out removes personal health data and borrowed credentials, keeps display preferences', () => {
  const s = memoryStorage({
    myday_med_draft: '{"form":{"name":"Metformin"}}',
    myday_med_insights: '{"userId":"u1"}',
    myday_alarm_played: '["d1"]',
    myday_pending_games: '[{"score":3}]',
    'myday_med_batch:u1': '{}',
    'myday_account_guardian_token:u1:link': 'secret-token',
    myday_theme: 'dark',
    myday_text: 'large',
    myday_language: 'fr',
    myday_easy: '{}',
    myday_guardian_token: 'guest-guardian',
  });
  const removed = clearPrivateDeviceData(s);
  assert.equal(removed.length, 6);
  assert.deepEqual(s.keys().sort(), ['myday_easy', 'myday_guardian_token', 'myday_language', 'myday_text', 'myday_theme']);
  assert.equal(isPrivateKey('myday_theme'), false);
  assert.equal(isPrivateKey('myday_account_guardian_token:x:y'), true);
});

test('clearing never throws when storage is blocked', () => {
  const broken = { get length() { throw new Error('SecurityError'); } };
  assert.deepEqual(clearPrivateDeviceData(broken), []);
});

test('readJsonBody enforces the byte cap while streaming, even without Content-Length', async () => {
  const mk = (body, h = {}) => new Request('https://x.test/', { method: 'POST', body, headers: h });
  assert.deepEqual((await readJsonBody(mk('{"a":1}'), 100)).body, { a: 1 });
  assert.deepEqual((await readJsonBody(mk(''), 100)).body, {});
  assert.deepEqual((await readJsonBody(mk('null'), 100)).body, {});
  assert.deepEqual((await readJsonBody(mk('[1]'), 100)).body, {});
  assert.equal((await readJsonBody(mk('{bad'), 100)).status, 400);
  assert.equal((await readJsonBody(mk(JSON.stringify({ a: 'x'.repeat(500) })), 100)).status, 413);
  // chunked: no content-length, body arrives in pieces
  const stream = new ReadableStream({ start(c) { for (let i = 0; i < 20; i++) c.enqueue(new TextEncoder().encode('x'.repeat(50))); c.close(); } });
  const chunked = new Request('https://x.test/', { method: 'POST', body: stream, duplex: 'half' });
  assert.equal((await readJsonBody(chunked, 200)).status, 413);
  const lying = { headers: new Headers({ 'content-length': '999999' }), body: null };
  assert.equal((await readJsonBody(lying, 100)).status, 413);
});
