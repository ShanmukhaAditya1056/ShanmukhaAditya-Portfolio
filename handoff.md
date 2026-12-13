# Handoff: redesign the Contact section

Contact (`#contact`) is the last home-page section still in the old blueprint style. That style is the drafting grid, "SHEET 06 / 06" labels, corner brackets, the outlined "FORM" title and the halftone globe. Every other section has been rebuilt as a playful physical object on the plain yellow ground. Contact needs the same treatment.

**Nothing has been committed.** The working tree holds the redesigns of About, Skills, Experience and Projects. Commit only when the user asks.

---

## 1. What the other sections became

All the files below live in `client/src/sections/`.

| Section | Design | Files |
|---|---|---|
| Hero | Avatar card (namaskara, eyes follow the cursor) | `Hero.jsx` |
| Break | Straight ink tape band | `components/TapeBreak.jsx` |
| About | Top-down desk; chat is an easter egg via the desk phone | `about/AboutDesk.jsx`, `about/AboutChat.jsx`, `about/AboutEnd.jsx` |
| Skills | Pegboard "workshop wall" (drag tags, breeze, project spotlight, drawers) | `skills/SkillsPegboard.jsx` |
| Experience | Career receipt from a printer (keys reprint ALL/WORK/CERTS/EDU) | `experience/ExpReceipt.jsx` |
| Projects | Record crate and turntable (lift a sleeve out, tonearm, scratch, tracks) | `projects/ProjCrate.jsx` |

The `Experience` and `Projects` entry files are one-line re-exports, for example `export { default } from './projects/ProjCrate.jsx'`. Do the same for Contact: put the new code in `sections/contact/`, then make `sections/Contact.jsx` a re-export.

**Rejected by the user. Don't propose these:** sticker, comic, clay, doodle, blueprint, "travelling hero", and drafting-grid or "vibe coded" background lines.

## 2. How the user likes to work (follow this)

1. **Offer about four distinct physical-object concepts** for the section. Show them as short descriptions; don't build yet.
   - Previous rounds offered passport / metro / calendar / receipt, and cartridge / crate / desktop OS / light table.
   - Contact ideas that fit the language: a postbox or mail slot, an envelope you seal and post, a typewriter, a rotary phone or answering machine, a telegram counter.
   - **The phone is taken.** The About desk phone already opens the chat.
2. **The user usually says "build all of them and give me demo links".** Build every concept behind a URL switch: `?contact=a|b|c|d`. Without the parameter, the current Contact stays.
   - Projects used `?proj=` in its old `Projects.jsx`; the pattern was `useState(() => VERSIONS[new URLSearchParams(location.search).get('proj')] || Blueprint)`.
3. **The user picks one and usually asks to "make it more interactive".** Then:
   - delete the other versions, the old blueprint, the switch and its CSS;
   - add 3–5 tactile interactions.
4. **Hand over local links:** `http://localhost:4173/?contact=x#contact`. Port 4173 is `vite preview` of `client/dist`, so run `npm run build` in `client/` first. That server is the user's; don't stop it.

## 3. Design rules every section follows

**Ground.** The background is `rgb(var(--rgb-ground))` (the hero yellow) with no grid, lines or textures behind the section.

**Night theme.** The P key toggles `html.paper`.
- Page-level colours must come from the vars, so they flip at night: `--rgb-ground`, `--rgb-ink`, `--rgb-cream`, `--rgb-red`, `--rgb-red-text`, `--rgb-shadow`.
- Objects keep fixed colours in both themes, so a red postbox stays red at night: dark `#1e1712`, cream `#fff4cf`, paper `#fffaf0`, yellow `#ffe27a`, coral `#f08a6e`, gold `#f7d55f`.
- `sections/projects/projShared.css` (`.ps`) shows this split.

**Section shell.**
- Use `<section id="contact" aria-labelledby="contact-title">` with `position: relative; z-index: 1`.
- For the wrap padding, copy `.ps__wrap` (`clamp(84px, 12vh, 140px) clamp(20px, 5vw, 80px) clamp(72px, 10vh, 120px)`, max-width 1360px).

