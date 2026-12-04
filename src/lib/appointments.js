// Appointment helpers: the countdown wording, grouping past from upcoming,
// and the .ics export. Pure, so the wording and the escaping are tested.
import { validPhone } from './contacts.js';

/** Whole days from today to an appointment date, in local time. */
export function daysUntil(isoDate, now = new Date()) {
  if (!isoDate) return null;
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null;
  const then = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((then - today) / 86400000);
}

/**
 * "in 3 days" / "Tomorrow" / "Today" / "2 weeks ago".
 * Deliberately vague past a fortnight: nobody plans around "in 23 days".
 */
export function countdownLabel(isoDate, now = new Date()) {
  const days = daysUntil(isoDate, now);
  if (days == null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days < 0) {
    const ago = Math.abs(days);
    if (ago < 7) return `${ago} days ago`;
    if (ago < 14) return 'Last week';
    if (ago < 60) return `${Math.round(ago / 7)} weeks ago`;
    return `${Math.round(ago / 30)} months ago`;
  }
  if (days < 7) return `In ${days} days`;
  if (days < 14) return 'Next week';
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return `In ${Math.round(days / 30)} months`;
}

/** Upcoming (today onwards) and past, each in the order a person would read. */
export function groupAppointments(list, now = new Date()) {
  const upcoming = [];
  const past = [];
  for (const a of list || []) {
    const days = daysUntil(a.appt_date, now);
    (days != null && days < 0 ? past : upcoming).push(a);
  }
  const byDate = (dir) => (a, b) =>
    dir * (String(a.appt_date).localeCompare(String(b.appt_date))
      || String(a.appt_time || '').localeCompare(String(b.appt_time || '')));
  upcoming.sort(byDate(1));   // soonest first
  past.sort(byDate(-1));      // most recent first
  return { upcoming, past };
}

/** A maps link for the address, which is what "directions" actually means. */
export function directionsUrl(location) {
  const q = String(location || '').trim();
  if (!q) return null;
  return `https://maps.google.com/?q=${encodeURIComponent(q)}`;
}

/**
 * A tel: link only for a number someone could actually dial. A stray "467"
 * or an extension typed on its own used to become `tel:467`.
 */
export { telHref } from './contacts.js';

/**
 * The saved contact whose name matches the visit's doctor, so "Call" has a
 * number to dial. Loose on purpose ("Dr. Patel" finds "Dr Patel"), but a
 * visit with no doctor name matches nobody — it used to match every contact,
 * because `'anything'.includes('')` is always true.
 */
export function contactForAppointment(appt, contacts) {
  const key = (s) => String(s || '').toLowerCase().replace(/^(dr|doctor)\b\.?/, '').replace(/[^a-z]/g, '');
  const doctor = key(appt?.doctor_name);
  if (doctor.length < 3) return null;
  return (contacts || []).find((c) => {
    const name = key(c?.name);
    if (name.length < 3 || !validDialable(c?.phone)) return false;
    return name === doctor || doctor.includes(name) || name.includes(doctor);
  }) || null;
}

function validDialable(phone) {
  return String(phone || '').trim() !== '' && validPhone(phone);
}

// ---------- calendar export (.ics) ----------

/**
 * RFC 5545 escaping. A comma, semicolon or backslash in a clinic name would
 * otherwise split the field and produce a file the calendar app rejects.
 */
export function icsEscape(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const pad = (n) => String(n).padStart(2, '0');

/** Local date-time in the form iCalendar wants for a floating time. */
function icsLocal(isoDate, time) {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!time) return `${y}${pad(m)}${pad(d)}`;
  const [hh, mm] = time.split(':').map(Number);
  return `${y}${pad(m)}${pad(d)}T${pad(hh)}${pad(mm)}00`;
}

function nextDay(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const end = new Date(y, m - 1, d + 1);
  return `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}`;
}

function addHour(isoDate, time) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const end = new Date(y, m - 1, d, hh + 1, mm);
  return `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}`
    + `T${pad(end.getHours())}${pad(end.getMinutes())}00`;
}

/**
 * One appointment as an .ics file body.
 *
 * Times are FLOATING (no timezone, no Z): an appointment at 10:30 is at 10:30
 * wherever the person is, and converting it to UTC is how a calendar entry
 * ends up an hour out after a daylight-saving change.
 */
export function buildIcs(appt, { now = new Date() } = {}) {
  if (!appt?.appt_date) return null;
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}`
    + `T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;

  const title = appt.doctor_name || appt.reason || 'Appointment';
  const start = icsLocal(appt.appt_date, appt.appt_time);
  const allDay = !appt.appt_time;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MyDay//Appointments//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:myday-${appt.id || start}@myday`,
    `DTSTAMP:${stamp}`,
    allDay ? `DTSTART;VALUE=DATE:${start}` : `DTSTART:${start}`,
    // A DATE end is exclusive (RFC 5545 3.6.1): ending on the start day is a
    // zero-length event that some calendar apps refuse or drop.
    allDay ? `DTEND;VALUE=DATE:${nextDay(appt.appt_date)}` : `DTEND:${addHour(appt.appt_date, appt.appt_time)}`,
    `SUMMARY:${icsEscape(title)}`,
  ];
  if (appt.location) lines.push(`LOCATION:${icsEscape(appt.location)}`);
  if (appt.reason && appt.doctor_name) lines.push(`DESCRIPTION:${icsEscape(appt.reason)}`);
  // A reminder the calendar itself will fire, independent of MyDay.
  lines.push('BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(title)}`, 'END:VALARM');
  lines.push('END:VEVENT', 'END:VCALENDAR');

  // CRLF is required by the spec; some calendar apps reject bare newlines.
  return lines.join('\r\n');
}

