import { useEffect, useState } from 'react';
import { GuardianCodeEntry } from '../components/GuardianCodeEntry.jsx';
import { Icon } from '../components/Icon.jsx';
import { InstallButton } from '../components/InstallButton.jsx';
import { useInstallPrompt } from '../hooks/useInstallPrompt.js';
import { supabase } from '../lib/supabase.js';
import { pushSupported, enablePush } from '../lib/push.js';
import { markGuardianDevice } from '../lib/guardian.js';

// Calls the guardian-join edge function and normalises errors. On a non-2xx the
// function's JSON body arrives via error.context (a Response), so read the real
// message ("expired", "not recognised") instead of a generic failure.
async function callGuardianJoin(body) {
  const { data, error } = await supabase.functions.invoke('guardian-join', { body });
  if (error) {
    let msg = '';
    try { msg = (await error.context.json())?.error; } catch { /* body wasn't JSON */ }
    return { error: msg || 'We could not reach MyDay. Please check your internet and try again.' };
  }
  if (data?.error) return { error: data.error };
  return { data };
}

// Public page a helper opens on their OWN device. They are a different person
// with no MyDay account, so this screen talks only to the unauthenticated
// `guardian-join` edge function. Two ways in:
//   /guardian                  -> type the 6-digit code read out to you
//   /guardian?invite=<token>   -> opened from a shared link
export default function GuardianJoin() {
  const linkToken = new URLSearchParams(window.location.search).get('invite') || '';
  // code | loading | invalid | ready | saving | done
  const [status, setStatus] = useState(linkToken ? 'loading' : 'code');
  const [info, setInfo] = useState(null);          // { patient_name, guardian_name }
  const [credential, setCredential] = useState(linkToken ? { token: linkToken } : null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [checkingCode, setCheckingCode] = useState(false);

  // Link route: look the invite up straight away.
  useEffect(() => {
    if (!linkToken) return;
    let alive = true;
    (async () => {
      const { data, error: err } = await callGuardianJoin({ action: 'info', token: linkToken });
      if (!alive) return;
      if (err) { setStatus('invalid'); setError(err); return; }
      setInfo(data);
      setName(data.guardian_name || '');
      setStatus('ready');
    })();
    return () => { alive = false; };
  }, [linkToken]);

  // Code route: the helper typed six digits.
  async function submitCode(code) {
    setError('');
    setCheckingCode(true);
    const { data, error: err } = await callGuardianJoin({ action: 'info', code });
    setCheckingCode(false);
    if (err) { setError(err); setStatus('code'); return; }
    setCredential({ code });
    setInfo(data);
    setName(data.guardian_name || '');
    setStatus('ready');
  }

  async function turnOn() {
    setError('');
    setStatus('saving');
    try {
      const sub = await enablePush();
      const subscription = sub.toJSON ? sub.toJSON() : sub;
      const { error: err } = await callGuardianJoin({ action: 'subscribe', ...credential, name: name.trim(), subscription });
      if (err) throw new Error(err);
      markGuardianDevice();
      setStatus('done');
    } catch (e) {
      setError(e.message || 'Could not turn on alerts. Please try again.');
      setStatus('ready');
    }
  }

  const patient = info?.patient_name || 'Someone';

  return (
    <div className="ob">
      <header className="ob__top">
        <a className="ob-back" href="/?home=1"><Icon name="back" size={22} /> Back</a>
        <span />
      </header>

      <main className="ob__body">
        <div className="ob__col">
          <div className="ob__mark" aria-hidden="true"><Icon name="pulse" size={34} /></div>
          <div className="ob__card">
            {status === 'code' && <CodeEntry error={error} busy={checkingCode} onSubmit={submitCode} />}

            {status === 'loading' && <p className="ob__text" role="status">Checking…</p>}

            {status === 'invalid' && (
              <>
                <h1 className="ob__q">This invite isn't active</h1>
                <p className="ob__text">{error}</p>
                <p className="ob__text">Ask the person who invited you to open MyDay and make a new code.</p>
                <button type="button" className="btn btn--primary btn--full"
                  onClick={() => { setError(''); setStatus('code'); }}>Type a code instead</button>
              </>
            )}

            {status === 'done' && (
              <div className="ob__card--center">
                <div className="ob__art ob__art--good" aria-hidden="true"><Icon name="check" size={34} /></div>
                <h1 className="ob__q">You're all set</h1>
                <p className="ob__text">
                  This device is registered for alerts about {patient}. Your device settings and connection affect whether they appear.
                </p>
                <p className="ob__text">
                  Keep MyDay on your home screen and allow notifications in your device settings. Registration does not confirm that an alert has been received.
                </p>
              </div>
            )}

            {(status === 'ready' || status === 'saving') && (
              <ConnectStep patient={patient} name={name} setName={setName} error={error}
                saving={status === 'saving'} onTurnOn={turnOn} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function CodeEntry({ error, busy, onSubmit }) {
  return <>
    <h1 className="ob__q">Enter your code</h1>
    <p className="ob__text">Ask the person you are helping to open Profile → Invite a guardian and read you their code.</p>
    <GuardianCodeEntry error={error} busy={busy} onSubmit={onSubmit} />
  </>;
}

// Second step: confirm who you are, install MyDay, then switch alerts on.
// Installing is not optional window-dressing here: until MyDay is on the home
// screen the operating system shows these alerts as coming from the browser,
// and on an iPad it refuses to deliver them at all.
function ConnectStep({ patient, name, setName, error, saving, onTurnOn }) {
  const { installed } = useInstallPrompt();
  const [override, setOverride] = useState(false);
  const canEnable = installed || override;

  if (!pushSupported()) {
    return (
      <>
        <h1 className="ob__q">{patient} invited you</h1>
        <p className="ob__text">
          This browser can't show alerts. On an iPad or iPhone, tap the Share button in Safari, choose
          “Add to Home Screen”, then open MyDay from your home screen and enter the code again.
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className="ob__q">{patient} invited you</h1>
      <p className="ob__text">
        MyDay can send alerts about untaken doses for {patient} using the saved alert timing, plus a daily summary if enabled.
      </p>
      <div className="field">
        <label className="field__label" htmlFor="join-name">Your name</label>
        <input id="join-name" className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Sarah" autoComplete="name" />
      </div>

      {installed ? (
        <p className="join-ok"><Icon name="check" size={20} /> MyDay is installed on this device.</p>
      ) : (
        <div className="join-gate">
          <div className="join-gate__t"><Icon name="download" size={20} /> First, add MyDay to this device</div>
          <p className="join-gate__d">
            Install MyDay to show alerts under its name. iPhone and iPad require the home screen app for push alerts. Permission, device settings and a connection are also needed.
          </p>
          <InstallButton className="btn btn--soft btn--full" label="Add MyDay to this device" iconSize={20} />
          <button type="button" className="join-gate__skip" onClick={() => setOverride(true)}>
            I can't do this — turn on alerts in the browser anyway
          </button>
        </div>
      )}

      {error && <div className="ob__err" role="alert"><Icon name="alert" size={20} /><span>{error}</span></div>}
      <p className="guardian-code__hint" style={{ marginTop: 16 }}>Enter your name and install MyDay, or choose the browser option, before turning on alerts.</p>
      <button type="button" className="btn btn--primary btn--full"
        onClick={onTurnOn} disabled={saving || !canEnable || !name.trim()}>
        {saving ? 'Turning on…' : 'Turn on alerts'}
      </button>
    </>
  );
}
