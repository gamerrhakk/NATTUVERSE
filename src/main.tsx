import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Two-tier Google Maps quota/auth error monitor for Case A demo-key fallback banner
declare global {
  interface Window {
    gm_authFailure?: () => void;
    __gmpQuotaNotified?: boolean;
  }
}

const notifyGmpQuotaExceeded = () => {
  if (window.__gmpQuotaNotified) return;
  window.__gmpQuotaNotified = true;
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

window.gm_authFailure = () => {
  notifyGmpQuotaExceeded();
};

const origConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  origConsoleError(...args);
  try {
    const joined = args.map((a) => (typeof a === 'string' ? a : a instanceof Error ? a.message : '')).join(' ');
    if (/OverQuotaMapError|QuotaExceededError|ApiTargetBlockedMapError|RefererNotAllowedMapError/i.test(joined)) {
      notifyGmpQuotaExceeded();
    }
  } catch {
    // Never disrupt app logging
  }
};

createRoot(document.getElementById('root')!).render(<App />);
