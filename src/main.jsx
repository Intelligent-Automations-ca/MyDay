import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { initLanguage } from './lib/translate.js';
// The Apple-calm foundation: tokens, base, shared components, app shell.
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/shell.css';
import './styles/screens/medicines.css';
import './styles/screens/home.css';
import './styles/screens/landing.css';
import './styles/screens/auth.css';
import './styles/screens/games.css';
import './styles/screens/settings.css';
import './styles/screens/more.css';
import './styles/screens/guardian.css';
import './styles/screens/appointments.css';
import './styles/screens/diary.css';
import './styles/screens/health.css';
import './styles/screens/reports.css';
// Screen stylesheets still being migrated (see docs/redesign/css-inventory.md).
import './index.css';
import './phone.css';
import './screens.css';
import './solid.css';
import './redesign.css';

// iOS Safari only shows :active (the pressed look) while the page listens for
// touches. Without this, buttons gave no feedback until the finger lifted.
document.addEventListener('touchstart', () => {}, { passive: true });

initLanguage();

// The visible height of the page, which shrinks when the on-screen keyboard
// opens (iOS Safari does not resize the layout viewport). Sheets use it so
// their footer stays above the keyboard.
// Text size is applied as CSS zoom on <html>, so the height is divided by it.
if (window.visualViewport) {
  const root = document.documentElement;
  const setVvh = () => {
    const zoom = parseFloat(getComputedStyle(root).zoom) || 1;
    root.style.setProperty('--vvh', `${window.visualViewport.height / zoom}px`);
  };
  setVvh();
  window.visualViewport.addEventListener('resize', setVvh);
  new MutationObserver(setVvh).observe(root, { attributes: true, attributeFilter: ['data-text'] });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
