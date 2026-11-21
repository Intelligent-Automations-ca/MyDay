import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import { Icon } from '../components/Icon.jsx';
import { GoogleButton } from '../components/GoogleButton.jsx';

// Helpers can join with a code and also create their own account. One account
// can track its own medicines and watch the people who invited it.
const STEPS_SELF = ['who', 'age', 'account'];
const STEPS_HELPER = ['who', 'help', 'age', 'account'];
const AGE_CHIPS = [55, 60, 65, 70, 75, 80, 85, 90, 95];

export default function Onboarding() {
  const { signUp } = useApp();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  // "Set up for a parent" on the landing page arrives with ?for=other, so the
  // caregiver choice is already ticked (they can still switch it).
  const [forWhom, setForWhom] = useState(params.get('for') === 'other' ? 'other' : '');     // 'self' | 'other'
  const [age, setAge] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const self = forWhom === 'self';
  const steps = forWhom === 'other' ? STEPS_HELPER : STEPS_SELF;
  const TOTAL = steps.length;
  const stepId = steps[step];
  const subj = self ? 'you' : 'they';
  const poss = self ? 'your' : 'their';

  function next() { setError(''); setStep((s) => Math.min(TOTAL - 1, s + 1)); }
  function back() { setError(''); step === 0 ? navigate('/') : setStep((s) => s - 1); }

  async function finish() {
    setError('');
    if (!email.trim() || !password) { setError('Please enter your email and a password.'); return; }
    if (password.length < 8) { setError('Please choose a password of at least 8 characters.'); return; }
    if (!/[0-9]/.test(password) || !/[a-zA-Z]/.test(password)) { setError('Please use letters and at least one number in your password.'); return; }
    setBusy(true);
    try {
      await signUp(email, password, name, { for_whom: forWhom, age: age ? parseInt(age, 10) : null });
      // success -> AppContext sets the user and the app loads automatically
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  const errBox = error && <div className="ob__err" id="ob-error" role="alert"><Icon name="alert" size={20} /><span>{error}</span></div>;
  const errProps = error ? { 'aria-describedby': 'ob-error' } : {};

  return (
    <div className="ob">
      <main className="ob__body ob__body--steps">
        <div className="ob__col" key={step}>
          <div className="ob__mark ob__mark--sm" aria-hidden="true"><Icon name="pulse" size={28} /></div>
          <div className="ob-progress">
            <div className="ob__step">Step {step + 1} of {TOTAL}</div>
            <div className="ob__bar" aria-hidden="true"><i style={{ width: `${((step + 1) / TOTAL) * 100}%` }} /></div>
          </div>

          {stepId === 'who' && (
            <>
              <h1 className="ob__title">Who is MyDay for?</h1>
              <div className="ob__card">
                <div className="ob-choices">
                  <Choice active={forWhom === 'self'} onClick={() => { setForWhom('self'); }} icon="user" title="It's for me" sub="I want to manage my own health." />
                  <Choice active={forWhom === 'other'} onClick={() => { setForWhom('other'); }} icon="users" title="I'm helping someone" sub="I care for a parent, partner, or loved one." />
                </div>
                <StepActions onBack={back}>
                  <button type="button" className="btn btn--primary" disabled={!forWhom} onClick={next}>Continue</button>
                </StepActions>
              </div>
            </>
          )}

          {stepId === 'help' && (
            <>
              <h1 className="ob__title">How to help them</h1>
              <p className="ob__lead">
                As their guardian, your phone shows whether they took their medicines and alerts you if one is missed.
              </p>
              <div className="ob__card">
                <ol className="ob-helpsteps">
                  <li><b>On their phone,</b> open <b>myday-1rn.pages.dev</b> and create their account (or sign in).</li>
                  <li>In their MyDay, tap <b>Profile</b>, then <b>Invite a guardian</b>, and type your name.</li>
                  <li>Their phone shows a <b>6-digit code</b>. It works for 15 minutes.</li>
                  <li><b>On your phone,</b> type that code. You can join as a guest or create your own MyDay account and keep the connection there.</li>
                </ol>
                <div className="ob__actions">
                  <button type="button" className="btn btn--primary btn--full" onClick={() => navigate('/guardian')}>
                    I have a code — enter it
                  </button>
                  <button type="button" className="btn btn--soft btn--full" onClick={() => { setForWhom('self'); setStep(1); }}>Create my own account too</button>
                </div>
              </div>
              <div className="ob__actions">
                <button type="button" className="btn btn--soft btn--full" onClick={back}><Icon name="back" size={20} /> Back</button>
              </div>
            </>
          )}

          {stepId === 'age' && (
            <>
              <h1 className="ob__title">How old {self ? 'are you' : 'are they'}?</h1>
              <div className="ob__card">
                <div className="field">
                  <label className="field__label" htmlFor="ob-age">Age</label>
                  <input id="ob-age" className="input" type="number" min="1" max="120" inputMode="numeric"
                    value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 72" />
                  <div className="ob-ages" role="group" aria-label="Common ages">
                    {AGE_CHIPS.map((a) => (
                      <button type="button" key={a} className={`ob-age${String(a) === String(age) ? ' is-active' : ''}`}
                        aria-pressed={String(a) === String(age)} onClick={() => setAge(String(a))}>{a}</button>
                    ))}
                  </div>
                </div>
                <StepActions onBack={back}>
                  <button type="button" className="btn btn--primary" disabled={!age} onClick={next}>Continue</button>
                </StepActions>
              </div>
            </>
          )}

          {stepId === 'account' && (
            <>
              <h1 className="ob__title">Create {self ? 'your' : 'the'} account</h1>
              <p className="ob__lead">Almost done — this is how {subj} will sign in.</p>
              <div className="ob__card">
                <div className="field">
                  <label className="field__label" htmlFor="ob-name">{self ? 'Your name' : `${poss[0].toUpperCase() + poss.slice(1)} name`}</label>
                  <input id="ob-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Eleanor Carter" maxLength={60} autoComplete="name" />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="ob-email">Email</label>
                  <input id="ob-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" {...errProps} />
                </div>
                <div className="field">
                  <label className="field__label" htmlFor="ob-password">Password</label>
                  <div className="ob-passwrap">
                    <input id="ob-password" className="input" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters, with a number" autoComplete="new-password" {...errProps} />
                    <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Show password" aria-pressed={show}><Icon name="eye" size={22} /></button>
                  </div>
                </div>
                {errBox}
                <StepActions onBack={back}>
                  <button type="button" className="btn btn--primary" disabled={busy} onClick={finish}>
                    {busy ? 'Creating your account...' : 'Create account'}
                  </button>
                </StepActions>
                {self && <GoogleButton label="Sign up with Google" onError={setError} />}
              </div>
            </>
          )}

          <p className="ob__switch">Already have an account? <button type="button" onClick={() => navigate('/signin')}>Sign in</button></p>
        </div>
      </main>
    </div>
  );
}

// Big Back beside a wide Continue at the foot of each step.
function StepActions({ onBack, children }) {
  return (
    <div className="ob__actions ob__actions--step">
      <button type="button" className="btn btn--soft" onClick={onBack}><Icon name="back" size={20} /> Back</button>
      {children}
    </div>
  );
}

function Choice({ active, onClick, icon, title, sub }) {
  return (
    <button type="button" className={`ob-choice${active ? ' is-active' : ''}`} aria-pressed={active} onClick={onClick}>
      <span className="ob-tile" aria-hidden="true"><Icon name={icon} size={24} /></span>
      <span>{title}{sub && <small>{sub}</small>}</span>
      <span className="ob-choice__r" aria-hidden="true">{active ? <Icon name="check" size={20} /> : null}</span>
    </button>
  );
}
