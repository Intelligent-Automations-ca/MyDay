import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon.jsx';
import { InstallButton } from '../components/InstallButton.jsx';
import { Segmented } from '../components/Segmented.jsx';

// Shown in the trust section and the footer. Reminders are a memory aid;
// the prescription label and the pharmacist stay in charge.
const DISCLAIMER = "MyDay helps you remember — it doesn't replace advice from your doctor or pharmacist. Always follow your prescription label.";

export default function Landing() {
  const navigate = useNavigate();
  const start = () => navigate('/get-started');
  const signin = () => navigate('/signin');
  const guardian = () => navigate('/guardian');
  const forParent = () => navigate('/get-started?for=other');
  // The person researching MyDay is often the adult child, not the senior, so
  // the hero speaks to whichever one is reading.
  const [audience, setAudience] = useState('me');
  const family = audience === 'family';

  return (
    <div className="lp">
      <header className="lp-header">
        <div className="lp-wrap lp-header__in">
          <a className="mkt-brand lp-brand" href="/?home=1" aria-label="MyDay home"><span className="mkt-brand__mark" aria-hidden="true"><Icon name="pulse" size={20} /></span>MyDay</a>
          <nav className="lp-nav" aria-label="Sections">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#families">For families</a>
            <a href="#trust">Privacy</a>
          </nav>
          {/* One primary action; signing in is a quiet button beside it. */}
          <div className="lp-header__cta">
            <button type="button" className="btn btn--soft btn--sm" onClick={signin}>Sign in</button>
            <button type="button" className="btn btn--primary btn--sm lp-header__start" onClick={start}>Get started free</button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* hero */}
        <section className="lp-hero">
          <div className="lp-wrap lp-hero__grid">
            <div className="lp-hero__copy">
              <Segmented label="Who is MyDay for?" value={audience} onChange={setAudience} className="lp-seg"
                options={[{ value: 'me', label: 'For me' }, { value: 'family', label: 'For my family' }]} />
              {family ? (
                <>
                  <h1 className="lp-h1">Know Mom or Dad took their pills. <span className="lp-accent">Without calling to check.</span></h1>
                  <p className="lp-sub">Set MyDay up on your parent's phone. Family alerts follow each guardian's saved delay or check-in time. Set up notifications on your device to receive them.</p>
                  <div className="lp-cta">
                    <button type="button" className="btn btn--primary" onClick={forParent}>Set up for a parent</button>
                    <button type="button" className="btn btn--soft" onClick={guardian}>I have a guardian code</button>
                  </div>
                </>
              ) : (
                <>
                  <h1 className="lp-h1">Never miss a dose. <span className="lp-accent">Stay close to the ones you love.</span></h1>
                  <p className="lp-sub">Your medicines, appointments, and a few minutes of brain games — one calm daily routine. Connected guardians can receive alerts about untaken doses when notifications are set up.</p>
                  <div className="lp-cta">
                    <button type="button" className="btn btn--primary" onClick={start}>Get started free</button>
                    <button type="button" className="btn btn--soft" onClick={signin}>Sign in</button>
                  </div>
                  <button type="button" className="lp-helper" onClick={guardian}>
                    <span className="lp-tile lp-tile--blue" aria-hidden="true"><Icon name="bell" size={22} /></span>
                    <span className="lp-helper__main">
                      <b>I'm a guardian and I have a code</b>
                      <small>Connect to a family member and get their missed-dose alerts.</small>
                    </span>
                    <Icon name="chevron" size={20} />
                  </button>
                </>
              )}
              <ul className="lp-trustrow">
                <li><Icon name="check" size={18} /> Free to start</li>
                <li><Icon name="check" size={18} /> Encrypted &amp; private</li>
                <li><Icon name="check" size={18} /> Made for seniors</li>
              </ul>
            </div>
            <PhonePreview />
          </div>
        </section>

        {/* features */}
        <section className="lp-section" id="features" aria-labelledby="features-h">
          <div className="lp-wrap">
            <p className="lp-eyebrow">Everything in one place</p>
            <h2 className="lp-h2" id="features-h">Built around your day</h2>
            <p className="lp-lede">Simple, large, and clear — designed so it's easy to use every single day.</p>
            <div className="lp-groups">
              <ul className="lp-rows">
                <Row tone="blue" icon="pill" title="Medication reminders" text="Add any medicine or vitamin with its times. Tap one big button when you take it — pending, taken, and missed are tracked for you." />
                <Row tone="orange" icon="bell" title="Family alerts" text="MyDay can send alerts about untaken doses at each guardian's chosen delay or check-in time. Device permissions and notification settings affect receipt." />
                <Row tone="green" icon="calendar" title="Calendar & history" text="A clear month calendar shows exactly which doses were taken, so you can look back over the whole month at a glance." />
              </ul>
              <ul className="lp-rows">
                <Row tone="violet" icon="brain" title="Keep your mind sharp" text="A few minutes of gentle games fit right into your daily check-in, next to your morning pills — word puzzles, pairs, and number patterns at seven friendly levels." />
                <Row tone="blue" icon="notes" title="Health diary" text="Jot down symptoms, health events, and anything worth remembering, all on a simple timeline you can show your doctor." />
                <Row tone="green" icon="phone" title="Contacts & profile" text="Keep your pharmacy, doctors, clinic, and insurance in one tap-to-call place, alongside your personal health profile." />
              </ul>
            </div>
          </div>
        </section>

        {/* how it works */}
        <section className="lp-section" id="how" aria-labelledby="how-h">
          <div className="lp-wrap">
            <p className="lp-eyebrow">Get going in minutes</p>
            <h2 className="lp-h2" id="how-h">How it works</h2>
            <ol className="lp-steps">
              <Step n="1" title="Create your account" text="Answer a few simple questions and you're in — no complicated setup." />
              <Step n="2" title="Add your medicines" text="Enter each medicine and the times you take it. We'll handle the daily reminders." />
              <Step n="3" title="Relax — we'll remind you" text="Tap Done when you take a dose. Connected guardians can receive alerts at their saved timing when notifications are enabled." />
            </ol>
          </div>
        </section>

        {/* for families */}
        <section className="lp-section" id="families" aria-labelledby="families-h">
          <div className="lp-wrap">
            <p className="lp-eyebrow">For families &amp; caregivers</p>
            <h2 className="lp-h2" id="families-h">Peace of mind from anywhere</h2>
            <p className="lp-lede">You don't need to live nearby or call every morning. MyDay tells you when something needs your attention — and stays quiet when it doesn't.</p>
            <ol className="lp-steps">
              <Step n="1" title="They get MyDay" text="Create their account on their phone — or set it up together. It takes a few minutes." />
              <Step n="2" title="They invite you" text="In their Profile, they tap Invite a guardian. Their phone shows a 6-digit code." />
              <Step n="3" title="You get alerts" text="Type the code on your phone, choose your alert timing, and set up notifications. Check a test alert on your device." />
            </ol>
            <figure className="lp-quote">
              <blockquote><p>"My dad finally takes his pills on time, and I get a little nudge on my phone if he forgets. It gave our whole family peace of mind."</p></blockquote>
              <figcaption>— Sarah, daughter &amp; caregiver</figcaption>
            </figure>
            <div className="lp-cta lp-cta--center">
              <button type="button" className="btn btn--primary" onClick={forParent}>Set up for a parent</button>
              <button type="button" className="btn btn--soft" onClick={guardian}>I have a guardian code</button>
            </div>
          </div>
        </section>

        {/* on your phone */}
        <section className="lp-section" aria-labelledby="phone-h">
          <div className="lp-wrap">
            <div className="lp-card lp-install">
              <span className="lp-tile lp-tile--blue lp-tile--lg" aria-hidden="true"><Icon name="download" size={28} /></span>
              <div className="lp-install__main">
                <p className="lp-eyebrow lp-eyebrow--left">In your pocket</p>
                <h2 className="lp-h3" id="phone-h">Lovely on your phone, too</h2>
                <p>Add MyDay to your home screen and it works just like an app.</p>
              </div>
              <InstallButton className="btn btn--soft lp-install__btn" label="Add MyDay to your phone" iconSize={20} />
            </div>
          </div>
        </section>

        {/* trust */}
        <section className="lp-section" id="trust" aria-labelledby="trust-h">
          <div className="lp-wrap">
            <p className="lp-eyebrow">Privacy &amp; safety</p>
            <h2 className="lp-h2" id="trust-h">Your health information stays yours</h2>
            <div className="lp-groups lp-groups--trust">
              <ul className="lp-rows">
                <Row tone="green" icon="shield" title="Encrypted" text="Protected with HTTPS/TLS on the way to our servers and AES-256 encryption once it's stored." />
                <Row tone="blue" icon="user" title="Only who you choose" text="Access rules on every record mean only you — and the guardians you invite — can see your information." />
              </ul>
              <ul className="lp-rows">
                <Row tone="red" icon="heart" title="We never sell your data" text="No ads, no data brokers. Your health information is never sold or shared for marketing." />
                <Row tone="orange" icon="clock" title="Easy every day" text="Large text, big buttons, and simple screens — made for older adults and the families who help them." />
              </ul>
            </div>
            <p className="lp-disclaimer"><Icon name="info" size={20} /> <span>{DISCLAIMER}</span></p>
          </div>
        </section>

        {/* CTA */}
        <section className="lp-section lp-section--last" aria-labelledby="cta-h">
          <div className="lp-wrap">
            <div className="lp-card lp-final">
              <h2 className="lp-h2" id="cta-h">Start taking care of today</h2>
              <p className="lp-lede">Create your free account in under a minute.</p>
              <div className="lp-cta lp-cta--center">
                <button type="button" className="btn btn--primary" onClick={start}>Get started free</button>
                <button type="button" className="btn btn--soft" onClick={signin}>Sign in</button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-wrap">
          <div className="lp-footer__in">
            <span className="mkt-brand"><span className="mkt-brand__mark" aria-hidden="true"><Icon name="pulse" size={18} /></span>MyDay</span>
            <span>© {new Date().getFullYear()} MyDay. Made with care.</span>
          </div>
          <p className="lp-footer__note">{DISCLAIMER}</p>
        </div>
      </footer>
    </div>
  );
}