**Heading.**
- Mono 12px uppercase eyebrow.
- 900-weight title at `clamp(40px, 5.2vw, 84px)` with id `contact-title`.
- A 17px lead.
- See `ProjHead` in `projects/projShared.jsx`.

**Pet tour.** Exactly one element carries `data-tour="contact"`; the pet's tour points at it.

**Fonts.**
- Sans: `var(--font-sans)`.
- Mono: `'JetBrains Mono', ui-monospace, monospace`, usually set locally as `--mono`.

**Styles.** Use plain CSS per component with a short class prefix (`cr__`, `rc__`, `pb__` and so on). Tailwind exists, but the sections don't use it.

**Libraries already in the project.** Reuse these and don't add overlapping ones:
- GSAP 3.15: `Draggable`, `ScrollTrigger`, `quickTo`.
- framer-motion: `AnimatePresence`, `layout`, `useReducedMotion`.
- animejs v4: `createTimeline`, `animate`, `stagger`.
- lucide-react icons.
- Radix-based dialogs in `components/ui/`.

**Dragging and gestures.**
- Enable them only when `(hover: hover) and (pointer: fine)` matches and reduced motion is off.
- Everything must also work with buttons and the keyboard.
- Use `dragClickables: true` when the drag target is a button.
- Swallow the click that ends a drag with a `justDragged` ref and `setTimeout(…, 0)`.
- On touch, `touch-action: pan-y` drags scroll the page; don't fight it.
- Helpers `reduced()` and `fine()` are in `projects/projShared.jsx`.

**Reduced motion.** No spins, no tweens and no drag; end states show immediately.

**StrictMode is on.** Effects run twice in dev, so kill Draggables and timelines in cleanup.

**Accessibility.**
- Don't put `aria-live` on large regions.
- Use `aria-pressed` / `aria-expanded` on toggles.
- Decorative layers get `aria-hidden`.
- Keep visible focus outlines (the sections use `3px solid rgb(var(--rgb-red))`).

**Phones.** Check 390px and 320px wide. There must be no sideways scroll (`scrollWidth === innerWidth`). Grid children with long nowrap text need `minmax(0, 1fr)`.

**CSS traps found in earlier rounds.**
- Percentage padding on an absolutely positioned element is measured against its containing block, not the element itself.
- `cqw` measures the container's content box, so padding is excluded.
- A `display: grid` `<button>` shrink-wraps its track in Chrome.

## 4. What Contact must keep (functionality, not looks)

Today's Contact is `sections/Contact.jsx` (shell, routing slip, clock), `components/ContactForm.jsx` (form logic) and `sections/Contact.css`. The new design can restyle or re-stage all of it, but these must keep working.

### The form (`ContactForm.jsx`). Keep the logic as is.

**Fields:**
- name (2–80 characters, no HTML);
- email (validated, max 100);
- subject (3–120 characters);
- message (10–2000 characters).

**Validation.**
- `validate()` mirrors `server/utils/contactSchema.js`; keep the two in sync.
- Field errors show only after a submit attempt.
- Errors use `role="alert"`, `aria-invalid` and `aria-describedby`.

**Anti-spam. Do not remove any of these:**
- the `company_website` honeypot (off-screen, `tabIndex -1`, `aria-hidden`);
- the 2.5 s minimum fill time;
- a 30 s cooldown per browser, stored in `localStorage` under `contact:lastSentAt`, with a countdown on the submit button.

**Sending.**
- It posts to `/api/contact` through `lib/api.js`.
- It handles 400 (field errors), 403, 429 and network errors, each with a toast (`react-hot-toast`) and an inline status.

**After a successful send:**
- a request reference such as `REQ-2612-4F1A`;
- a "RECEIVED" stamp and a `SuccessCheck` (Lottie) status message;
- `petReact('celebrate')` from `lib/pet.js`;
- the form resets.

**Extras (these can be re-themed):**
- email typo suggestion via `suggestEmail` ("Did you mean @gmail.com?");
- quick-subject chips that type themselves into the subject;
- a live checklist of which fields would pass right now (0–4 met);
- a message length gauge;
- an optional freehand signature strip, or the typed name signs itself. It is decorative and not sent.

