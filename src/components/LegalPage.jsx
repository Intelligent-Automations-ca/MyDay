import { Icon } from './Icon.jsx';

// Shared shell for the public policy pages (/privacy, /terms, /delete-account).
// They must load signed out — Google Play reviewers open them from the store
// listing — so this renders its own header and footer instead of AppShell.
export function LegalPage({ title, updated, children }) {
  return (
    <div className="legal">
      <header className="legal__header">
        <div className="legal__wrap">
          <a className="mkt-brand" href="/?home=1" aria-label="MyDay home">
            <span className="mkt-brand__mark" aria-hidden="true"><Icon name="pulse" size={20} /></span>MyDay
          </a>
        </div>
      </header>
      <main className="legal__wrap legal__main">
        <h1 className="legal__title">{title}</h1>
        {updated && <p className="legal__updated">Last updated: {updated}</p>}
        <div className="legal__body">{children}</div>
      </main>
      <footer className="legal__wrap legal__footer">
        <nav aria-label="Policies">
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms of use</a>
          <a href="/delete-account">Delete your account</a>
        </nav>
      </footer>
    </div>
  );
}
