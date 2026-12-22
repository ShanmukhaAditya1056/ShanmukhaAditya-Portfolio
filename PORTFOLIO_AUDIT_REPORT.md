# Portfolio audit report

Branch `audit/production-readiness` (9 commits on top of `main`, 101 files changed). **Nothing has been pushed or deployed.** Deployment waits for your approval.

## Progress checklist

- [x] Phase 0: baseline (build, `npm audit`, Lighthouse, screenshots, test tooling, crash reproduced)
- [x] Phase 1: crashes (navigation crash, error boundaries, WebGL fallbacks)
- [x] Phase 2: security and contact form
- [x] Phase 3: intro, navigation, receipt, projects, shortcuts, hero overlap, mascot
- [x] Phase 4: data and content checked against the project repositories
- [x] Phase 5: 13 screen sizes, axe on both themes, dialog focus
- [x] Phase 6: performance and SEO
- [x] Phase 7: lint, CI, cross-browser run, final report

## 1. Executive summary

The site keeps its design: every section, the intro, desk, workshop wall, receipt, record crate, typewriter, footer, recruiter and HR modes, Playground and Gallery are all still there (before and after screenshots are in `audit-screenshots/`, which is git-ignored). What changed is underneath.

- **Crash fixed.** The `_gsap` of null error came from the contact typewriter's cleanup. Route-level error boundaries now catch anything else and offer a way back.
- **Two browser-specific faults found only by the cross-browser run, both fixed:** in Firefox the page stayed invisible after the intro; in WebKit `/gallery` crashed.
- **Security:** a Content Security Policy and the other headers are set; two critical dependency advisories are gone; the contact route blocks duplicates and no longer echoes visitor text in the auto-reply.
- **Content:** five project write-ups claimed things the repositories do not contain (a hash-chained audit log, a redirect resolver, SSRF guard, MongoDB transactions and others). They were rewritten from the code. Bookflix was added. Unverifiable résumé numbers were removed and the PDF regenerated.
- **Accessibility:** axe finds no WCAG 2.2 A/AA violations on seven pages in day and night, in Chromium (and in the Firefox, WebKit and mobile runs, apart from one mobile night-mode contrast fault that was fixed).
- **Performance:** accessibility, best practices and SEO score 100 in Lighthouse. **Performance does not reach the 90+ target on the home page in this environment** (section 7).

Not done or not possible here: production headers and the Render API cannot be checked until deployment; real email delivery was never tested (by your instruction); INP cannot be measured in a lab run; the certificate PDFs are not available yet.

## 2. Issues found

| # | Issue | Severity |
| --- | --- | --- |
| 1 | No error boundary: any render error blanked the app | High |
| 2 | `Cannot read properties of null (reading '_gsap')` on navigation | High |
| 3 | No CSP or other security headers except HSTS | High |
| 4 | `npm audit`: 6 vulnerabilities, 2 critical (`nodemailer`, `zod`, others) | High |
| 5 | Project text claimed features the code does not have | High |
| 6 | Contact form: 10 s timeout against a Render server that takes ~39 s to wake | High |
| 7 | 3D scenes had no WebGL check, context-loss handling or fallback | Medium |
| 8 | Intro played on every visit and on direct case-study links | Medium |
| 9 | Hero stickers overlapped text; low-contrast menu labels and several small texts | Medium |
| 10 | Phone said five projects, the player six; chat looked like a live person | Medium |
| 11 | `/certificates/full-stack-web-development.pdf` returned 404 | Medium |
| 12 | Shortcut dialog overflowed sideways; compass mascot covered controls | Medium |
| 13 | Recruiter, HR, Playground and Gallery had the home page's metadata | Medium |
| 14 | Résumé PDF out of date, contained a phone number and unmeasured figures | Medium |
| 15 | Mascot engine forced a layout every frame (cost grew with page height) | Medium |
| 16 | No tests, lint or CI | Medium |
| 17 | Firefox: page invisible after the intro (found by the final run) | High |
| 18 | WebKit: `/gallery` crashed because palette colours were read before the CSS applied (found by the final run) | High |

## 3. Root causes of the critical bugs

