import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { Avatar } from './ui.jsx';
import { useDialog } from '../hooks/useDialog.js';
import { useApp } from '../context/AppContext.jsx';
import { useInstallPrompt } from '../hooks/useInstallPrompt.js';
import { TEXT_SIZES, modeOf, nextMode, themeForMode } from '../lib/appearance.js';
import { todaysDoses } from '../lib/db.js';
import { summarise } from '../lib/doseState.js';
import { useOnline } from '../hooks/useOnline.js';
import { deliveryStatus } from '../lib/notifications.js';
import { pushSupported } from '../lib/push.js';
import { platformTag } from '../lib/guardian.js';
import { listAccountGuardians } from '../lib/guardianAccount.js';

// What this device can say about phone alerts, in a few honest words. It never
// says alerts "work": only a test alert that the person sees can show that,
// and that check lives in Alerts & reminders.
export function alertSummary({ supported, permission, installed, platform, subscribed }) {
  const s = deliveryStatus({ supported, permission, installed, platform });
  if (s.code === 'unsupported') return { tone: 'warn', label: 'Not supported here', action: 'See why' };
  if (s.code === 'blocked') return { tone: 'warn', label: 'Blocked on this device', action: 'Fix it' };
  if (!s.ok) return { tone: 'warn', label: 'Setup needed', action: 'Set up' };
  if (subscribed === false) return { tone: 'warn', label: 'Setup needed', action: 'Set up' };
  if (subscribed == null) return { tone: 'info', label: 'Checking this device…', action: 'Open' };
  return { tone: 'ok', label: 'Allowed on this device', action: 'Check' };
}

// Is this browser signed up with the push service? null while unknown.
function useSubscribed() {
  const [subscribed, setSubscribed] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (!pushSupported()) { if (live) setSubscribed(false); return; }
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg ? await reg.pushManager.getSubscription() : null;
        if (live) setSubscribed(!!sub);
      } catch { if (live) setSubscribed(false); }
    })();
    return () => { live = false; };
  }, []);
  return subscribed;
}

// The Mode tile names the mode in words, so nobody has to read an icon.
// "System" is the stored id; people see "Match phone".
const MODE_UI = {
  system: { word: 'Match phone', icon: 'monitor' },
  light: { word: 'Light', icon: 'sun' },
  dark: { word: 'Dark', icon: 'moon' },
};
export function modeTile(theme) {
  const mode = modeOf(theme);
  return { mode, ...MODE_UI[mode], next: MODE_UI[nextMode(theme)].word };
}

// The short line under the person's name: how the day is going and whether
// this device is online. `day` is summarise() output, or null while loading or
// when today's doses could not be read. Counts only: never a medicine name,
// because this panel can be seen over someone's shoulder.
export function dayStatus(day, online) {
  const net = online ? 'Online' : 'Not connected';
  // No medicine today: no dose line. Only a lost connection is worth a word.
  if (!day || day.total === 0) return online ? '' : net;
  const doses = (n) => `${n} dose${n === 1 ? '' : 's'}`;
  let line;
  if (day.overdue > 0) line = `${doses(day.overdue)} overdue`;
  else if (day.allTaken || day.toTake === 0) line = 'All done for today';
  else line = `${doses(day.toTake)} left today`;
  return `${line} · ${net}`;
}

// Today's doses, summarised. null until loaded, and stays null if loading
// fails (offline, signed out) so the panel simply leaves the count out.
function useToday(windowMinutes) {
  const [day, setDay] = useState(null);
  useEffect(() => {
    let live = true;
    todaysDoses().then((d) => { if (live) setDay(summarise(d, { windowMinutes })); }).catch(() => {});
    return () => { live = false; };
  }, [windowMinutes]);
  return day;
}

function Tile({ icon, title, sub, tone, onClick, label }) {
  return (
    <li>
      <button type="button" className={`qs__tile${tone ? ` qs__tile--${tone}` : ''}`} onClick={onClick} aria-label={label}>
        <span className="qs__tile-ic" aria-hidden="true"><Icon name={icon} size={26} /></span>
        <span className="qs__tile-t">{title}</span>
        {sub && <span className="qs__tile-sub">{sub}</span>}
      </button>
    </li>
  );
}

