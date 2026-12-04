// Pure helpers for the "How to use MyDay" helper (ai-assist, mode howto_chat).
//
// Why the guide travels in the request: Deno edge functions cannot import from
// src/, and the repo's way of sharing code is a plain .js file in _shared/ that
// both the function and the node tests import. The guide itself lives in
// src/lib/howtoTopics.js (one source of truth, also used by the screen), so the
// client sends a compact copy and THIS file validates and caps it before it
// reaches a prompt. The model proposes; the server decides.

export const MAX_GUIDE_BYTES = 40_000;
const MAX_TOPICS = 30;
const MAX_STEPS = 12;

const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/**
 * Trim and cap a client-supplied guide. Returns { topics } or { error }.
 * Only ids, titles, steps, go route and goLabel are kept.
 */
export function sanitizeGuide(raw) {
  if (!Array.isArray(raw) || !raw.length) return { error: 'Missing guide.' };
  let size = 0;
  try { size = new TextEncoder().encode(JSON.stringify(raw)).length; } catch { return { error: 'Bad guide.' }; }
  if (size > MAX_GUIDE_BYTES) return { error: 'Guide too large.' };
  const seen = new Set();
  const topics = [];
  for (const t of raw.slice(0, MAX_TOPICS)) {
    const id = clip(t?.id, 40);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const steps = (Array.isArray(t?.steps) ? t.steps : []).slice(0, MAX_STEPS).map((s) => clip(s, 500)).filter(Boolean);
    topics.push({ id, title: clip(t?.title, 80), steps, go: clip(t?.go, 60), goLabel: clip(t?.goLabel, 60) });
  }
  if (!topics.length) return { error: 'Missing guide.' };
  return { topics };
}

// Personal dosing / diagnosis questions get a pharmacist pointer, never steps.
const PERSONAL_MEDICAL = /\b(?:how (?:much|many)\b.{0,40}\b(?:take|tablets?|pills?|capsules?|mg|doses?)|(?:should|can|may|could) I (?:take|skip|stop|start|double|increase|decrease|reduce|cut|split|crush|quit)\b|(?:missed|forgot|skipped) (?:a |my |to take )?(?:dose|pill|medicine|tablet)|what (?:dose|dosage|strength)|diagnos\w*|prescrib\w*)/i;
export const HOWTO_MEDICAL_REPLY = 'I can only show you how to use MyDay. For questions about your medicine, please ask your pharmacist or doctor.';
export const HOWTO_NOT_COVERED_REPLY = 'I could not find that in this guide. You could ask a family member to look at it with you, or ask your pharmacist.';

export function personalMedicalQuestion(text) {
  return PERSONAL_MEDICAL.test(String(text || ''));
}

export function howtoNotCovered(reply = HOWTO_NOT_COVERED_REPLY) {
  return { steps: [reply], topicId: null, notCovered: true };
}

/** Compact text of the guide for the system prompt. */
export function guideForPrompt(topics) {
  return topics.map((t) => `[${t.id}] ${t.title}${t.goLabel ? ` (button: "${t.goLabel}")` : ''}\n${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`).join('\n\n');
}

/**
 * Validate the model's answer: 1-6 short string steps, a topicId that is one of
 * the guide's ids (else null), notCovered as a boolean. Anything unusable
 * becomes the kind "not covered" reply.
 */
export function safeHowtoResult(raw, topics) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => clip(s, 400)).filter(Boolean).slice(0, 6);
  if (!steps.length) return howtoNotCovered();
  const ids = new Set((topics || []).map((t) => t.id));
  const notCovered = r.notCovered === true;
  const topicId = !notCovered && typeof r.topicId === 'string' && ids.has(r.topicId) ? r.topicId : null;
  return { steps: notCovered ? steps.slice(0, 1) : steps, topicId, notCovered };
}
