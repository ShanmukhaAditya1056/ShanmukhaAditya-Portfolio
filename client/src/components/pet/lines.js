/* Everything Compass says, in one place. Edit freely: the other pet files only read from here. */
import { profile } from '../../data/profile.js';
import { MOD_KEY } from '../CommandPalette.jsx';

const NAME = profile.name;
const FIRST = NAME.split(' ')[0];

/** Greeting, once per visit (pet/engine.js decides when). */
export const dayPart = (h) => (h < 5 ? 'Up late, I see' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
/** Special days (MM-DD): a party hat and an extra line in the greeting. */
export const FESTIVE = { '01-01': 'Happy New Year!', '12-25': 'Merry Christmas!', '12-31': 'Last sheet of the year!' };
export function greetingLines({ met, now = new Date() }) {
  const part = dayPart(now.getHours());
  const festive = FESTIVE[`${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`];
  const lines = met
    ? [`Welcome back to ${NAME}'s portfolio! ${part}.`, 'Good to see you again. Click me any time for the menu.']
    : [`Hi there! ${part}.`, `Welcome to ${NAME}'s portfolio.`, 'I am Compass. Click me for a menu, or drag me anywhere.'];
  if (festive) lines.splice(1, 0, festive);
  return lines;
}

/** "Who's viewing?", asked full screen once after the intro on the home page (pet/AskStage.jsx, lib/audience.js). */
export const ASK = {
  title: 'Compass · before you start',
  question: "Hi! May I know who's viewing?",
  sub: "Pick one and I'll lay out the right sheet for you.",
  options: [
    ['recruiter', 'Recruiter', 'One-page summary: experience, projects and skills.'],
    ['hr', 'HR', 'Fact sheet: education, internships and certificates.'],
    ['visitor', 'Just looking around', 'The full portfolio, every sheet.'],
  ],
  skip: 'Skip for now',
  /** Said on the same big stage right after a pick, then Compass heads to its corner. */
  hello: {
    title: 'Hi! Enjoy the portfolio.',
    sub: "Any doubts? Press me any time. I'll be right here in the corner.",
    opening: { recruiter: 'Opening the recruiter summary', hr: 'Opening the HR fact sheet', visitor: 'Opening the full portfolio' },
  },
};

/** "Tell me a tip" in the menu. */
export const TIPS = [
  'Press L for every keyboard shortcut.',
  'G then P jumps straight to the projects.',
  'P flips the whole site to night.',
  'R opens the résumé from anywhere.',
  `${MOD_KEY} K opens the command palette.`,
  'Hold Shift and drag to measure anything on the page.',
];

/** Reactions to things that happen on the site. */
export const MOOD_LINES = {
  celebrate: 'Request filed!',
  confused: 'Hmm, no sheet here…',
  peek: 'Ooh, the résumé!',
  dizzy: 'Whoa… the room is spinning.',
  hey: 'Hey yourself!',
  dance: 'You found the secret dance!',
};
export const YAWN_LINE = 'Yawn… take your time, no rush.';
export const COPY_LINE = 'Copied! Paste it anywhere.';
export const COPY_FAIL = "Couldn't copy that. The address is in the Contact section.";
export const measureLine = (w, h) => `That's ${w} × ${h} px.`;

/** The click menu. */
export const MENU = [
  ['tour', 'Give me a tour'],
  ['best', 'Show the best project'],
  ['resume', 'Open the résumé'],
  ['email', 'Copy the email'],
  ['contact', `Contact ${FIRST}`],
  ['tip', 'Tell me a tip'],
  ['hide', 'Hide Compass'],
];
export const BEST_PROJECT = '/projects/mulegraph-ai';

/** Guided tour, one stop per home section (targets live in pet/tour.js). */
export const TOUR = {
  home: `Start here: the title sheet. ${FIRST}'s name, role and the quickest links.`,
  about: 'His desk. Pick anything up, and check the phone.',
  skills: 'His workshop wall. Every tag comes off: pull one, or pick a project from the shelf.',
  experience: 'His career, printed as a receipt. Try the keys on the printer.',
  projects: 'His projects, filed as records. Pull one out and put it on the turntable.',
  contact: `Last stop: his typewriter. Type a note and press return; it goes straight to ${FIRST}.`,
};
export const TOUR_END = "That's the full set! Click me any time for the menu.";

/** First time someone scrolls into a section (once per visit, never during the tour). */
export const SECTION_LINES = {
  about: 'Psst: his phone has an unread message.',
  skills: 'Pick a project on the shelf and watch its tags light up.',
  experience: 'Press a key on the printer for a fresh receipt.',
  projects: 'Every record has an architecture view. Worth a look.',
  contact: "Flick the lever on the typewriter for a new line. Ding!",
};
/** First visit to other pages. */
export const PAGE_LINES = {
  case: 'A full case study. The contents list jumps between parts.',
  playground: 'Everything here is live. Go ahead and poke things.',
};

/** Pointing at things: [CSS selector, line]. Each line once per visit, at most one every 12s. */
export const HOVER_LINES = [
  ['a[href*="github.com"]', "That's where the code lives."],
  ['a[href*="linkedin.com"]', 'Say hello on LinkedIn.'],
  ['a[href^="mailto:"]', 'Email works too.'],
  ['.cr__disc', 'Go on, give it a scratch.'],
];
