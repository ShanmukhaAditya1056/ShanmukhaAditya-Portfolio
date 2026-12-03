import { lazy, Suspense, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { INTRO_DONE_EVENT } from '../IntroLoader.jsx';
import { MOD_KEY } from '../CommandPalette.jsx';
import { PET_TOGGLE_EVENT, PET_TOUR_EVENT } from '../../lib/pet.js';

const Compass = lazy(() => import('./Compass.jsx'));

const HIDDEN_KEY = 'sa-pet-hidden';
const introPlaying = () => document.getElementById('main')?.style.opacity === '0';
const idle = (cb) => (window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 2000 }) : setTimeout(cb, 800));

function storedHidden() {
  try {
    return localStorage.getItem(HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}
function storeHidden(hidden) {
  try {
    if (hidden) localStorage.setItem(HIDDEN_KEY, '1');
    else localStorage.removeItem(HIDDEN_KEY);
  } catch {
    /* storage blocked: the choice lasts this visit */
  }
}

/**
 * The site pet: a drafting compass in the bottom-left corner (pet/Compass.jsx); smaller on phones. Its
 * code loads after the intro, once the browser is idle, so it never slows the first paint. Hiding it is
 * remembered; the command palette brings it back, or starts its tour (which shows it again too).
 */
export default function SitePet() {
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(() => !storedHidden());
  const [tourOnMount, setTourOnMount] = useState(false); // a tour asked for while Compass wasn't mounted

  useEffect(() => {
    let live = true;
    const start = () => idle(() => live && setReady(true));
    if (introPlaying()) window.addEventListener(INTRO_DONE_EVENT, start, { once: true });
    else start();
    const onToggle = () => {
      setTourOnMount(false);
      setShown((s) => {
        storeHidden(s);
        return !s;
      });
    };
    // A mounted Compass hears this event itself; otherwise it mounts with the tour queued.
    const onTour = () => {
      storeHidden(false);
      setShown(true);
      setReady(true);
      setTourOnMount(true);
    };
    window.addEventListener(PET_TOGGLE_EVENT, onToggle);
    window.addEventListener(PET_TOUR_EVENT, onTour);
    return () => {
      live = false;
      window.removeEventListener(INTRO_DONE_EVENT, start);
      window.removeEventListener(PET_TOGGLE_EVENT, onToggle);
      window.removeEventListener(PET_TOUR_EVENT, onTour);
    };
  }, []);

  if (!ready || !shown) return null;

  const hide = () => {
    storeHidden(true);
    setShown(false);
    setTourOnMount(false);
    const where = window.matchMedia('(hover: none)').matches ? 'Menu → Command palette' : `the command palette (${MOD_KEY} K)`;
    toast(`Compass hidden. Bring it back from ${where}.`);
  };

  return (
    <Suspense fallback={null}>
      <Compass onHide={hide} startTour={tourOnMount} />
    </Suspense>
  );
}
