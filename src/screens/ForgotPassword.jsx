import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { supabase } from '../lib/supabase.js';

// "I forgot my password" — step one. Sends the recovery email and then says,
// plainly, exactly what will land in the inbox and what to do with it.
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const address = email.trim().toLowerCase();
    if (!address || !address.includes('@')) { setError('Please type the email address you sign in with.'); return; }
    setBusy(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    // Deliberately not reporting "no such account": that would let anyone check
    // whether a given person uses MyDay. The confirmation below is the same
    // either way.
    if (err && !/user not found/i.test(err.message || '')) {
      setError(/rate|too many/i.test(err.message || '')
        ? 'We have sent a few emails already. Please wait a little while and try again.'
        : 'We could not send the email just now. Please check your internet and try again.');
      return;
    }
    setSent(true);
  }

  return (
    <div className="ob">
      <header className="ob__top">
        <button type="button" className="ob-back" onClick={() => navigate('/signin')}><Icon name="back" size={22} /> Back</button>
        <span />
      </header>
      <main className="ob__body">
        <div className="ob__col">
          {sent ? (
            <>
              <div className="ob__art" aria-hidden="true"><Icon name="mail" size={34} /></div>
              <h1 className="ob__title">Check your email</h1>
              <p className="ob__lead">
                If there's a MyDay account for <b>{email.trim().toLowerCase()}</b>, an email from MyDay is on its way.
              </p>
              <div className="ob__card">
                <ol className="ob-steps">
                  <li>Open your email app.</li>
                  <li>Find the message from MyDay. If it isn't there, look in Junk or Spam.</li>
                  <li>Tap the link inside it. You'll be able to choose a new password.</li>
                </ol>
                <p className="ob__text" style={{ marginTop: 16 }}>The link works for one hour. You can close this page.</p>
                <div className="ob__actions">
                  <button type="button" className="btn btn--primary btn--full" onClick={() => navigate('/signin')}>Back to sign in</button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="ob__mark" aria-hidden="true"><Icon name="lock" size={34} /></div>
              <h1 className="ob__title">Forgot your password?</h1>
              <p className="ob__lead">
                That's alright — it happens. Type the email address you use for MyDay and we'll send you a link to
                choose a new password.
              </p>
              <form className="ob__card" onSubmit={submit}>
                <div className="field">
                  <label className="field__label" htmlFor="forgot-email">Email</label>
                  <input id="forgot-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com" autoComplete="email" autoFocus
                    aria-invalid={error ? true : undefined} aria-describedby={error ? 'forgot-error' : undefined} />
                </div>
                {error && <div className="ob__err" id="forgot-error" role="alert"><Icon name="alert" size={20} /><span>{error}</span></div>}
                <div className="ob__actions">
                  <button type="submit" className="btn btn--primary btn--full" disabled={busy}>
                    {busy ? 'Sending...' : 'Send me a link'}
                  </button>
                </div>
              </form>
              <p className="ob__switch">Remembered it? <button type="button" onClick={() => navigate('/signin')}>Sign in</button></p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
