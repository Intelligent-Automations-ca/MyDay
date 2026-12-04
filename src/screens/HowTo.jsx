import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui.jsx';
import { Icon } from '../components/Icon.jsx';
import { TOPICS, normaliseHowtoReply } from '../lib/howtoTopics.js';
import { askHowTo } from '../lib/ai.js';
import { HOWTO_UNAVAILABLE } from '../lib/aiErrors.js';

const EXAMPLES = ['How do I add a medicine?', 'How do I share with my daughter?', 'How do I make the text bigger?', 'How do I turn on reminders?'];
const MAX_TURNS = 6;

// "Ask how to do something": the person types a question, the helper answers
// in short numbered steps taken only from the guide below, and offers a button
// that opens the right screen. It explains; it never does anything for them.
function HowToAsk() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [history, setHistory] = useState([]);
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const sending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function ask(q) {
    const question = String(q ?? text).trim();
    if (!question || sending.current) return;
    sending.current = true;
    setBusy(true); setError(''); setText('');
    try {
      const reply = normaliseHowtoReply(await askHowTo(question, history));
      if (!mounted.current) return;
      setAnswer({ question, ...reply });
      setHistory((h) => [...h, { role: 'user', content: question }, { role: 'assistant', content: reply.steps.join(' ') }].slice(-MAX_TURNS * 2));
    } catch (e) {
      if (mounted.current) { setText(question); setError(e?.message || HOWTO_UNAVAILABLE); }
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <section className="howto-ask" aria-labelledby="howto-ask-title">
      <h3 id="howto-ask-title" className="howto-ask__title"><Icon name="sparkle" size={22} /> Ask how to do something</h3>
      <form className="howto-ask__form" onSubmit={(e) => { e.preventDefault(); ask(); }}>
        <input
          className="input howto-ask__input" type="text" enterKeyHint="send" autoComplete="off"
          aria-label="Your question" aria-describedby="howto-ask-note" maxLength={300}
          placeholder="For example: how do I add a medicine?"
          value={text} onChange={(e) => setText(e.target.value)} disabled={busy}
        />
        <Button type="submit" full={false} disabled={busy || !text.trim()}>Ask</Button>
      </form>
      <p id="howto-ask-note" className="howto-ask__note">Answers come from this guide. For medicine questions, ask your pharmacist.</p>
      {!answer && !busy && (
        <div className="howto-ask__chips" role="group" aria-label="Example questions">
          {EXAMPLES.map((q) => <button key={q} type="button" className="howto-ask__chip" onClick={() => ask(q)}>{q}</button>)}
        </div>
      )}
      <div className="howto-ask__out" aria-live="polite" aria-busy={busy}>
        {busy && <p className="howto-ask__busy">Thinking…</p>}
        {!busy && error && <p className="howto-ask__err" role="alert">{error}</p>}
        {!busy && !error && answer && (
          <div className="howto-ask__answer">
            <p className="howto-ask__q">{answer.question}</p>
            {answer.notCovered
              ? <p className="howto-ask__none">{answer.steps[0]}</p>
              : <ol className="howto__steps">{answer.steps.map((st, i) => <li key={i}>{st}</li>)}</ol>}
            {answer.topic?.go && (
              <Button icon="chevron" onClick={() => navigate(answer.topic.go, answer.topic.state ? { state: answer.topic.state } : undefined)}>
                Take me there
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// Lives at the bottom of Settings (Profile), inside its own fold — it does not
// need a page of its own. Every topic starts closed; tap one to open it.
export function HowToGuide() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);

  return (
    <div className="stack">
      <HowToAsk />
      <p className="muted" style={{ margin: 0 }}>Tap any topic to see simple steps. You can’t break anything — every change can be undone.</p>

      <div className="howto-list">
      {TOPICS.map((t, i) => {
        const isOpen = open === t.id;
        return (
          <section key={t.id} className={`howto${isOpen ? ' is-open' : ''}`}>
            <button type="button" className="howto__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)}>
              <span className="howto__n">{i + 1}</span>
              <span className="howto__ic"><Icon name={t.icon} size={24} /></span>
              <span className="howto__t">{t.title}</span>
              <Icon name="chevron" size={22} className="howto__chev" />
            </button>
            {isOpen && (
              <div className="howto__body">
                <p className="howto__like"><Icon name="sparkle" size={18} /> <span>{t.like}</span></p>
                <ol className="howto__steps">
                  {t.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
                <Button icon="chevron" onClick={() => navigate(t.go, t.state ? { state: t.state } : undefined)}>{t.goLabel || 'Show me'}</Button>
              </div>
            )}
          </section>
        );
      })}
      </div>

      <p className="muted" style={{ margin: 0 }}>
        MyDay keeps your medicines, visits and health notes in one simple place, reminds you when it
        is time, and lets the family you choose know if a dose is missed.
        Stuck? Ask a family member to open this guide with you.
      </p>
    </div>
  );
}
