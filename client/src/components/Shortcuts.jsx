import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { goToSection } from '../lib/router.jsx';
import { isPaper, setPaper } from '../lib/paperMode.js';
import { openResume } from '../lib/resume.js';
import { MOD_KEY, OPEN_SHORTCUTS_EVENT } from './CommandPalette.jsx';
import './Shortcuts.css';

const GO = { h: ['home', 'Home'], a: ['about', 'About'], s: ['skills', 'Skills'], e: ['experience', 'Experience'], p: ['projects', 'Projects'], c: ['contact', 'Contact'] };
const GENERAL = [
  [['P'], 'Switch blueprint / paper'],
  [['R'], 'Open the résumé'],
  [[MOD_KEY, 'K'], 'Command palette'],
  [['Shift', 'Drag'], 'Measure anything (Compass)'],
  [['L'], 'This legend'],
  [['Esc'], 'Close what is open'],
];
const G_WINDOW_MS = 1200; // G, then a section letter within this time

const typing = (el) => el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
// The intro, menu, command palette, résumé and this legend all mark themselves aria-modal.
const modalOpen = () => document.querySelector('[aria-modal="true"]');

/**
 * Single-key shortcuts: P paper, R résumé, G then a letter for a section, L for the legend. Ignored while typing,
 * with Ctrl / ⌘ / Alt held, or while a dialog is open, so they never fight the menu, palette or forms.
 */
export default function Shortcuts() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let gAt = 0;
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat || typing(e.target) || modalOpen()) return;
      const k = e.key.toLowerCase();
      if (gAt && Date.now() - gAt < G_WINDOW_MS && GO[k]) {
        gAt = 0;
        e.preventDefault();
        goToSection(GO[k][0]);
        return;
      }
      gAt = 0;
      if (e.shiftKey) {
        // leave Shift+letter alone
      } else if (k === 'g') {
        gAt = Date.now();
      } else if (k === 'p') {
        e.preventDefault();
        setPaper(!isPaper());
      } else if (k === 'r') {
        e.preventDefault();
        openResume();
      } else if (k === 'l') {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    };
  }, []);

  return open ? <Legend onClose={() => setOpen(false)} /> : null;
}

const Keys = ({ keys }) => (
  <span className="kb__keys">
    {keys.map((k) => (
      <kbd key={k}>{k}</kbd>
    ))}
  </span>
);

/** The legend: a small drawing sheet listing every key. Esc, the close button or the backdrop closes it. */
function Legend({ onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        e.preventDefault(); // the close button is the only control
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [onClose]);

  return createPortal(
    <div className="kb">
      <div className="kb__backdrop" aria-hidden="true" onClick={onClose} />
      <div className="kb__sheet" role="dialog" aria-modal="true" aria-labelledby="kb-title">
        <i className="kb__tick kb__tick--tl" aria-hidden="true" />
        <i className="kb__tick kb__tick--br" aria-hidden="true" />
        <header className="kb__head">
          <h2 id="kb-title">
            <span>Legend</span> Keyboard
          </h2>
          <button ref={closeRef} type="button" className="kb__close" onClick={onClose} aria-label="Close keyboard shortcuts">
            <X aria-hidden="true" />
          </button>
        </header>
        <dl className="kb__list">
          {GENERAL.map(([keys, label]) => (
            <div key={label}>
              <dt>
                <Keys keys={keys} />
              </dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
        <p className="kb__k">
          Go to a section: <Keys keys={['G']} /> then
        </p>
        <dl className="kb__list kb__list--go">
          {Object.entries(GO).map(([k, [, label]]) => (
            <div key={k}>
              <dt>
                <Keys keys={[k.toUpperCase()]} />
              </dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
        <p className="kb__foot">Sheet KB-01 · Not while typing</p>
      </div>
    </div>,
    document.body
  );
}
