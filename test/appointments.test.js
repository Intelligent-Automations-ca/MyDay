import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  daysUntil, countdownLabel, groupAppointments, directionsUrl, telHref, contactForAppointment,
  icsEscape, buildIcs, icsFilename, apptKind, googleCalendarUrl, outlookCalendarUrl, isApplePlatform,
} from '../src/lib/appointments.js';

const NOW = new Date('2026-09-18T12:00:00');

test('day counting is whole days, not hours', () => {
  assert.equal(daysUntil('2026-09-18', NOW), 0);
  assert.equal(daysUntil('2026-09-19', NOW), 1);
  assert.equal(daysUntil('2026-09-17', NOW), -1);
  assert.equal(daysUntil('2026-09-25', NOW), 7);
  // A late-evening "now" must not make tomorrow look like today.
  assert.equal(daysUntil('2026-09-19', new Date('2026-09-18T23:30:00')), 1);
  assert.equal(daysUntil(null, NOW), null);
  assert.equal(daysUntil('nonsense', NOW), null);
});

test('the countdown reads the way a person would say it', () => {
  assert.equal(countdownLabel('2026-09-18', NOW), 'Today');
  assert.equal(countdownLabel('2026-09-19', NOW), 'Tomorrow');
  assert.equal(countdownLabel('2026-09-21', NOW), 'In 3 days');
  assert.equal(countdownLabel('2026-09-27', NOW), 'Next week');
  assert.equal(countdownLabel('2026-10-16', NOW), 'In 4 weeks');
  assert.equal(countdownLabel('2026-09-17', NOW), 'Yesterday');
  assert.equal(countdownLabel('2026-09-14', NOW), '4 days ago');
});

test('appointments split into upcoming and past, each in reading order', () => {
  const list = [
    { id: 'a', appt_date: '2026-09-25' },
    { id: 'b', appt_date: '2026-09-10' },
    { id: 'c', appt_date: '2026-09-18' },
    { id: 'd', appt_date: '2026-09-15' },
    { id: 'e', appt_date: '2026-09-20' },
  ];
  const { upcoming, past } = groupAppointments(list, NOW);
  assert.deepEqual(upcoming.map((a) => a.id), ['c', 'e', 'a'], 'soonest first, today counts as upcoming');
  assert.deepEqual(past.map((a) => a.id), ['d', 'b'], 'most recent first');
  assert.deepEqual(groupAppointments([], NOW), { upcoming: [], past: [] });
  assert.deepEqual(groupAppointments(null, NOW), { upcoming: [], past: [] });
});

test('same-day appointments order by time', () => {
  const { upcoming } = groupAppointments([
    { id: 'late', appt_date: '2026-09-20', appt_time: '15:00' },
    { id: 'early', appt_date: '2026-09-20', appt_time: '09:00' },
  ], NOW);
  assert.deepEqual(upcoming.map((a) => a.id), ['early', 'late']);
});

test('directions and dialling handle messy input', () => {
  assert.match(directionsUrl('22 Main St, Markham'), /^https:\/\/maps\.google\.com\/\?q=22%20Main/);
  assert.equal(directionsUrl(''), null);
  assert.equal(directionsUrl(null), null);
  assert.equal(telHref('(555) 123-4567'), 'tel:5551234567');
  assert.equal(telHref('+1 555 123 4567'), 'tel:+15551234567');
  assert.equal(telHref('no digits here'), null);
  assert.equal(telHref(''), null);
  // A number too short to be a phone line must not become a Call button.
  assert.equal(telHref('467'), null);
});

test('Call only matches the contact for this visit’s doctor', () => {
  const contacts = [
    { id: 'short', name: 'Mom', phone: '467' },
    { id: 'patel', name: 'Dr Patel', phone: '(905) 555-0101' },
    { id: 'pharm', name: 'Shoppers', phone: '905 555 0199' },
  ];
  // No doctor name used to match the first contact with any phone at all.
  assert.equal(contactForAppointment({ doctor_name: '' }, contacts), null);
  assert.equal(contactForAppointment({ doctor_name: null, reason: 'Checkup' }, contacts), null);
  assert.equal(contactForAppointment({ doctor_name: 'Dr. Patel' }, contacts)?.id, 'patel');
  assert.equal(contactForAppointment({ doctor_name: 'Patel' }, contacts)?.id, 'patel');
  assert.equal(contactForAppointment({ doctor_name: 'Dr. Smith' }, contacts), null);
  // A contact whose number can't be dialled is never matched.
  assert.equal(contactForAppointment({ doctor_name: 'Mom' }, contacts), null);
});