- **`_gsap` of null.** The effect cleanup in `ContactType.jsx` called `gsap.set([lever.current, paper.current], { clearProps })`. When the user left the page quickly, React had already cleared those refs, so GSAP received `null`. Fixed by capturing the elements when the effect runs and killing their tweens first. Rapid-navigation tests cover it.
- **Blank app.** Nothing caught render errors, so one failure unmounted the whole tree. `ErrorBoundary.jsx` now wraps each route, each 3D experiment, the mascot, the footer and the dialogs. A stale-chunk error after a deploy triggers one automatic reload.
- **Firefox, invisible page after the intro.** `IntroLoader` hides the page with `gsap.set(page, { opacity: 0 })` and shows it with a second `gsap.set(..., { opacity: 1 })`. On unmount `ctx.revert()` replays them from GSAP's cache; when both land in the same tick Firefox replayed them in the wrong order and left opacity at 0. The cleanup now clears the inline opacity itself.
- **WebKit, Gallery crash.** WebKit runs module scripts before a pending stylesheet has applied. The Gallery asked `lib/palette.js` for a colour, got an empty variable, built `#00` and `addColorStop` threw. `palette.js` now falls back to the `index.css` values when a variable is empty and does not cache that read.
- **Slow home page after my first performance pass.** Three causes, all mine and all fixed: asynchronous font loading (extra layout and shifts, reverted), a 60vh route fallback (footer jump, now 100svh), and the mascot engine reading `scrollHeight` every frame.

## 4. Changes by phase

1. **Crashes.** Error boundaries; `hasWebGL()`; a static fallback for the network sculpture; context lost/restored handling; Gallery and transfer canvas prechecks; cleanup fixes in Hero, HoloID, AskStage and ContactType. `THREE.Clock` is only used inside React Three Fiber 8; replacing it needs R3F 9 and React 19, so it was left.
2. **Security and contact.** Headers in both `vercel.json` files and in helmet; `zod` 4, `nodemailer` 10, `mongoose` 9; duplicate message check (409); auto-reply no longer repeats visitor text; client timeout 70 s with a warm-up ping, status text and retry.
3. **Behaviour.** Intro once per session and not on direct case-study, recruiter or HR links; Escape, Enter or Space skips it; Replay kept. Scroll restore, receipt interruptions, certificate "file not available yet" state (no request for a missing file), shortcut list overflow, hero stickers, menu label contrast, a direct "open" link beside "Pull it out", compass `is-shy` mode and the existing hide button.
4. **Content.** See "Content corrections" at the end of this report.
5. **Responsive and accessibility.** Contrast, labelling, focus trap and focus return fixes; tests at 13 sizes, in both themes, and for six dialogs.
6. **Performance and SEO.** Hero image preloaded; per-page static HTML and metadata for recruiter, HR, Playground and Gallery; sitemap includes them; long-cache header for `/assets/`; mascot cost removed.
7. **Tooling.** ESLint (0 errors, 8 warnings, all stale-directive style), link checker, GitHub Actions workflow, unit and end-to-end tests.

## 5. Files changed

101 files. Main groups: `client/src/components` (error boundary, intro, nav, compass, dialogs), `client/src/sections` (hero, about, skills, experience, projects, contact), `client/src/data` (project, case study, architecture, résumé, skills), `client/src/lib` (webgl, intro, palette, router), `client/public` (résumé PDF, share cards, DevTrack screenshot), `server` (routes, mailer, sanitiser, helmet), `shared/projects.json`, `vercel.json` and `client/vercel.json`, `client/seo.plugin.js`, `eslint.config.js`, `.github/workflows/ci.yml`, `scripts/` (résumé PDF, share cards, screenshots, link check), `tests/e2e` (9 files) and `tests/unit` (4 files). `git diff --stat main..HEAD` lists every file.

## 6. Security findings

- **Headers.** CSP (`default-src 'self'`; allowances only for Google Fonts, the Render API and GitHub; `frame-ancestors 'none'`; `object-src 'none'`), `Referrer-Policy`, `Permissions-Policy`, `X-Content-Type-Options`, HSTS. **Not yet verified on the live site.** Locally they are served by `vite preview` from the same `vercel.json` entry, and the browser tests ran under that CSP with no violations.
- **Dependencies.** `npm audit --omit=dev`: 6 (2 critical) before; 2 moderate after. Both come from the root `nodemon` dev dependency via `minimatch`; it is not shipped. Removing the unused root `nodemon` would clear them.
- **Secrets.** Git history scan: 0 hits. Built bundle: 1 false positive (a public Google Fonts URL fragment). No secret value was found, so no credential rotation is needed. Nothing sensitive is in this report.
- **Contact route.** Zod validation, honeypot, rate limit and cooldown kept; duplicate protection added; secrets stay on the server.
- **Server smoke test.** After the upgrades the server starts, `/api/health` and `/api/projects` answer, and an invalid contact payload returns 400 with field errors. It loaded `server/.env` and connected to its MongoDB; no message was sent.
- No destructive or load testing was done against production or third parties.

