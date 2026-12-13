import { useState } from 'react';
import { Icon } from './Icon.jsx';
import { TimePicker } from './MedicineWizard.jsx';
import { prettyTime, prettyClock } from '../lib/format.js';
import { doseState, canMarkTaken, unlocksAt, doseTiming, lateWords, takenTimeFor, STATE_UI } from '../lib/doseState.js';
import { medIcon } from '../lib/medIcon.js';

// Fixed choices, not a text box. "I already took it" is recorded as taken
// via "I took it earlier"; it is not a reason to skip.
const SKIP_REASONS = ['Doctor said to stop', 'I felt unwell', 'I ran out'];

// One dose as a single calm row: the medicine, how much, when, and one button
// on the right. State comes from doseState(), the same function Home, the
// calendar and the guardian dashboard use, so this row can never disagree
// with the counters elsewhere.
//
// The wording records what happened; it never tells anyone to take a
// medicine. A dose in its window offers "Record as taken". A dose whose window
// has passed says "Dose not recorded" and offers "Review dose": two taps in
// all. Review opens a short box with the time it was taken (the scheduled
// time, ready to change) and one Submit button, plus a small "Not today" —
// never a prompt to take it late. A recorded dose can be removed if it was a
// mistake. A dose that is not due yet carries a small "Upcoming" tag, not a
// button, so a long day of medicines stays short on screen.
//
// Everything that is not "mark as taken" — "I took it earlier", "Not today",
// the instructions, why a later dose cannot be marked yet — sits one tap
// away: tap the medicine to open it. `simple` (Home) leaves that out, and
// `readOnly` (a past day) shows the record only. `lateMark` (yesterday) adds
// one thing to a read-only row: "Record as taken", with the time it was taken.
//
// Every row says when the dose was due and, once taken, when it was taken,
// with an "On time" or "Late by …" tag so the day reads at a glance.
export function DoseRow({ dose, actions, windowMinutes, simple, readOnly, lateMark }) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [earlier, setEarlier] = useState(false);
  // Review dose: the time it was taken, starting at the scheduled time.
  const [reviewAt, setReviewAt] = useState(() => String(dose.scheduled_time || '').slice(0, 5));
  const m = dose.medication || {};
  const st = doseState(dose, { windowMinutes });
  const ui = STATE_UI[st];
  const markable = canMarkTaken(dose, { windowMinutes });
  const unlock = unlocksAt(dose);
  const busy = actions?.pending.has(dose.id);
  const name = dose.name_snapshot || m.name || 'Medicine';
  // What was recorded at the time, if the medicine has been edited since.
  const doseText = dose.dose_snapshot || m.dose;
  const time = prettyTime(dose.scheduled_time);
  const settled = st === 'taken' || st === 'skipped';
  const expandable = !simple && !readOnly;
  const detailsId = `dose-more-${dose.id}`;
  // Colour plus an icon plus a word, never colour alone: the states that need
  // noticing get a chip of their own under the time.
  const prn = !!dose.as_needed;
  const flag = !prn && ['missed', 'overdue', 'due', 'skipped', 'upcoming'].includes(st);
  const timing = doseTiming(dose, { windowMinutes });
  // "Record as taken" is too long to sit beside the name; it goes under the times.
  const actBelow = !!lateMark && !settled;
  const takenClock = st === 'taken' && dose.taken_at ? prettyClock(new Date(dose.taken_at)) : null;

  // The tap target is the medicine itself (icon, name, amount). The times
  // and tags sit under it, outside the button, so the button stays short
  // enough to scroll clear of the bars even at the largest text size.
  const head = (
    <>
      <span className="drow__ic" style={{ '--med': m.color || '#2563a8' }} aria-hidden="true"><Icon name={medIcon(m)} size={22} /></span>
      <span className="drow__main">
        <span className="drow__name"><span translate="no">{name}</span>
          {expandable && <Icon name="chevron" size={18} className={`drow__chev${open ? ' is-open' : ''}`} />}</span>
        {doseText && <span className="drow__dose">{doseText}{m.strength ? ` · ${m.strength} strength` : ''}</span>}
      </span>
    </>
  );
  const info = (
    <div className="drow__info">
      <span className="drow__times">
        {!prn && (
          <span className="drow__time">
            <Icon name="clock" size={17} /> <span><span className="drow__tl">Scheduled</span> {time}</span>
          </span>
        )}
        {takenClock && (
          <span className="drow__time drow__time--taken">
            <Icon name="check" size={17} stroke={2.6} /> <span><span className="drow__tl">Taken</span> {takenClock}</span>
          </span>
        )}
      </span>
      {(flag || timing || prn) && (
        <span className="drow__flags">
          {flag && <span className={`drow__flag drow__flag--${ui.tone}`}><Icon name={ui.icon} size={14} stroke={2.6} /> {ui.label}</span>}
          {timing && (timing.onTime
            ? <span className="drow__flag drow__flag--ontime"><Icon name="check" size={14} stroke={2.6} /> On time</span>
            : <span className="drow__flag drow__flag--late"><Icon name="clock" size={14} stroke={2.6} /> Late by {lateWords(timing.lateMinutes)}</span>)}
          {prn && <span className="drow__flag drow__flag--skipped"><Icon name="info" size={14} stroke={2.6} /> {STATE_UI.prn.label}</span>}
        </span>
      )}
    </div>
  );

  let action = null;
  if (st === 'taken') {
    action = <span className="drow__done"><span className="drow__tick"><Icon name="check" size={18} stroke={2.8} /></span>Taken</span>;
  } else if (!readOnly && st === 'missed' && expandable) {
    // The window has passed. Opening the row lets them record the real time
    // they took it, or "Not today"; it is a review, not a prompt to take it.
    action = (
      <button type="button" className="drow__take drow__take--review" disabled={busy} aria-expanded={open} aria-controls={detailsId}
        aria-label={`Review dose: ${name}, ${time}, not recorded`} onClick={() => setOpen((v) => !v)}>
        <Icon name={busy ? 'clock' : 'edit'} size={20} /> {busy ? 'Saving…' : 'Review dose'}
      </button>
    );
  } else if (!readOnly && markable) {
    action = (
      <button type="button" className="drow__take" disabled={busy}
        aria-label={`Record as taken: ${name}, ${time} dose`} onClick={() => actions.take(dose)}>
        <Icon name={busy ? 'clock' : 'check'} size={20} stroke={2.6} /> {busy ? 'Saving…' : 'Record as taken'}
      </button>
    );
  } else if (lateMark && !settled && st !== 'skipped') {
    // Yesterday: "I took it, I just forgot to tap" — recorded with the real time.
    action = (
      <button type="button" className="drow__take drow__take--later" disabled={busy}
        aria-label={`Record as taken: ${name}, ${time} dose`} onClick={() => setEarlier(true)}>
        <Icon name={busy ? 'clock' : 'check'} size={20} /> {busy ? 'Saving…' : 'Record as taken'}
      </button>
    );
  }
  // Not due yet: no button. The "Upcoming" tag says so, and tapping the
  // medicine opens the row, which says when it can be recorded.

  return (
    <li className={`drow drow--${ui.tone}${open ? ' is-open' : ''}`}>
      <div className="drow__row">
        {expandable
          ? <button type="button" className="drow__btn" aria-expanded={open} aria-controls={detailsId}
            onClick={() => setOpen((v) => !v)}>{head}<span className="sr-only">, {time}: more options</span></button>
          : <div className="drow__btn">{head}</div>}
        {action && !actBelow && <div className="drow__act">{action}</div>}
      </div>
      {info}
      {action && actBelow && <div className="drow__act drow__act--below">{action}</div>}

      {expandable && open && (
        <div className="drow__more" id={detailsId}>
          {st === 'skipped' && (
            <p className="drow__note">{dose.skip_reason ? `Not today: ${dose.skip_reason}` : 'Marked as not needed today'}</p>
          )}
          {m.instructions && <p className="drow__note">{m.instructions}</p>}
          {m.note && <p className="drow__note">{m.note}</p>}
          {st === 'missed' && !asking && (
            // Review dose: check the time, Submit, done.
            <form className="drow__review" onSubmit={(e) => {
              e.preventDefault();
              setOpen(false);
              actions.take(dose, takenTimeFor(dose, reviewAt || null));
            }}>
              <label className="drow__review-l" htmlFor={`taken-at-${dose.id}`}>Taken at</label>
              <input type="time" id={`taken-at-${dose.id}`} className="drow__review-time" value={reviewAt}
                onChange={(e) => setReviewAt(e.target.value)} />
              <button type="submit" className="drow__take drow__submit" disabled={busy}>
                <Icon name={busy ? 'clock' : 'check'} size={20} stroke={2.6} /> {busy ? 'Saving…' : 'Submit'}
              </button>
            </form>
          )}
          {!settled && !markable && (
            // A status, not an instruction, so it never looks like a stuck button.
            <div className="dose__locked" role="status">
              <span className="dose__locked-ic" aria-hidden="true"><Icon name="clock" size={20} /></span>
              <span>
                <b>{unlock ? `Available at ${prettyClock(unlock)}` : 'Not due yet'}</b>
                <small>Nothing to do until then.</small>
              </span>
            </div>
          )}
          {!settled && !asking && (
            <div className="drow__opts">
              {markable && st !== 'missed' && (
                <button type="button" className="dose__skip" disabled={busy} onClick={() => setEarlier(true)}>
                  <Icon name="clock" size={18} /> I took it earlier
                </button>
              )}
              <button type="button" className="dose__skip" disabled={busy} onClick={() => setAsking(true)}>
                <Icon name="minus" size={18} /> Not today
              </button>
            </div>
          )}
          {settled && actions?.undo && (
            <div className="drow__opts">
              <button type="button" className="dose__skip" disabled={busy} onClick={() => actions.undo(dose)}>
                <Icon name="refresh" size={18} /> Remove this record
              </button>
            </div>
          )}
          {!settled && asking && (
            <div className="dose__why">
              <p className="dose__whyq" id={`why-${dose.id}`}>Why not today?</p>
              <div className="dose__reasons" role="group" aria-labelledby={`why-${dose.id}`}>
                {SKIP_REASONS.map((r) => (
                  <button type="button" key={r} className="dose__reason"
                    onClick={() => { setAsking(false); actions.skip(dose, r); }}>{r}</button>
                ))}
                <button type="button" className="dose__reason"
                  onClick={() => { setAsking(false); actions.skip(dose, ''); }}>Another reason</button>
              </div>
              <button type="button" className="dose__skip" onClick={() => setAsking(false)}>Never mind</button>
            </div>
          )}
        </div>
      )}
      {earlier && (
        <TimePicker title="When did you take it?" initial={dose.scheduled_time}
          onCancel={() => setEarlier(false)}
          onPick={(t) => { setEarlier(false); actions.take(dose, takenTimeFor(dose, t)); }} />
      )}
    </li>
  );
}

// One button for a day with several doses to record: due, past due and not
// recorded, all at once, with one Undo. Shown only when there are two or more,
// so a single dose keeps its own button and nothing is duplicated.
export function RecordAll({ doses, actions, windowMinutes }) {
  const n = doses?.length || 0;
  if (n < 2 || !actions?.takeAll) return null;
  const busy = doses.some((d) => actions.pending.has(d.id));
  return (
    <button type="button" className="drow__take record-all" disabled={busy}
      onClick={() => actions.takeAll(doses, { windowMinutes })}>
      <Icon name={busy ? 'clock' : 'check'} size={20} stroke={2.6} /> {busy ? 'Saving…' : `Record all ${n} as taken`}
    </button>
  );
}
