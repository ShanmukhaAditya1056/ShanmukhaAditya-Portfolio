import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { finishRevealsOnPrint } from './lib/print.js';
import './index.css';
import './print.css';

finishRevealsOnPrint();

// Installable, and visited pages open offline (public/sw.js). Production over https only, so development never caches.
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary title="Something went wrong.">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
