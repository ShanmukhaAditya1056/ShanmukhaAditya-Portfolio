import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { finishRevealsOnPrint } from './lib/print.js';
import './index.css';
import './print.css';

finishRevealsOnPrint();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