### Direct lines (`RoutingSlip` in `Contact.jsx`)

- Email, GitHub, LinkedIn and location, each with a `CopyButton`.
  - **The email address is assembled client-side** after mount by `useContactEmail()` (`lib/contactEmail.js`), so the raw page source never contains it. Keep that: don't hard-code the address.
- Résumé: View (`onResumeLinkClick`, `lib/resume.js`) and Download (`profile.resume`, `profile.resumeFileName`).
- A live IST clock with "online hours" (9:00–22:00 IST) or "off hours · reply tomorrow".
- The line "Turnaround · 1–2 working days".
- Data comes from `data/profile.js`.

## 5. Things outside the section that point at Contact

Update these when the markup changes:

- **`components/pet/tour.js:12`**: the tour stop is `['contact', () => document.querySelector('#contact .ct__form')]`. Change it to `#contact [data-tour]`; Projects and Experience already use that form.
- **`components/pet/lines.js`**: the contact lines at about lines 84 and 94 talk about "the request form" and "Sign the request". Rewrite them for the new object.
- **`print.css`**: the `#contact` page break, the `.ct__panel` `break-inside`, and the `.ab__wrap` padding.
  - The Footer still uses `.ab__wrap`, so keep that rule.
  - Make the new form print cleanly.
- **`sections/skills/skillsData.js:46`**: Lottie → "Contact success check" `#contact`. It is still valid while `SuccessCheck` is shown.
- **Links that must keep landing on `#contact`:**
  - Hero "contact" button;
  - AboutChat chip;
  - Footer button (`toSheet('contact')`);
  - shortcuts (`G` then `C`);
  - Compass pet;
  - the nav list in `data/profile.js`.
- **`sections/About.css`**: the blueprint styles (`.ab`, `.ab__panel`, `.ab__corner*`, `.ab__bar*`, `.ab__char`, `.ab__outline`, `.ab__meta`, `.ab__rule`, `.ab__head`, `.ab__title`, `.ab__line`) are now used only by Contact.
  - Once the new Contact ships, delete the ones nothing uses.
  - The Footer still uses `.ab__wrap` and `.ab__k`, and `ContactForm` uses `.ab__k`. Grep before deleting.
- **`components/HalftoneFigure.jsx`**: Contact (the `globe`) is its last user. The `iso` figure is already dead, since the old Projects deck is gone. If the new Contact drops the globe, the whole component and its `.ht` styles in `About.css` can go. Ask the user first.

## 6. How to check it

1. Run `npm run build` in `client/`. It must pass.
2. Test on desktop at 1366px and on phones at 390px and 320px, in day and night (P key), plus a reduced-motion pass. Each time:
   - 0 console errors;
   - `document.documentElement.scrollWidth === innerWidth`;
   - `#contact [data-tour]` exists.
3. Exercise the form for real:
   - submit empty, to get field errors and focus on the first one;
   - fix the fields and send;
   - see the success stamp, the reference and the cooldown countdown;
   - try a typo suggestion;
   - click a subject chip;
   - copy buttons, résumé View and Download.
   The API is `server/` (Express). The production site is on Vercel.
4. Drive drags with real mouse events (CDP `Input.dispatchMouseEvent`), not synthetic DOM events.
   - Earlier rounds used a throwaway Chrome-over-CDP screenshot script that lived in the session scratchpad. It may be gone; rewrite it if needed.
   - The site uses smooth scrolling: after `scrollIntoView`, wait about 2 s before reading coordinates, or the drag lands on the wrong section.

## 7. Open items not about Contact (still waiting on the user)

- **Skills:** which pegboard interactions to keep. `?peg=drag|breeze|spotlight|drawers` (all on by default) in `SkillsPegboard.jsx`.
- **About:** which ending to keep. `?end=edge|sign|torn` (default edge) in `about/AboutEnd.jsx`.
- After each pick, remove the code paths that weren't picked.
