/**
 * Case studies, keyed by URL slug (/projects/<slug>). Used by pages/CaseStudy.jsx, the router (App.jsx), the
 * project cards and, at build time, seo.plugin.js (per-page titles, share cards, sitemap, no-JS copy).
 * Every statement is grounded in shared/projects.json (outcome, stack, links) and projectArchitectureData.js
 * (pipeline, decisions, production snippet). `name` is the short title used in page titles.
 */
export const CASE_STUDIES = {
  'mulegraph-ai': {
    name: 'MuleGraph AI',
    projectId: 'mulegraph-ai',
    smoothScroll: true, // the one page that uses Lenis
    problem: [
      'Money mules move fraud proceeds through chains of accounts so that no single transfer looks suspicious. An investigator needs to see the network, not individual rows: who sends to whom, how fast, and which accounts share a device.',
      'They also need to trust the investigation itself. Every annotation and action has to be on a record that cannot be quietly rewritten.',
    ],
    contribution: [
      'Built the investigation dashboard end to end on the MERN stack: the interactive React graph canvas, the API and the data layer.',
      'Implemented JWT authentication with role-based access (investigator, analyst, admin) on every route and graph query.',
      'Wrote the detection layer: transaction-velocity and device-fingerprint checks, plus a MongoDB aggregation pipeline that walks transfer chains with $graphLookup to surface circular flows.',
      'Designed the audit log as an append-only, SHA-256 hash-chained collection.',
    ],
    decisionIndex: 1,
    decisionTitle: 'Tamper-evident audit log',
    interactive: 'explorer',
    interactiveTitle: 'Try the Transfer Explorer',
  },
  devtrack: {
    name: 'DevTrack',
    projectId: 'devtrack-se-platform',
    smoothScroll: false,
    problem: [
      'Requirements, sprint work and QA evidence usually live in different tools. Without a link between them, nobody can show which tests prove which requirement, or which "must have" never shipped.',
      'DevTrack keeps that thread in one workspace: MoSCoW-prioritised requirements, Kanban sprints, QA test runs and CI/CD pipeline simulations, linked to each other.',
    ],
    contribution: [
      'Built the Vite + React dashboard: MoSCoW backlog, Kanban sprints, traceability matrix and QA telemetry views.',
      'Wired Firebase for auth, workspace roles and real-time board updates.',
      'Modelled requirements, tasks, test runs and pipeline events in PostgreSQL through Prisma, validating every mutation with Zod inside a transaction.',
      'Deployed the live demo on Vercel.',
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
      'Phishing links rarely point straight at the phishing page. They hide behind URL shorteners and tracking redirects, so checking the link someone was sent says little about where it actually lands.',
      'CyberGuard AI checks the whole route, on mobile and on the web: it follows every redirect hop, looks each URL up against Google Safe Browsing and pushes the verdict to a live alert console. It also inspects Wi-Fi security.',
    ],
    contribution: [
      'Built the Express API behind the Flutter and React clients, with a per-IP sliding-window rate limiter and a strict request schema in front of every scan.',
      'Wrote the multi-hop redirect resolver: manual HEAD requests, at most 5 hops with a 3 s timeout each, and an SSRF guard that rejects private, loopback and link-local addresses before any hop is fetched.',
      'Integrated Google Safe Browsing through hash-prefix lookups, so only 4-byte SHA-256 prefixes leave the server, with an in-memory TTL cache for repeated prefixes.',
      'Streamed verdicts and redirect chains to a Socket.io alert console in real time, scoring the whole chain rather than only the final URL.',
    ],
    decisionIndex: 0,
    decisionTitle: 'Resolve every redirect before checking it',
  },
  'multi-college-library': {
    name: 'Multi-College Library',
    projectId: 'multi-college-library',
    smoothScroll: false,
    problem: [
      'Each college kept its own library records, so catalogue, members and loans could not be run from one place and much of the circulation work was done by hand.',
      'One shared platform for 5+ institutions brings two hard requirements: a student or admin at one college must only ever see that college’s records, and borrowing must stay consistent when many people use the same catalogue at once.',
    ],
    contribution: [
      'Developed a centralized MERN platform that automates library operations for 5+ institutions: catalogue, members, loans and reservations behind versioned REST routes with validated request bodies.',
      'Designed optimized MongoDB schemas with strategic indexing, cutting average query retrieval time by 40%.',
      'Secured every endpoint with JWT authentication and RBAC, plus a tenant guard that scopes each query to the caller’s institutionId on the server.',
      'Wrote the Axios interceptor that rotates expired access tokens silently and replays queued requests; refresh tokens live in an httpOnly, SameSite cookie.',
      'Ran borrow and return inside MongoDB transactions, so stock, loan and member records always change together.',
    ],
    decisionIndex: 0,
    decisionTitle: 'Silent token rotation',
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
};

/** Project id (shared/projects.json) → case study path. */
export const CASE_STUDY_PATH = Object.fromEntries(Object.entries(CASE_STUDIES).map(([slug, s]) => [s.projectId, `/projects/${slug}`]));