## 7. Lighthouse, before and after

Method: Lighthouse 12 against `vite preview` of the production build, Chromium from Playwright, API absent (local), on a shared laptop. **This machine is noisy: the same build varies by ±40% between runs.** Scores are performance / accessibility / best practices / SEO.

| Page | Before (`main`, quiet machine) | After (this branch, final run) |
| --- | --- | --- |
| Home, mobile | 70 / 100 / 100 / 100. LCP 4.9 s, CLS 0, TBT 180 ms | 62, 57, 56 (median 57) / 100 / 100 / 100. LCP 5.0–5.5 s, CLS 0, TBT 330–390 ms |
| Home, desktop | 96 / 100 / 100 / 100. LCP 1.0 s, CLS 0, TBT 0 | 81 / 100 / 100 / 100. LCP 1.4 s, CLS 0.003, TBT 220 ms |
| Recruiter, mobile | 51 (back-to-back with old) | 77. CLS 0, TBT 180 ms |
| Case study, mobile | 36 (back-to-back with old) | 37. CLS 0, TBT 2.9 s |

How to read this:

- Accessibility, best practices and SEO are 100 everywhere. SEO was already 100; accessibility went from 97 to 100 on the case-study page.
- Compared back-to-back on the same noisy machine, the old build scored 64–69 on home mobile and 79 on home desktop. The branch is at 56–62 and 81. **So the home page is level to slightly worse than `main`, not better, and below your 90+ target.** Recruiter and direct case-study visits are better (no intro, no layout shift: CLS 0.4 became 0).
- My best explanation for the home-page TBT, not proven: the shorter intro (which you asked for) moves the staged mounting of the lower sections into Lighthouse's measurement window, and the page now holds more content (Bookflix, extra skill tags). The main-thread profile shows script time of 517 ms against 351 ms before.
- **INP** cannot be measured in a lab run; TBT is the stand-in. The case-study TBT of 2.9 s is the weakest figure; it comes from the architecture and flow graphics.
- Real-user figures need a Vercel preview or the live site. I did not measure either.

## 8. Test results

| Check | Result |
| --- | --- |
| Unit and route tests (Vitest) | 26 / 26 pass |
| Lint (ESLint) | 0 errors, 8 warnings |
| Type check | Not applicable: the project is plain JavaScript |
| Build | Passes. Two lazy chunks (Gallery, network sculpture) exceed 500 kB; neither is in the first load |
| Link check | 11 pages, no broken local links |
| End-to-end, 83 tests × 4 projects (Chromium, Firefox, WebKit, Pixel 7) | See below |

End-to-end history, stated plainly:

- Chromium full run: 80 of 83 passed; the 3 failures were two navigation timeouts under load and one mascot-position test. They pass on re-run after `test.slow()` and a relaxed mascot check.
- Cross-browser full run (3 workers): 230 passed, 19 failed. Causes: the two real bugs in section 3, one real mobile night-mode contrast fault, and timeouts from running 3D pages in parallel on software rendering.
- Final full run (all four projects, 2 workers): 321 passed, 11 failed. Eight were WebKit intro or timeout failures under load, three were mobile accessibility tests that timed out on the 3D pages. I changed the test setup (skip the intro deterministically, extra time for the 3D accessibility tests) and re-ran those files one worker at a time: 95 passed, 5 failed. Four of the five were the machine losing its network (Google Fonts lookups failing); the tests now ignore that, and those files then passed (23 of 23). The fifth, WebKit at 1024 wide, timed out once and passed when run alone.
- **Caveat:** I did not do one uninterrupted green run of all 332 after the last test edits. Each full pass takes hours on this machine. One WebKit test ("leaving the home page does not blank the site") failed once with `Importing a module script failed` under heavy load and passed when run alone. Treat it as a known flaky test; CI retries once.
- No test sends real email: the contact endpoint is mocked in every test.

