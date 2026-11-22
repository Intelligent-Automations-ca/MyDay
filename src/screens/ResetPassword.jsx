import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { supabase } from '../lib/supabase.js';
import { describeResetError } from '../lib/authErrors.js';

// "I forgot my password" — step two, reached from the emailed link. Opening
// that link signs the person in temporarily, so this screen is shown ahead of
// the app until they have actually chosen a new password.
export default function ResetPassword({ ready, onDone }) {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  // The link's sign-in turned out not to be valid after all (used, expired).
  const [expired, setExpired] = useState(false);

  // Leave the half-finished reset behind (recovery mode and any dead session)
  // so the "forgot password" page can actually be reached.
  async function startOver() {
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    onDone?.();
    navigate('/forgot');
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Please choose a password of at least 8 characters.'); return; }
    if (password !== confirm) { setError('The two passwords are not the same. Please type them again.'); return; }
    setBusy(true);
    // The form can show before the link's sign-in has finished (or after it
    // failed); check there really is one, rather than failing on save.
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setBusy(false); setExpired(true); return; }
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      console.warn('Password reset failed:', err.code, err.status, err.message);
      const r = describeResetError(err);
      if (r.kind === 'expired') { setExpired(true); return; }
      setError(r.message);
      return;
    }
    setDone(true);
    onDone?.();
  }

  return (
    <div className="ob">
      <header className="ob__top"><span /></header>
      <main className="ob__body">
        <div className="ob__col">
          {done ? (
            <>
              <div className="ob__art ob__art--good" aria-hidden="true"><Icon name="check" size={34} /></div>
              <h1 className="ob__title">Your new password is saved</h1>
              <p className="ob__lead">You're signed in. Use this password next time.</p>
              <div className="ob__actions">
                <button type="button" className="btn btn--primary btn--full" onClick={() => navigate('/')}>Go to MyDay</button>
              </div>
            </>
          ) : !ready || expired ? (
            <>
              <div className="ob__art" aria-hidden="true"><Icon name="clock" size={34} /></div>
              <h1 className="ob__title">This link isn't active</h1>
              <p className="ob__lead">
                Password links stop working after an hour, and after they've been used once. Ask for a fresh one and
                open it as soon as it arrives.
              </p>
              <div className="ob__actions">
                <button type="button" className="btn btn--primary btn--full" onClick={startOver}>Send me a new link</button>
              </div>
            </>
          ) : (
            <>
              <div className="ob__mark" aria-hidden="true"><Icon name="lock" size={34} /></div>
              <h1 className="ob__title">Choose a new password</h1>
              <p className="ob__lead">
                Pick something you'll remember — at least 8 characters, with letters and a number.
              </p>
              <form className="ob__card" onSubmit={submit}>
                <div className="field">
                  <label className="field__label" htmlFor="reset-password">New password</label>
                  <div className="ob-passwrap">
                    <input id="reset-password" className="input" type={show ? 'text' : 'password'} value={password}
                      onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" autoFocus
                      aria-invalid={error ? true : undefined} aria-describedby={error ? 'reset-error' : undefined} />
                    <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}><Icon name="eye" size={22} /></button>
                  </div>
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="reset-confirm">Type it once more</label>
                  <input id="reset-confirm" className="input" type={show ? 'text' : 'password'} value={confirm}
                    onChange={(e) => setConfirm(e.target.value)} placeholder="The same password again" autoComplete="new-password"
                    aria-invalid={error ? true : undefined} aria-describedby={error ? 'reset-error' : undefined} />
                </div>
                {error && <div className="ob__err" id="reset-error" role="alert"><Icon name="alert" size={20} /><span>{error}</span></div>}
                <div className="ob__actions">
                  <button type="submit" className="btn btn--primary btn--full" disabled={busy}>
                    {busy ? 'Saving...' : 'Save my new password'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
