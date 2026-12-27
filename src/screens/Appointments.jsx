import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useUI } from '../context/UIContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { Card, Button, Modal, Field, Input, Textarea, SkeletonCard } from '../components/ui.jsx';
import { Icon } from '../components/Icon.jsx';
import { upcomingAppointments, pastAppointments, saveAppointment, deleteAppointment, listContacts } from '../lib/db.js';
import { prettyDate, prettyTime, localDateStr } from '../lib/format.js';
import {
  countdownLabel, daysUntil, groupAppointments, directionsUrl, telHref, contactForAppointment, buildIcs, icsFilename, apptKind,
  googleCalendarUrl, outlookCalendarUrl, isApplePlatform,
} from '../lib/appointments.js';

export default function Appointments() {
  const ui = useUI();
  const location = useLocation();
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(null);
  const [showPast, setShowPast] = useState(false);
  const { data, loading, error, reload } = useAsync(async () => {
    const [next, before] = await Promise.all([upcomingAppointments(), pastAppointments().catch(() => [])]);
    return [...next, ...before];
  }, []);
  // Saved contacts give the doctor's number for tap-to-call, matched by name.
  const contacts = useAsync(() => listContacts(), []);
  const { upcoming, past } = groupAppointments(data || []);

  useEffect(() => {
    if (location.state?.add === 'appt') { setEditing({}); window.history.replaceState({}, ''); }
  }, [location.key]);

  async function remove(a) {
    const ok = await ui.confirm({ title: 'Remove appointment', message: 'Remove this appointment?', confirmLabel: 'Remove', danger: true });
    if (!ok) return;
    try { await deleteAppointment(a.id); setOpen(null); ui.toast('Removed.', 'info'); reload(); } catch { ui.toast('Could not remove.', 'bad'); }
  }

  if (loading) return <div className="stack"><SkeletonCard lines={2} /><SkeletonCard lines={2} /></div>;
  if (error) return <Card className="center"><p className="lead">Could not load.</p><Button onClick={reload}>Try again</Button></Card>;

  const list = (items, label) => (
    <ul className="vlist" aria-label={label}>
      {items.map((a) => <li key={a.id}><ApptRow appt={a} onOpen={() => setOpen(a)} /></li>)}
    </ul>
  );

  const [next, ...later] = upcoming;
  const show = (pastView) => { setShowPast(pastView); window.scrollTo(0, 0); };

  return (
    <div className="stack visits">
      {showPast ? (
        <>
          <Button variant="soft" icon="back" onClick={() => show(false)}>Back to coming up</Button>
          <section className="stack" aria-labelledby="visits-past">
            <h2 className="visits__h" id="visits-past">Past appointments</h2>
            {list(past, 'Past appointments')}
          </section>
        </>
      ) : (
        <>
          {next ? (
            <NextVisit appt={next} contacts={contacts.data || []} onOpen={() => setOpen(next)} />
          ) : (
            <div className="vempty">
              <p className="vempty__t">No appointments coming up</p>
              <p>Tap the button below to add one.</p>
            </div>
          )}
          {!!later.length && (
            <section className="stack" aria-labelledby="visits-later">
              <h2 className="visits__h" id="visits-later">Later</h2>
              {list(later, 'Later appointments')}
            </section>
          )}
          <Button icon="plus" size="lg" onClick={() => setEditing({})}>Add appointment</Button>
          {!!past.length && (
            <button type="button" className="visits__past" onClick={() => show(true)}>
              <span>See past appointments</span> <Icon name="chevron" size={22} />
            </button>
          )}
        </>
      )}

      {open && <ApptDetail appt={open} contacts={contacts.data || []} onClose={() => setOpen(null)}
        onEdit={() => { setEditing(open); setOpen(null); }} onRemove={() => remove(open)} />}
      {editing && (editing.id
        ? <ApptForm appt={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
        : <ApptWizard onClose={() => setEditing(null)} onSaved={() => { setEditing(null); show(false); reload(); }} />)}
    </div>
  );
}

// The next visit, big: which day, what time, who and where, in full words,
// with the two things people need on the day right on the card.
function NextVisit({ appt: a, contacts, onOpen }) {
  const tel = telHref(contactForAppointment(a, contacts)?.phone);
  const maps = directionsUrl(a.location);
  return (
    <section className="vnext" aria-labelledby="visits-next">
      <h2 className="vnext__label" id="visits-next">Next appointment</h2>
      <p className="vnext__count">{countdownLabel(a.appt_date)}</p>
      <p className="vnext__date">{prettyDate(a.appt_date)}</p>
      {a.appt_time && <p className="vnext__time">{prettyTime(a.appt_time)}</p>}
      <p className="vnext__who">{apptTitle(a)}</p>
      {a.doctor_name && a.reason && <p className="vnext__line">{a.reason}</p>}
      {a.location && <p className="vnext__line">{a.location}</p>}
      {(tel || maps) && (
        <div className="appt__actions vnext__actions">
          {tel && <a className="appt__act" href={tel}><Icon name="phone" size={22} /><span>Call</span></a>}
          {maps && (
            <a className="appt__act" href={maps} target="_blank" rel="noreferrer noopener">
              <Icon name="pin" size={22} /><span>Directions</span>
            </a>
          )}
        </div>
      )}
      <button type="button" className="vnext__more" onClick={onOpen}>
        <span>See or change details</span> <Icon name="chevron" size={22} />
      </button>
    </section>
  );
}

const KIND = {
  doctor: { icon: 'user', tint: 'orange' },
  lab: { icon: 'flask', tint: 'orange' },
  dentist: { icon: 'tooth', tint: 'blue' },
  eye: { icon: 'eye', tint: 'violet' },
  pharmacy: { icon: 'pill', tint: 'red' },
};
const at = (iso) => new Date(`${iso}T00:00:00`);
const apptTitle = (a) => a.doctor_name || a.reason || 'Appointment';

// One visit as a row: the date, a picture of what kind of visit, who and
// where, and when. Tapping it opens everything you can do about it.
function ApptRow({ appt: a, onOpen }) {
  const kind = KIND[apptKind(a)];
  const sub = a.doctor_name ? (a.reason || a.location) : a.location;
  const days = daysUntil(a.appt_date);
  const soon = days != null && days >= 0 && days <= 2;
  return (
    <button type="button" className={`vrow appt${soon ? ' is-soon' : ''}`} onClick={onOpen}>
      <span className="vrow__date" aria-hidden="true">
        <span className="vrow__m">{at(a.appt_date).toLocaleDateString([], { month: 'short' })}</span>
        <span className="vrow__d">{at(a.appt_date).getDate()}</span>
        <span className="vrow__w">{at(a.appt_date).toLocaleDateString([], { weekday: 'short' })}</span>
      </span>
      <span className={`vrow__ic vtint--${kind.tint}`} aria-hidden="true"><Icon name={kind.icon} size={26} stroke={2.2} /></span>
      <span className="vrow__main">
        <span className="vrow__t">{apptTitle(a)}</span>
        {sub && <span className="vrow__s">{sub}</span>}
        <span className="vrow__time">
          <Icon name="clock" size={17} />
          <span>{a.appt_time ? `${prettyTime(a.appt_time)} · ` : ''}{countdownLabel(a.appt_date)}</span>
        </span>
        <span className="sr-only">{prettyDate(a.appt_date)}</span>
      </span>
      <Icon name="chevron" size={22} className="vrow__go" />
    </button>
  );
}

// Everything about one visit, and the things a person actually wants to do
// about it — call, find it, put it in their calendar — plus Edit and Remove.
function ApptDetail({ appt: a, contacts, onClose, onEdit, onRemove }) {
  const ui = useUI();
  const days = daysUntil(a.appt_date);
  const past = days != null && days < 0;
  const when = a.appt_time ? `${prettyDate(a.appt_date)} at ${prettyTime(a.appt_time)}` : prettyDate(a.appt_date);
  // No entered number for this doctor means no Call button at all.
  const tel = telHref(contactForAppointment(a, contacts)?.phone);
  const maps = directionsUrl(a.location);

  const [choosing, setChoosing] = useState(false);
  const apple = isApplePlatform();
  const options = [
    { id: 'apple', icon: 'calendar', title: 'Apple Calendar', sub: 'iPhone, iPad and Mac' },
    { id: 'google', icon: 'globe', title: 'Google Calendar', sub: 'Opens in your browser' },
    { id: 'outlook', icon: 'mail', title: 'Outlook', sub: 'Outlook.com and Microsoft 365' },
  ];
  if (!apple) options.unshift(options.splice(1, 1)[0]); // Google first elsewhere

  function addTo(id) {
    setChoosing(false);
    if (id === 'apple') {
      const ics = buildIcs(a);
      if (!ics) { ui.toast('Could not create the calendar file.', 'bad'); return; }
      // iPhone and iPad: an <a download> of a blob often does nothing, most of
      // all in an installed home-screen app. Navigating to a data:text/calendar
      // URL is what makes iOS show its own "Add Event" sheet.
      // Everywhere else (Mac, Android, desktop) a normal file download is
      // reliable, and the file opens in the calendar app.
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (ios) {
        window.location.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
        ui.toast('Opening Apple Calendar…', 'info');
        return;
      }
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = icsFilename(a);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      ui.toast('Saved. Open it to add it to your calendar.', 'info');
      return;
    }
    const url = id === 'google' ? googleCalendarUrl(a) : outlookCalendarUrl(a);
    if (!url) { ui.toast('Could not open the calendar.', 'bad'); return; }
    window.open(url, '_blank', 'noopener,noreferrer');
    ui.toast(`Opening ${id === 'google' ? 'Google Calendar' : 'Outlook'}…`, 'info');
  }

  return (
    <Modal title={apptTitle(a)} onClose={onClose}>
      <div className="vdetail">
        <p className="vdetail__when"><Icon name="calendar" size={20} /> <span>{when}</span></p>
        <span className={`g-badge g-badge--${days != null && days >= 0 && days <= 2 ? 'overdue' : past ? 'upcoming' : 'due'}`}>
          {countdownLabel(a.appt_date)}
        </span>
        {a.location && <p className="vdetail__line"><Icon name="pin" size={20} /> <span>{a.location}</span></p>}
        {a.reason && a.doctor_name && <p className="vdetail__line"><Icon name="notes" size={20} /> <span>{a.reason}</span></p>}
        {a.notes && <p className="vdetail__line vdetail__line--notes"><Icon name="edit" size={20} /> <span><b>Notes:</b> {a.notes}</span></p>}
      </div>
      {!past && (
        <div className="appt__actions">
          {tel && (
            <a className="appt__act" href={tel}>
              <Icon name="phone" size={20} /><span>Call</span>
            </a>
          )}
          {maps && (
            <a className="appt__act" href={maps} target="_blank" rel="noreferrer noopener">
              <Icon name="pin" size={20} /><span>Directions</span>
            </a>
          )}
          <button type="button" className="appt__act" onClick={() => setChoosing(true)} aria-haspopup="dialog">
            <Icon name="calendar" size={20} /><span>Add to calendar</span>
          </button>
        </div>
      )}
      <div className="btn-row">
        <Button variant="ghost" size="sm" icon="edit" onClick={onEdit}>Edit</Button>
        <Button variant="danger" size="sm" icon="trash" onClick={onRemove}>Remove</Button>
      </div>
      {choosing && (
        <Modal title="Add to calendar" onClose={() => setChoosing(false)}>
          <ul className="calpick" role="list">
            {options.map((o) => (
              <li key={o.id}>
                <button type="button" className="calpick__row" onClick={() => addTo(o.id)}>
                  <span className="calpick__ic" aria-hidden="true"><Icon name={o.icon} size={24} /></span>
                  <span className="calpick__txt"><b>{o.title}</b><small>{o.sub}</small></span>
                  <Icon name="chevron" size={20} className="calpick__go" />
                </button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" onClick={() => setChoosing(false)}>Cancel</Button>
        </Modal>
      )}
    </Modal>
  );
}

// The first step of adding: what the visit is for. "Something else" asks for
// it in the person's own words.
const PURPOSES = [
  { label: 'Doctor visit', reason: 'Doctor visit', icon: 'stethoscope', tint: 'blue' },
  { label: 'Lab test', reason: 'Lab test', icon: 'flask', tint: 'violet' },
  { label: 'Dentist', reason: 'Dentist check-up', icon: 'tooth', tint: 'blue' },
  { label: 'Eye exam', reason: 'Eye exam', icon: 'eye', tint: 'violet' },
  { label: 'Pharmacy pickup', reason: 'Pharmacy pickup', icon: 'pill', tint: 'red' },
];
const STEPS = ['What is it for?', 'When is it?', 'Who and where?'];

// Adding a visit, one question at a time. The day starts empty on purpose: a
// pre-filled "today" is easy to save by accident.
function ApptWizard({ onClose, onSaved }) {
  const ui = useUI();
  const [step, setStep] = useState(0);
  const [other, setOther] = useState(false);
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [doctor, setDoctor] = useState('');
  const [loc, setLoc] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const headRef = useRef(null);
  const shown = useRef(0);
  // A new step is a new question: start keyboard and screen reader users on it.
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    headRef.current?.focus();
  }, [step]);

  const goTo = (n) => { setError(''); setStep(n); };
  function next() {
    if (step === 0 && !reason.trim()) { setError('Please type what it is for.'); return; }
    if (step === 1 && !date) { setError('Please choose the day.'); return; }
    goTo(step + 1);
  }
  async function save() {
    setBusy(true);
    try {
      await saveAppointment({ appt_date: date, appt_time: time, doctor_name: doctor.trim(), location: loc.trim(), reason: reason.trim(), notes: notes.trim() });
      ui.toast('Appointment added.');
      onSaved();
    } catch { ui.toast('Could not save.', 'bad'); setBusy(false); }
  }

  const passed = date && daysUntil(date) < 0;
  const footer = (step > 0 || other) && (
    <div className="btn-row">
      {step > 0 && <Button variant="ghost" disabled={busy} onClick={() => goTo(step - 1)}>Back</Button>}
      {step < 2
        ? <Button onClick={next}>Next</Button>
        : <Button disabled={busy} icon={busy ? 'clock' : undefined} onClick={save}>{busy ? 'Saving…' : 'Save'}</Button>}
    </div>
  );

  return (
    <Modal title="Add an appointment" onClose={onClose} footer={footer || undefined}>
      <p className="vwiz__step">Step {step + 1} of {STEPS.length}</p>
      <h3 className="vwiz__q" ref={headRef} tabIndex={-1}>{STEPS[step]}</h3>

      {step === 0 && (
        <>
          <div className="vwiz__list">
            {PURPOSES.map((t) => (
              <button key={t.label} type="button" aria-pressed={!other && reason === t.reason}
                className={`vwiz__b vtint--${t.tint}`}
                onClick={() => { setOther(false); setReason(t.reason); goTo(1); }}>
                <span className="vwiz__ic" aria-hidden="true"><Icon name={t.icon} size={26} stroke={2.2} /></span>
                <span>{t.label}</span>
              </button>
            ))}
            <button type="button" className="vwiz__b vtint--grey" aria-pressed={other}
              onClick={() => { if (!other) { setOther(true); setReason(''); } setError(''); }}>
              <span className="vwiz__ic" aria-hidden="true"><Icon name="more" size={26} stroke={4} /></span>
              <span>Something else</span>
            </button>
          </div>
          {other && (
            <Field label="Type what it is for" error={error}>
              <Input value={reason} autoFocus onChange={(e) => { setReason(e.target.value); setError(''); }} placeholder="e.g. Physio" maxLength={80} />
            </Field>
          )}
        </>
      )}

      {step === 1 && (
        <>
          <Field label="Day" error={error}><Input type="date" value={date} onChange={(e) => { setDate(e.target.value); setError(''); }} /></Field>
          {date && <p className="vwiz__say" role="status">{prettyDate(date)}{passed ? '. This day has already passed.' : ''}</p>}
          <Field label="Time (if you know it)"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </>
      )}

      {step === 2 && (
        <>
          <p className="vwiz__say">{reason.trim()}: {prettyDate(date)}{time ? ` at ${prettyTime(time)}` : ''}</p>
          <Field label="Who are you seeing? (optional)"><Input value={doctor} onChange={(e) => setDoctor(e.target.value)} placeholder="e.g. Dr. Patel" maxLength={60} /></Field>
          <Field label="Where is it? (optional)"><Input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="e.g. Riverside Clinic" maxLength={80} /></Field>
          <Field label="Notes (optional)" hint="Questions to ask, what to bring."><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></Field>
        </>
      )}
    </Modal>
  );
}

// Changing a saved visit: everything on one page, already filled in.
function ApptForm({ appt, onClose, onSaved }) {
  const ui = useUI();
  const [date, setDate] = useState(appt.appt_date || localDateStr());
  const [time, setTime] = useState(appt.appt_time || '');
  const [doctor, setDoctor] = useState(appt.doctor_name || '');
  const [loc, setLoc] = useState(appt.location || '');
  const [reason, setReason] = useState(appt.reason || '');
  const [notes, setNotes] = useState(appt.notes || '');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!date) { ui.toast('Please choose a date.', 'bad'); return; }
    setBusy(true);
    try {
      await saveAppointment({ id: appt.id, appt_date: date, appt_time: time, doctor_name: doctor.trim(), location: loc.trim(), reason: reason.trim(), notes: notes.trim() });
      ui.toast('Appointment updated.');
      onSaved();
    } catch { ui.toast('Could not save.', 'bad'); setBusy(false); }
  }

  return (
    <Modal title="Edit appointment" onClose={onClose}>
      <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label="Time (optional)"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
      <Field label="Doctor"><Input value={doctor} onChange={(e) => setDoctor(e.target.value)} placeholder="e.g. Dr. Patel" maxLength={60} /></Field>
      <Field label="Location"><Input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="e.g. Riverside Clinic" maxLength={80} /></Field>
      <Field label="Reason"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Check-up" maxLength={80} /></Field>
      <Field label="Notes (optional)" hint="Questions to ask, what to bring."><Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} /></Field>
      <div className="btn-row" style={{ marginTop: 8 }}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button disabled={busy} icon={busy ? 'clock' : undefined} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</Button>
      </div>
    </Modal>
  );
}