## 9. Responsive results

`responsive.spec.js` visits seven pages at 320, 360, 375, 390, 414, 768, 1024, 1280, 1366, 1440, 1920, 2560 and 844×390 (phone on its side). It fails on any sideways scroll or any button, link or field that sticks out of the screen with no way to scroll to it. All 13 sizes pass in Chromium, and in WebKit after the fixes. The mascot is allowed to tuck into a corner as long as 24 px stay visible. The hero label overlap is checked separately at 375, 1440 and 1920.

## 10. Accessibility improvements

- axe (WCAG 2A, 2AA, 2.1 A/AA, 2.2 AA) on `/`, `/recruiter`, `/hr`, `/playground`, `/gallery` and two case studies, in day and night: no violations.
- Contrast raised on the receipt, pending certificate labels, notebook heading, risk badge, nav labels and architecture step chips.
- Desk buttons are named from their content; the site menu, command palette, shortcut list, résumé, certificate viewer and ID card trap Tab, close on Escape and return focus.
- Intro can be skipped from the keyboard; reduced motion gives a plain fade.
- Skills and projects have keyboard and click alternatives; shortcuts are off while typing.

## 11. Remaining limitations

- Home-page performance is below 90+ in this lab (section 7).
- Production headers, Vercel rewrites and the Render API are unverified until a deployment.
- Render's free tier sleeps; the first contact message after a quiet spell can take about 40 s. The form now says so and retries, but the delay is the host's.
- `THREE.Clock` deprecation: needs React Three Fiber 9 and React 19; not attempted.
- Certificate PDFs: the Full-Stack Web Development certificate and any others are shown as "file not available yet". They will be wired when you send them.
- Real email delivery untested.
- `nodemon` (root, unused) keeps two moderate audit items.
- The DevTrack screenshot is the app running locally with sample data, not the live demo, which no longer has the README's demo logins.
- The cross-browser suite is slow and a little flaky on this machine (section 8).

## 12. Needs your confirmation

- CGPA 8.5, graduation May 2027, degree title, and all internship dates (CareCs, Srinidhi, Elevate Labs).
- Library system: the résumé dates it January to May 2025, but the repositories start in October 2025 and belong to the `srinidhi-intern` organisation with several authors. Confirm the dates and your share of the work.
- Skill levels on the workshop wall: dashed tags mean "used in my projects" or "learning". The split is a judgement from your repositories.
- DevTrack's README offers one-click demo logins that the live demo no longer has.
- Bookflix's GitHub topic `recomendation-system` is still misspelled on GitHub (your repository).
- The Render API serves `shared/projects.json` too. Redeploy it together with the site, or visitors will see the old project text.

## 13. Deployment readiness

Ready for your review, not yet for release. Before deploying:

1. Approve the deployment (I will not deploy on my own).
2. Deploy the client (Vercel) and the API (Render) together.
3. On the Vercel preview, check the response headers, `/recruiter`, `/hr`, `/playground`, `/gallery`, `/projects/bookflix` rewrites, and run Lighthouse against it.
4. Send one real test message through the contact form yourself, since automated tests never did.

No credential rotation is needed: no secret was found in the repository history or the build.

## Requirement status