// A picture of the real Today screen, drawn with the same type, colours and
// shapes as the app (no screenshot, so it follows the theme). Decorative: one
// description for screen readers instead of a dozen fragments.
function PhonePreview() {
  return (
    <div className="lp-phone" role="img"
      aria-label="MyDay's Today screen: two of three medicines taken this morning, the next one at 1:00 PM, a visit with Dr. Patel on Tuesday, and two family members who will be alerted if needed.">
      <div className="lp-phone__screen">
        <div className="lp-phone__status"><span>9:41</span><span className="lp-phone__island" /><span className="lp-phone__batt" /></div>
        <div className="lp-phone__body">
          <div className="lp-phone__hi">Good afternoon, Eleanor</div>
          <div className="lp-phone__title">Today</div>
          <div className="lp-pcard">
            <div className="lp-pcard__h"><span>Today's medicines</span><span className="lp-ppill lp-ppill--good"><Icon name="check" size={14} /> On track</span></div>
            <div className="lp-pbar"><i /></div>
            <div className="lp-pcard__meta">2 of 3 taken</div>
          </div>
          <div className="lp-pcard lp-pcard--list">
            <PRow tone="green" name="Metformin" meta="500 mg · 8:00 AM" done />
            <PRow tone="blue" name="Lisinopril" meta="10 mg · 8:00 AM" done />
            <PRow tone="violet" name="Vitamin D" meta="1 tablet · 1:00 PM" />
          </div>
          <div className="lp-pcard lp-pvisit">
            <span className="lp-tile lp-tile--orange lp-tile--sm"><Icon name="calendar" size={16} /></span>
            <span><b>Dr. Patel</b><small>Next visit · Tue, 10:30 AM</small></span>
          </div>
          <div className="lp-pcard lp-pvisit">
            <span className="lp-tile lp-tile--violet lp-tile--sm"><Icon name="users" size={16} /></span>
            <span><b>Family</b><small>2 people will be alerted if needed</small></span>
          </div>
        </div>
        <div className="lp-phone__tabs">
          {[['home', 'Today', true], ['pill', 'Medicines'], ['notes', 'Diary'], ['brain', 'Games'], ['gear', 'Settings']].map(([ic, l, on]) => (
            <span key={l} className={on ? 'is-on' : ''}><Icon name={ic} size={20} />{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PRow({ tone, name, meta, done }) {
  return (
    <div className="lp-prow">
      <span className={`lp-tile lp-tile--${tone} lp-tile--sm`}><Icon name="pill" size={16} /></span>
      <span className="lp-prow__main"><b>{name}</b><small>{meta}</small></span>
      {done
        ? <span className="lp-ppill lp-ppill--good"><Icon name="check" size={14} /> Taken</span>
        : <span className="lp-ptake">Take</span>}
    </div>
  );
}

function Row({ tone, icon, title, text }) {
  return (
    <li className="lp-row">
      <span className={`lp-tile lp-tile--${tone}`} aria-hidden="true"><Icon name={icon} size={22} /></span>
      <div className="lp-row__main"><h3>{title}</h3><p>{text}</p></div>
    </li>
  );
}

function Step({ n, title, text }) {
  return (
    <li className="lp-step">
      <span className="lp-step__n" aria-hidden="true">{n}</span>
      <div><h3>{title}</h3><p>{text}</p></div>
    </li>
  );
}
