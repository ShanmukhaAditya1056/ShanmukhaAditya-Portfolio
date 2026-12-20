/**
 * The intro plays on the first eligible visit of a browser session, never on a direct link to a case study or a
 * recruiter / HR summary. "Replay intro" (footer, command palette) plays it any time.
 */
const KEY = 'sa-intro-seen'; // sessionStorage

const DIRECT = ['case', 'brief', 'notfound']; // route names (App.jsx) that go straight to their content

export function shouldPlayIntro(routeName) {
  if (DIRECT.includes(routeName)) return false;
  try {
    return !window.sessionStorage.getItem(KEY);
  } catch {
    return true;
  }
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(KEY, '1');
  } catch {
    /* storage blocked: it may play again after a reload */
  }
}
