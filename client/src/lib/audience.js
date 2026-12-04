import { navigate } from './router.jsx';

/**
 * Who's viewing: a recruiter, HR, or a visitor. Compass asks once on the home page after the intro
 * (pet/Compass.jsx); the "View as" switch in the top bar (SiteNav.jsx) changes it any time. Recruiters and HR
 * get a one-sheet summary (pages/Brief.jsx), visitors the full portfolio. The answer is kept per browser,
 * so nobody is asked twice; dismissing the question only skips it for this visit.
 */
export const AUDIENCES = {
  recruiter: { label: 'Recruiter', path: '/recruiter', title: 'Recruiter summary' },
  hr: { label: 'HR', path: '/hr', title: 'HR fact sheet' },
  visitor: { label: 'Visitor', path: '/', title: 'Full portfolio' },
};

const KEY = 'sa-audience'; // localStorage
const ASKED_KEY = 'sa-audience-asked'; // sessionStorage

const read = (store, key) => {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    window[store].setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts this visit */
  }
};

export const storedAudience = () => (AUDIENCES[read('localStorage', KEY)] ? read('localStorage', KEY) : null);

export const storeAudience = (id) => write('localStorage', KEY, id);

/** Ask only on the home page, only if this browser hasn't answered and the question wasn't dismissed this visit. */
export const shouldAsk = (path) => path === '/' && !storedAudience() && !read('sessionStorage', ASKED_KEY);
export const markAsked = () => write('sessionStorage', ASKED_KEY, '1');

/**
 * Compass's turn to ask, decided once per page load (React runs effects twice in development, and the second
 * run would otherwise see the question as already asked). `doneAsking` once the question is on screen.
 */
let askTurn;
export function takeAskTurn(path) {
  if (askTurn === undefined) {
    askTurn = shouldAsk(path);
    if (askTurn) markAsked();
  }
  return askTurn;
}
export const doneAsking = () => {
  askTurn = false;
};

/** Remember the answer and go to that audience's page. */
export function chooseAudience(id) {
  storeAudience(id);
  markAsked();
  const { path } = AUDIENCES[id];
  if ((window.location.pathname.replace(/\/+$/, '') || '/') !== path) navigate(path);
}