// Quick settings: a panel that drops from the top Settings button. Text size
// (changed most), a grid of big labelled tiles for the next most common
// things, and the way into everything else. The only health detail is a dose
// count; no medicine names.
export function QuickSettings({ onClose }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const { profile, textSize, setTextSize, theme, setTheme } = useApp();
  const { installed } = useInstallPrompt();
  const subscribed = useSubscribed();
  const online = useOnline();
  const day = useToday(profile?.alert_window_minutes ?? 120);
  const [watching, setWatching] = useState([]);
  useDialog(ref, { onEscape: onClose });
  useEffect(() => { listAccountGuardians().then((w) => setWatching(w || [])).catch(() => {}); }, []);

  const go = (to, state) => { onClose(); navigate(to, state ? { state } : undefined); };
  const sizeIdx = Math.max(0, TEXT_SIZES.findIndex((t) => t.id === textSize));
  const alerts = alertSummary({
    supported: pushSupported(),
    permission: typeof Notification !== 'undefined' ? Notification.permission : 'default',
    installed, platform: platformTag(), subscribed,
  });
  const mode = modeTile(theme);
  const status = dayStatus(day, online);
  const hasMeds = !!day && day.total > 0;
  const firstName = (profile?.full_name || 'You').split(' ')[0];

  return createPortal(
    <div className="qs-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="qs" role="dialog" aria-modal="true" aria-labelledby="qs-title">
        <div className="qs__head">
          <h2 className="qs__title" id="qs-title">Quick settings</h2>
          <button type="button" className="qs__close" aria-label="Close quick settings" onClick={onClose}>
            <Icon name="close" size={22} stroke={2.4} />
          </button>
        </div>

        <button type="button" className="qs__who"
          onClick={() => (hasMeds ? go('/medication') : go('/profile', { editProfile: true }))}
          aria-label={`${firstName}${status ? `. ${status}` : ''}. Open ${hasMeds ? 'Medication' : 'my profile'}`}>
          <Avatar name={profile?.full_name} color={profile?.avatar_color} size={44} src={profile?.avatar_url} />
          <span className="qs__who-main">
            <span className="qs__who-name" translate="no">{firstName}</span>
            <span className={`qs__who-role${online ? '' : ' qs__who-role--off'}`}>{status || 'My profile'}</span>
          </span>
          <Icon name="chevron" size={20} />
        </button>

        <div className="qs__group" role="group" aria-labelledby="qs-text">
          <h3 className="qs__label" id="qs-text">Text size</h3>
          <div className="qs__size">
            <button type="button" className="qs__size-btn" disabled={sizeIdx === 0}
              aria-label="Smaller text" onClick={() => setTextSize(TEXT_SIZES[sizeIdx - 1].id)}>A−</button>
            <span className="qs__size-now" role="status">{TEXT_SIZES[sizeIdx].name}</span>
            <button type="button" className="qs__size-btn qs__size-btn--up" disabled={sizeIdx === TEXT_SIZES.length - 1}
              aria-label="Larger text" onClick={() => setTextSize(TEXT_SIZES[sizeIdx + 1].id)}>A+</button>
          </div>
        </div>

        <ul className="qs__grid">
          <Tile icon={mode.icon} title={mode.word} sub="Screen"
            label={`Screen: ${mode.word}. Tap for ${mode.next}`}
            onClick={() => setTheme(themeForMode(nextMode(theme), theme))} />
          <Tile icon="bell" title="Alerts" tone={alerts.tone}
            sub={alerts.tone === 'ok' ? '✓ On' : alerts.label}
            label={`Phone alerts: ${alerts.label}. ${alerts.action}`}
            onClick={() => go('/profile', { open: 'alerts' })} />
          <Tile icon="plus" title="Add medicine" onClick={() => go('/medication', { add: 'med' })} />
          <Tile icon="chat" title="Ask about a medicine" onClick={() => go('/medication/ask')} />
          <Tile icon="help" title="Help" onClick={() => go('/help')} />
          <Tile icon="user" title="Edit profile" onClick={() => go('/profile', { editProfile: true })} />
        </ul>

        {watching.length > 0 && (
          <ul className="qs__links">
            <li>
              <button type="button" className="qs__link" onClick={() => go('/guardian')}>
                <Icon name="users" size={24} /> <span>Caregiver dashboard</span> <Icon name="chevron" size={20} />
              </button>
            </li>
          </ul>
        )}

        <button type="button" className="qs__all" onClick={() => go('/profile')}>
          <Icon name="gear" size={22} /> All settings
        </button>
      </div>
    </div>,
    document.body,
  );
}
