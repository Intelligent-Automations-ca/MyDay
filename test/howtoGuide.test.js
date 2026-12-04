import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeGuide, safeHowtoResult, personalMedicalQuestion, guideForPrompt, MAX_GUIDE_BYTES } from '../supabase/functions/_shared/howtoGuide.js';
import { TOPICS, compactGuide, normaliseHowtoReply } from '../src/lib/howtoTopics.js';

test('the real guide is small enough to send and survives sanitising unchanged in shape', () => {
  const g = sanitizeGuide(compactGuide());
  assert.equal(g.error, undefined);
  assert.equal(g.topics.length, TOPICS.length);
  assert.ok(new TextEncoder().encode(JSON.stringify(compactGuide())).length < MAX_GUIDE_BYTES / 2);
  assert.match(guideForPrompt(g.topics), /\[add\] Adding a medicine/);
});

test('sanitizeGuide trims, dedupes, caps and rejects bad input', () => {
  assert.ok(sanitizeGuide(null).error);
  assert.ok(sanitizeGuide([]).error);
  assert.ok(sanitizeGuide([{ id: 'a', steps: ['x'.repeat(MAX_GUIDE_BYTES)] }]).error);
  const g = sanitizeGuide([{ id: ' a ', title: 'T\n\n  x', steps: ['  one  ', '', 'y'.repeat(900)], go: '/x', goLabel: 'Go', extra: 'drop' }, { id: 'a', steps: ['dup'] }, { steps: ['no id'] }]);
  assert.equal(g.topics.length, 1);
  assert.deepEqual(Object.keys(g.topics[0]), ['id', 'title', 'steps', 'go', 'goLabel']);
  assert.equal(g.topics[0].title, 'T x');
  assert.equal(g.topics[0].steps.length, 2);
  assert.equal(g.topics[0].steps[1].length, 500);
});

test('safeHowtoResult validates topicId, caps steps and falls back kindly', () => {
  const topics = [{ id: 'add' }];
  assert.equal(safeHowtoResult({ steps: ['a'], topicId: 'add', notCovered: false }, topics).topicId, 'add');
  assert.equal(safeHowtoResult({ steps: ['a'], topicId: 'nope', notCovered: false }, topics).topicId, null);
  assert.equal(safeHowtoResult({ steps: ['a'], topicId: 'add', notCovered: true }, topics).topicId, null);
  assert.equal(safeHowtoResult({ steps: Array(10).fill('s'), topicId: '', notCovered: false }, topics).steps.length, 6);
  const none = safeHowtoResult({ steps: [], topicId: 'add' }, topics);
  assert.equal(none.notCovered, true);
  assert.equal(none.steps.length, 1);
  assert.equal(normaliseHowtoReply({ steps: ['a'], topicId: 'add', notCovered: false }).topic.go, '/medication');
});

test('personal dosing questions are caught but app questions are not', () => {
  for (const q of ['How much should I take?', 'Can I stop my pills', 'I missed a dose']) assert.ok(personalMedicalQuestion(q), q);
  for (const q of ['How do I add a medicine?', 'How do I take a photo of my pill box?', 'How do I share with my daughter?']) assert.equal(personalMedicalQuestion(q), false, q);
});
