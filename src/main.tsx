import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Two-tier Google Maps runtime health listener (handles auth failures & demo quota limits cleanly)
export type GmpIssueKind = 'quota' | 'auth' | null;

declare global {
  interface Window {
    gm_authFailure?: () => void;
    __folioGmpIssue?: GmpIssueKind;
  }
}

function notifyGmpIssue(kind: Exclude<GmpIssueKind, null>) {
  window.__folioGmpIssue = kind;
  window.dispatchEvent(new CustomEvent('folio-gmp-issue', { detail: { kind } }));
}

window.gm_authFailure = () => {
  notifyGmpIssue('auth');
};

const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const joined = args.map((a) => (typeof a === 'string' ? a : String(a ?? ''))).join(' ');
  if (joined.includes('OverQuotaMapError') || joined.includes('OVER_QUERY_LIMIT')) {
    notifyGmpIssue('quota');
  } else if (
    joined.includes('InvalidKeyMapError') ||
    joined.includes('RefererNotAllowedMapError') ||
    joined.includes('ApiNotActivatedMapError')
  ) {
    notifyGmpIssue('auth');
  }
  originalConsoleError(...args);
};

createRoot(document.getElementById('root')!).render(<App />);