test('ics escaping protects the characters that break the format', () => {
  // A clinic called "Smith, Jones & Co; Suite 2" would otherwise split fields.
  assert.equal(icsEscape('Smith, Jones; Suite 2'), 'Smith\\, Jones\\; Suite 2');
  assert.equal(icsEscape('back\\slash'), 'back\\\\slash');
  assert.equal(icsEscape('line one\nline two'), 'line one\\nline two');
  assert.equal(icsEscape(null), '');
});

test('a timed appointment exports as a floating-time event', () => {
  const ics = buildIcs({ id: 'x1', appt_date: '2026-09-20', appt_time: '10:30',
    doctor_name: 'Dr. Patel', location: 'Riverside Clinic', reason: 'Check-up' }, { now: NOW });

  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART:20260920T103000/);
  assert.match(ics, /DTEND:20260920T113000/, 'defaults to one hour');
  assert.match(ics, /SUMMARY:Dr\. Patel/);
  assert.match(ics, /LOCATION:Riverside Clinic/);
  assert.match(ics, /BEGIN:VALARM/, 'the calendar gets its own reminder');
  // Floating time: no trailing Z on DTSTART, or a DST change shifts the visit.
  assert.ok(!/DTSTART:\d+T\d+Z/.test(ics), 'must not be converted to UTC');
  assert.ok(ics.includes('\r\n'), 'CRLF line endings are required');
});

test('an all-day appointment exports as a date, not a midnight time', () => {
  const ics = buildIcs({ id: 'x2', appt_date: '2026-09-20', reason: 'Flu shot' }, { now: NOW });
  assert.match(ics, /DTSTART;VALUE=DATE:20260920/);
  assert.ok(!/T000000/.test(ics), 'an all-day visit is not at midnight');
  assert.match(ics, /SUMMARY:Flu shot/);
});

test('an appointment with no date exports nothing', () => {
  assert.equal(buildIcs({}), null);
  assert.equal(buildIcs(null), null);
});

test('the filename is recognisable and safe', () => {
  assert.equal(icsFilename({ doctor_name: 'Dr. Patel', appt_date: '2026-09-20' }), 'myday-dr-patel-2026-09-20.ics');
  assert.equal(icsFilename({ reason: 'Blood test', appt_date: '2026-09-20' }), 'myday-blood-test-2026-09-20.ics');
  assert.match(icsFilename({}), /^myday-appointment-\.ics$/);
});

test('each visit gets the picture that matches what was typed', () => {
  assert.equal(apptKind({ reason: 'Dentist check-up' }), 'dentist');
  assert.equal(apptKind({ doctor_name: 'Dr. Lee', location: 'Markham Dental' }), 'dentist');
  assert.equal(apptKind({ reason: 'Eye exam' }), 'eye');
  assert.equal(apptKind({ reason: 'Eye test' }), 'eye');
  assert.equal(apptKind({ reason: 'Pharmacy pickup' }), 'pharmacy');
  assert.equal(apptKind({ reason: 'Blood Test', location: 'LifeLabs' }), 'lab');
  assert.equal(apptKind({ doctor_name: 'Dr. Singh', reason: 'Family Doctor' }), 'doctor');
  assert.equal(apptKind({}), 'doctor');
  assert.equal(apptKind({ doctor_name: 'Dr. Synthetic', reason: 'Check-up', location: 'Test Clinic' }), 'doctor');
  assert.equal(apptKind({ reason: 'Follow-up', location: 'LifeLabs' }), 'lab');
});

test('an all-day appointment ends on the next day (DATE ends are exclusive)', () => {
  const ics = buildIcs({ id: 'x3', appt_date: '2026-09-20', reason: 'Flu shot' }, { now: NOW });
  assert.match(ics, /DTEND;VALUE=DATE:20260921/);
  // Month and year boundaries roll over too.
  assert.match(buildIcs({ id: 'x4', appt_date: '2026-12-31', reason: 'Lab' }, { now: NOW }), /DTEND;VALUE=DATE:20270101/);
});

