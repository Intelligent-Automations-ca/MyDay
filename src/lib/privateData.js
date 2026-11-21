// What a signed-in person leaves on THIS device, and how it is removed when
// they sign out. MyDay is often used on a shared family tablet, so health
// data cached for one person must not be shown to — or uploaded as — the next
// person who signs in.
//
// Cleared on sign-out (health data, credentials, or data tied to an account):
//   myday_med_draft                 an unfinished medicine (name, dose, times)
//   myday_med_insights              the AI explanation of their medicine list
//   myday_alarm_played              ids of their missed doses
//   myday_pending_games             unsent game scores (would otherwise be
//                                   uploaded into the NEXT account)
//   myday_med_batch:<user>          unsaved medicines from a photo batch
//   myday_account_guardian_token:*  bearer tokens to OTHER people's dashboards
//
// Kept: display preferences (theme, text size, language, layout, "seen"
// flags) — nothing personal, and losing them would make the app suddenly look
// different. The guest guardian token (myday_guardian_token) belongs to a
// guardian using the device without an account and is managed by that flow.

export const PRIVATE_KEYS = Object.freeze([
  'myday_med_draft',
  'myday_med_insights',
  'myday_alarm_played',
  'myday_pending_games',
]);

export const PRIVATE_PREFIXES = Object.freeze([
  'myday_med_batch:',
  'myday_account_guardian_token:',
]);

/** True for a localStorage key holding personal or account-bound data. */
export function isPrivateKey(key) {
  return typeof key === 'string'
    && (PRIVATE_KEYS.includes(key) || PRIVATE_PREFIXES.some((p) => key.startsWith(p)));
}

/**
 * Removes every private key from `storage` (localStorage by default).
 * Never throws: storage can be blocked (private mode) and sign-out must still
 * work. Returns the keys it removed, for tests.
 */
export function clearPrivateDeviceData(storage) {
  const removed = [];
  try {
    const s = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return removed;
    const keys = [];
    for (let i = 0; i < s.length; i++) keys.push(s.key(i));
    for (const k of keys) {
      if (isPrivateKey(k)) { s.removeItem(k); removed.push(k); }
    }
  } catch { /* storage unavailable */ }
  return removed;
}
