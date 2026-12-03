/** The site pet (components/pet/): other parts of the site nudge it with these events. */
export const PET_EVENT = 'portfolio:pet';
/** Shows or hides the pet (command palette). */
export const PET_TOGGLE_EVENT = 'portfolio:pet-toggle';

/** Starts Compass's guided tour (showing Compass first if it was hidden). */
export const PET_TOUR_EVENT = 'portfolio:pet-tour';

/** mood: 'celebrate' (contact form sent) or 'confused' (404). */
export const petReact = (mood) => window.dispatchEvent(new CustomEvent(PET_EVENT, { detail: mood }));