// ---------- "Add to calendar" links (Google, Outlook) ----------
// Pure URL builders: the screen only has to open the result. Same title,
// location, notes and one-hour default as buildIcs, and the same FLOATING
// local times (no Z) so the event lands at 10:30 wherever the person is.

/** The words that go in a calendar entry, shared by every link below. */
function calendarFields(appt) {
  const title = appt.doctor_name || appt.reason || 'Appointment';
  const details = [
    appt.reason && appt.doctor_name ? appt.reason : '',
    appt.notes ? `Notes: ${appt.notes}` : '',
  ].filter(Boolean).join('\n');
  return { title, details, location: appt.location || '' };
}

/** `YYYY-MM-DD` of the day after `isoDate`. */
function nextIsoDay(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const end = new Date(y, m - 1, d + 1);
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
}

/** `YYYY-MM-DDTHH:MM:SS`, one hour after the start (rolls past midnight). */
function addHourIso(isoDate, time) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const end = new Date(y, m - 1, d, hh + 1, mm);
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`
    + `T${pad(end.getHours())}:${pad(end.getMinutes())}:00`;
}

/** Google Calendar "add event" page, prefilled. Null without a date. */
export function googleCalendarUrl(appt) {
  if (!appt?.appt_date) return null;
  const { title, details, location } = calendarFields(appt);
  const start = icsLocal(appt.appt_date, appt.appt_time);
  // All-day: DATE/DATE+1 (exclusive end). Timed: floating local, 1 hour.
  const end = appt.appt_time ? addHour(appt.appt_date, appt.appt_time) : nextDay(appt.appt_date);
  const q = [['action', 'TEMPLATE'], ['text', title], ['dates', `${start}/${end}`]];
  if (details) q.push(['details', details]);
  if (location) q.push(['location', location]);
  return `https://calendar.google.com/calendar/render?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

/** Outlook.com "add event" page, prefilled. Null without a date. */
export function outlookCalendarUrl(appt) {
  if (!appt?.appt_date) return null;
  const { title, details, location } = calendarFields(appt);
  const allDay = !appt.appt_time;
  const startdt = allDay ? appt.appt_date : `${appt.appt_date}T${appt.appt_time.slice(0, 5)}:00`;
  const enddt = allDay ? nextIsoDay(appt.appt_date) : addHourIso(appt.appt_date, appt.appt_time);
  const q = [
    ['path', '/calendar/action/compose'], ['rru', 'addevent'], ['subject', title],
    ['startdt', startdt], ['enddt', enddt], ['allday', allDay ? 'true' : 'false'],
  ];
  if (details) q.push(['body', details]);
  if (location) q.push(['location', location]);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}`;
}

/** Apple devices (iPhone, iPad, Mac) get Apple Calendar listed first. */
export function isApplePlatform(nav = typeof navigator !== 'undefined' ? navigator : {}) {
  const ua = String(nav.userAgent || '');
  const platform = String(nav.platform || '');
  // iPadOS reports "MacIntel" but has touch points; a real Mac has none.
  return /iPhone|iPad|iPod|Macintosh|Mac OS X/.test(ua) || /^(Mac|iP)/.test(platform)
    || (platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1);
}

/** Filename a person will recognise in their downloads. */
export function icsFilename(appt) {
  const name = (appt?.doctor_name || appt?.reason || 'appointment')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return `myday-${name || 'appointment'}-${appt?.appt_date || ''}.ics`;
}

/**
 * What kind of visit this is, read from what was typed, so the list can show
 * a tooth for the dentist and a flask for a blood test. Anything unclear is a
 * doctor visit.
 */
export function apptKind(appt) {
  const said = `${appt?.reason || ''} ${appt?.doctor_name || ''}`.toLowerCase();
  if (/dent|orthodont|hygien/.test(said)) return 'dentist';
  if (/\beye|optom|ophthal|vision|glasses/.test(said)) return 'eye';
  if (/pharm|pick ?up|prescription|refill/.test(said)) return 'pharmacy';
  if (/\blab|blood|test|x-?ray|scan|ultrasound|mri|\bct\b/.test(said)) return 'lab';
  // Only then the place, and only names that say what it is: "Markham
  // Dental" or "LifeLabs", never a word like "Test Clinic".
  const place = String(appt?.location || '').toLowerCase();
  if (/dental|dentist/.test(place)) return 'dentist';
  if (/optical|optometr|vision|eye care/.test(place)) return 'eye';
  if (/pharmacy|drug ?mart|rexall/.test(place)) return 'pharmacy';
  if (/labs?\b|diagnostic|imaging/.test(place)) return 'lab';
  return 'doctor';
}