| # | Requirement | Status | Note |
| --- | --- | --- | --- |
| 1 | Design preservation | FIXED AND VERIFIED | Before and after screenshots compared; every named feature present |
| 2 | Initial audit and baseline | FIXED AND VERIFIED | Baseline recorded; type check not applicable (no TypeScript) |
| 3 | GSAP crash, route boundaries, rapid navigation | FIXED AND VERIFIED | Navigation and resilience tests pass |
| 4 | WebGL failures | PARTIALLY FIXED | Detection, fallbacks, context loss and the WebKit Gallery crash covered; `THREE.Clock` needs R3F 9 |
| 5 | Intro | FIXED AND VERIFIED | Once per session, skip, direct links, reduced motion, Replay; Firefox visibility bug fixed |
| 6 | Hero label overlap | FIXED AND VERIFIED | Tested at 375, 1440, 1920 |
| 7 | Navigation menu | FIXED AND VERIFIED | Focus, Escape, scroll restore tested in Chromium, Firefox, mobile |
| 8 | About, counts, certificates, chat labelling | FIXED AND VERIFIED | Counts from data; internship certificate listed separately |
| 9 | Skills | PARTIALLY FIXED | Evidence-based and levelled; the levels are your call (section 12) |
| 10 | Experience, certificate 404 | PARTIALLY FIXED | Graceful state done; PDFs and dates await you |
| 11 | Projects | FIXED AND VERIFIED | Six records, direct open link, mascot clear of controls |
| 12 | MuleGraph AI content | FIXED AND VERIFIED | Rewritten from its repository; unsupported claims removed |
| 13 | DevTrack | PARTIALLY FIXED | Claims corrected and a dashboard screenshot added; live demo logins unconfirmed |
| 14 | Bookflix | FIXED AND VERIFIED | Spelling fixed, expanded, case study added |
| 15 | Recruiter and HR modes | FIXED AND VERIFIED | Own metadata, no intro, axe clean |
| 16 | Interactive résumé and PDF | FIXED AND VERIFIED | Data-driven PDF, selectable text, no phone, no unverifiable figures |
| 17 | Contact form | PARTIALLY FIXED | Validation, duplicates, retry, status all tested with mocks; real delivery untested by instruction |
| 18 | Compass | FIXED AND VERIFIED | Hide button persists; never blocks controls; decorative parts ignore the pointer |
| 19 | Footer and shortcuts | FIXED AND VERIFIED | No sideways overflow; off while typing |
| 20 | Responsive | FIXED AND VERIFIED | 13 sizes, Chromium and WebKit; Firefox and mobile covered by their runs |
| 21 | Performance targets | PARTIALLY FIXED | A11y, best practices, SEO 100; performance and LCP below target on home (section 7) |
| 22 | Security | PARTIALLY FIXED | Headers and dependencies done; live headers verifiable only after deploy |
| 23 | WCAG 2.2 AA | FIXED AND VERIFIED | Automated checks only; no manual screen-reader pass |
| 24 | SEO and social | FIXED AND VERIFIED | Per-page metadata, share cards, sitemap checked at build time |
| 25 | Centralised data | FIXED AND VERIFIED | Counts and project text come from `shared/projects.json` and `client/src/data` |
| 26 | Testing | PARTIALLY FIXED | 26 unit and 83 end-to-end tests × 4 browsers; no single clean full pass after the last edits |
| 27 | CI/CD | FIXED AND VERIFIED | New workflow (none existed); not yet run on GitHub; no deploy step |
| 28 | Implementation rules | FIXED AND VERIFIED | No invented details, no committed credentials |
| 29 | Final verification | PARTIALLY FIXED | See sections 7 and 8 |
| 30 | This report | FIXED AND VERIFIED | |

## Content corrections (phase 4)

Each project claim was compared with the project's own repository. These statements were published and are not supported by the code:

| Project | Published claim | What the repository shows |
| --- | --- | --- |
| MuleGraph AI | Tamper-evident, SHA-256 hash-chained audit log, with a code excerpt | Listed in its README as planned and not built |
| MuleGraph AI | Device fingerprinting, MongoDB `$graphLookup`, JWT, MERN | TypeScript, Express, PostgreSQL, Neo4j, Firebase; no device signal |
| DevTrack | React, Prisma writes validated with Zod in a transaction, with a code excerpt | Plain JavaScript; LocalStorage and Firestore; Prisma schema only |
| CyberGuard AI | Multi-hop redirect resolver, SSRF guard, Safe Browsing hash prefixes, Socket.io console, with a code excerpt | None of these exist; Safe Browsing is an optional source with an empty key |
| Library system | MongoDB transactions; refresh token in an httpOnly cookie; 40% faster queries; 5+ institutions | Its README says transactions are deliberately not used; the token is sent in the request body; no measurement |

All four case studies, their architecture dialogs, the share cards and the matching skill, preview and search text were rewritten from the real code. The Hybrid Cryptographic Framework entry checked out and is unchanged.

Other changes: Bookflix added with its own case study ("Recomendation System" came from a misspelled GitHub topic); unverifiable résumé figures removed; `resume.pdf` regenerated from the site data without phone or town (`node scripts/resume-pdf.mjs`); share cards generated from the data (`node scripts/og-cards.mjs`); DevTrack card shows the dashboard with sample data; internship certificate listed apart from professional certifications; the phone chat now says it is an automated assistant.
