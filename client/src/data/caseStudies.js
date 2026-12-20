/**
 * Case studies, keyed by URL slug (/projects/<slug>). Used by pages/CaseStudy.jsx, the router (App.jsx), the
 * project cards and, at build time, seo.plugin.js (per-page titles, share cards, sitemap, no-JS copy).
 * Every statement here and in projectArchitectureData.js was checked against the project's own repository; keep it
 * that way when editing. `name` is the short title used in page titles.
 */
export const CASE_STUDIES = {
  'mulegraph-ai': {
    name: 'MuleGraph AI',
    projectId: 'mulegraph-ai',
    smoothScroll: true, // the one page that uses Lenis
    problem: [
      'Money mules move fraud proceeds through chains of accounts so that no single transfer looks suspicious. An investigator needs to see the network, not individual rows: who sends to whom, how much is passed on, and how fast.',
      'A score on its own is not enough either. Whoever acts on an alert has to see why it fired, and a second person should approve anything done to an account.',
    ],
    contribution: [
      'Built the investigator console in React and TypeScript with a Cytoscape.js network view, plus an Android app in Flutter and a separate portal where a customer can report a scam payment.',
      'Built the Express and TypeScript API with Firebase sign-in and five roles (investigator, supervisor, bank analyst, admin, auditor); each organisation sees only its own accounts and cases.',
      'Scored payments in a Redis Streams worker that combines readable rules with a scikit-learn Random Forest served by FastAPI, with SHAP explanations.',
      'Added alerts, cases, customer complaints, bank actions with maker-checker approval, appeals and PDF case reports.',
      'All data is synthetic, from a generator and a simulator. The project is not connected to any bank, NPCI or RBI system.',
    ],
    decisionIndex: 0,
    decisionTitle: 'Rules and model, blended',
    interactive: 'explorer',
    interactiveTitle: 'Try the Transfer Explorer',
  },
  devtrack: {
    name: 'DevTrack',
    projectId: 'devtrack-se-platform',
    smoothScroll: false,
    problem: [
      'Requirements, sprint work and QA evidence usually live in different tools. Without a link between them, nobody can show which tests prove which requirement, or which "must have" never shipped.',
      'DevTrack keeps that thread in one workspace: MoSCoW-prioritised requirements, Kanban sprints, QA test runs, bugs and releases, linked to each other.',
    ],
    contribution: [
      'Built the single-page app in plain JavaScript (ES modules) with Tailwind CSS and Vite: backlog, Kanban board, test runs, bug tracker, releases and the traceability matrix.',
      'Stored the workspace in LocalStorage and shared it between teammates through Firebase Auth and Firestore, with security rules that enforce the same role table as the app.',
      'Wrote a Node.js API with scrypt password hashing, role checks, sign-in rate limiting and a hash-chained audit trail.',
      'Added a Prisma schema for PostgreSQL, Docker Compose, Kubernetes manifests and a GitHub Actions workflow, and deployed the demo on Vercel.',
    ],
    decisionIndex: 0,
    decisionTitle: 'Bidirectional traceability matrix',
    interactive: 'traceability',
    interactiveTitle: 'Trace a requirement',
  },
  'cyberguard-ai': {
    name: 'CyberGuard AI',
    projectId: 'cyberguard-ai',
    smoothScroll: false,
    problem: [
      'Phishing reaches a phone by link, SMS and QR code, while risky apps and open Wi-Fi add their own threats. Many tools answer by uploading what you browse to a server.',
      'CyberGuard AI covers those cases in one Android app that reaches its verdicts on the device, with a separate web build for what a browser is able to check.',
    ],
    contribution: [
      'Built the Flutter app: link, SMS and QR phishing checks, app-permission analysis, breach lookups, a Wi-Fi scanner and a combined security score.',
      'Trained the models and exported them as JSON for on-device use: logistic regression for links, a Random Forest, LightGBM and graph network ensemble for app permissions, and an Isolation Forest for Wi-Fi.',
      'Checked passwords for breaches by k-anonymity, so only the first five characters of the hash leave the device.',
      'Built the web version on React, Express and MongoDB, with the detection engines ported to JavaScript and reading the same model files.',
    ],
    decisionIndex: 0,
    decisionTitle: 'A trusted source can overrule the model',
  },
  'multi-college-library': {
    name: 'Multi-College Library',
    projectId: 'multi-college-library',
    smoothScroll: false,
    problem: [
      'A library system shared by several colleges has to keep each college to its own records, while students borrow from the same kind of catalogue everywhere.',
      'Borrowing also has to stay correct when two people ask for the last copy at the same moment.',
    ],
    contribution: [
      'Built a React admin and student app and an Express API on MongoDB for colleges, departments, libraries, books, students, staff and loans.',
      'Added roles for super admin, college admin, librarian and student, with every list filtered on the server to the caller’s college or library.',
      'Used short-lived access tokens with refresh tokens, hashed one-time codes and rate limits on the public sign-in routes.',
      'Built circulation with QR check-in, borrowing by scanning a book, renewals, returns and fines.',
    ],
    decisionIndex: 0,
    decisionTitle: 'One refresh for many failed requests',
  },
  'hybrid-crypto-framework': {
    name: 'Hybrid Cryptographic Framework',
    projectId: 'hybrid-crypto-framework',
    smoothScroll: false,
    problem: [
      'A message sent through an ordinary chat server can be read, altered or replayed by anyone who controls that server or the network in between.',
      'This framework treats the server as untrusted: messages are encrypted and signed in the browser, and the server only relays ciphertext and hands out public keys. Built as a final-year capstone, it demonstrates confidentiality, integrity, authentication, tamper detection and replay protection over an insecure network.',
    ],
    contribution: [
      'Built the React + TypeScript client on the Web Crypto API: 2048-bit RSA keys generated in the browser, private keys kept in IndexedDB.',
      'Implemented hybrid encryption: a single-use AES-256-GCM session key per message, itself encrypted with the receiver’s RSA-OAEP public key.',
      'Signed every packet with RSA-PSS over a canonical form of all its security-sensitive fields, and verified the signature before decrypting.',
      'Wrote the Node.js + Express relay on Socket.IO, which rejects stale or future timestamps and repeated message IDs or sequence numbers, so captured packets cannot be replayed.',
      'Added a security dashboard and attack simulator that show eavesdropping, tampering and replay attempts failing, with Argon2id password hashing and JWT sessions for accounts.',
    ],
    decisionIndex: 1,
    decisionTitle: 'Sign the whole packet, not just the message',
  },
  bookflix: {
    name: 'Bookflix',
    projectId: 'bookflix',
    smoothScroll: false,
    problem: [
      'Readers facing a large catalogue need suggestions from the first visit, before there is any history to learn from, and the site should keep working when the recommender is down.',
      'Bookflix pairs a catalogue, reviews and a personal bookshelf with a small recommendation engine whose reasoning can be read.',
    ],
    contribution: [
      'Built the React and TypeScript front end for readers and admins.',
      'Built the Spring Boot (Java 21) API on MySQL with Flyway migrations: JWT sign-in, catalogue, likes, reviews, bookshelf and admin routes.',
      'Built the recommendation service with FastAPI and scikit-learn: TF-IDF similarity, genre affinity and popularity, reachable only on the private network.',
      'Made the API fall back to genre and popularity ranking from SQL whenever the recommender fails, instead of returning an error.',
      'Seeded the catalogue with public-domain demo books.',
    ],
    decisionIndex: 0,
    decisionTitle: 'Explainable recommendations with a fallback',
  },
};

/** Project id (shared/projects.json) → case study path. */
export const CASE_STUDY_PATH = Object.fromEntries(Object.entries(CASE_STUDIES).map(([slug, s]) => [s.projectId, `/projects/${slug}`]));