test('Google link: a timed visit uses floating local times and a one-hour end', () => {
  const url = googleCalendarUrl({ appt_date: '2026-09-20', appt_time: '10:30', doctor_name: 'Dr. Patel', reason: 'Check-up', location: 'Riverside Clinic' });
  const q = new URL(url).searchParams;
  assert.equal(new URL(url).origin + new URL(url).pathname, 'https://calendar.google.com/calendar/render');
  assert.equal(q.get('action'), 'TEMPLATE');
  assert.equal(q.get('text'), 'Dr. Patel');
  assert.equal(q.get('dates'), '20260920T103000/20260920T113000');
  assert.equal(q.get('details'), 'Check-up');
  assert.equal(q.get('location'), 'Riverside Clinic');
  assert.doesNotMatch(q.get('dates'), /Z/);
});

test('Google link: an all-day visit uses DATE/DATE+1, and the title falls back', () => {
  const q = new URL(googleCalendarUrl({ appt_date: '2026-12-31', reason: 'Flu shot' })).searchParams;
  assert.equal(q.get('text'), 'Flu shot');
  assert.equal(q.get('dates'), '20261231/20270101');
  assert.equal(q.get('details'), null);
  assert.equal(q.get('location'), null);
  assert.equal(new URL(googleCalendarUrl({ appt_date: '2026-09-20' })).searchParams.get('text'), 'Appointment');
  assert.equal(googleCalendarUrl({}), null);
  assert.equal(googleCalendarUrl(null), null);
});

test('Outlook link: timed and all-day forms', () => {
  const t = new URL(outlookCalendarUrl({ appt_date: '2026-09-20', appt_time: '09:05', doctor_name: 'Dr. Lee', location: 'Lab', notes: 'Bring card' }));
  assert.equal(t.origin + t.pathname, 'https://outlook.live.com/calendar/0/deeplink/compose');
  assert.equal(t.searchParams.get('path'), '/calendar/action/compose');
  assert.equal(t.searchParams.get('rru'), 'addevent');
  assert.equal(t.searchParams.get('subject'), 'Dr. Lee');
  assert.equal(t.searchParams.get('startdt'), '2026-09-20T09:05:00');
  assert.equal(t.searchParams.get('enddt'), '2026-09-20T10:05:00');
  assert.equal(t.searchParams.get('allday'), 'false');
  assert.equal(t.searchParams.get('body'), 'Notes: Bring card');
  assert.equal(t.searchParams.get('location'), 'Lab');
  const a = new URL(outlookCalendarUrl({ appt_date: '2026-02-28', reason: 'Lab' })).searchParams;
  assert.equal(a.get('startdt'), '2026-02-28');
  assert.equal(a.get('enddt'), '2026-03-01');
  assert.equal(a.get('allday'), 'true');
  assert.equal(outlookCalendarUrl({}), null);
});

test('calendar links encode special characters so nothing splits the query', () => {
  const appt = { appt_date: '2026-09-20', appt_time: '10:00', doctor_name: 'Dr. A & B, "MD"', location: '12 Main St #4, Unit=2', reason: 'Back pain/knee?' };
  for (const url of [googleCalendarUrl(appt), outlookCalendarUrl(appt)]) {
    const q = new URL(url).searchParams;
    assert.equal(q.get(url.includes('google') ? 'text' : 'subject'), 'Dr. A & B, "MD"');
    assert.equal(q.get('location'), '12 Main St #4, Unit=2');
    assert.ok(!url.includes(' ') && !url.includes('#'));
  }
});

test('a one-hour visit at 23:30 ends after midnight in both links', () => {
  const appt = { appt_date: '2026-12-31', appt_time: '23:30', reason: 'Late call' };
  assert.equal(new URL(googleCalendarUrl(appt)).searchParams.get('dates'), '20261231T233000/20270101T003000');
  assert.equal(new URL(outlookCalendarUrl(appt)).searchParams.get('enddt'), '2027-01-01T00:30:00');
});

test('Apple devices are recognised, others are not', () => {
  assert.equal(isApplePlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', platform: 'iPhone' }), true);
  assert.equal(isApplePlatform({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }), true);
  assert.equal(isApplePlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux armv8l' }), false);
  assert.equal(isApplePlatform({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', platform: 'Win32' }), false);
});
