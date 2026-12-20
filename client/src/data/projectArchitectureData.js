/**
 * Architecture details shown in the "Architecture" modal of each project card.
 * Keyed by the project `id` in shared/projects.json. A project without an entry simply gets no button.
 *
 * nodes      — request pipeline, in order (label + what that stage does)
 * decisions  — security / engineering decisions
 * snippet    — production code excerpt (language, file name, code)
 */
export const projectArchitecture = {
  'cyberguard-ai': {
    tagline: 'On-device phishing, malware, breach and Wi-Fi checks, with a web build.',
    nodes: [
      { label: 'Flutter App / React Web Client', detail: 'Android app for links, SMS, QR codes, installed apps and Wi-Fi; the browser build covers what the web platform allows.' },
      { label: 'Detection Engines', detail: 'Rules plus small models exported as JSON. The app runs them on the device; the web server runs JavaScript ports of the same engines.' },
      { label: 'Threat Fusion', detail: 'Weighs each source by trust and confidence, lets a highly trusted source raise the verdict and records when sources disagree.' },
      { label: 'Local Storage / MongoDB', detail: 'The app keeps history in encrypted Hive boxes; the web build stores it in MongoDB behind a session cookie.' },
    ],
    decisions: [
      'An on-device model can miss a URL that a major threat feed already lists, so a source above a trust threshold, reporting a high score with enough confidence, lifts the verdict to at least “dangerous”.',
      'A source that is switched off, offline or failing is left out of the average instead of counting as a clean result, so an outage never makes a link look safer.',
      'Password breach checks send only the first five characters of the SHA-1 hash and compare the rest on the device.',
      'The web server reads the same model files as the app, so the phone and the browser cannot drift apart on what counts as phishing.',
    ],
    snippet: {
      language: 'javascript',
      filename: 'web/server/src/engines/fusionEngine.js',
      code: `// 1. Trust x confidence weighted mean
let weightedSum = 0;
let weightTotal = 0;
for (const v of verdicts) {
  const w = v.trustWeight * v.confidence;
  weightedSum += w * v.maliciousScore;
  weightTotal += w;
}
let score = weightTotal === 0 ? 0 : Math.round(weightedSum / weightTotal);

// 2. Arbitration override
const trustedFlags = verdicts.filter(
  (v) =>
    v.trustWeight >= TrustWeights.trustedOverrideThreshold &&
    v.maliciousScore >= OVERRIDE_MIN_SCORE &&
    v.confidence >= OVERRIDE_MIN_CONFIDENCE,
);`,
    },
  },

  'mulegraph-ai': {
    tagline: 'Money-mule investigation: readable rules and a Random Forest, explained per alert.',
    nodes: [
      { label: 'React Console · Flutter App · Customer Portal', detail: 'Investigators work in a React and TypeScript console with a Cytoscape.js network view; an Android app and a customer reporting portal use the same API.' },
      { label: 'Express API + Firebase Auth', detail: 'Verifies Firebase sign-in, applies five roles and limits each organisation to its own accounts; names and UPI IDs are masked for admins and auditors.' },
      { label: 'Redis Streams Scoring Worker', detail: 'Scores payments off the request path with rules for many senders, money passed on, quick pass-through and bursts.' },
      { label: 'FastAPI Random Forest + SHAP', detail: 'Returns a mule probability from account features and explains which ones drove it. If it does not answer in time, the rules decide alone.' },
      { label: 'PostgreSQL + Neo4j', detail: 'PostgreSQL is the system of record; Neo4j serves network queries, with PostgreSQL as the fallback.' },
    ],
    decisions: [
      'The score is a weighted mean of a transparent rule score and the model’s probability, with extra points when counterparties already have alerts. Alerts keep working if the model service is down.',
      'Actions against an account follow maker-checker: one person proposes, another approves, and the holder can appeal a hold.',
      'Case reports are exported as PDF and their SHA-256 is registered; the evidence check hashes a file on the device, so the file itself is never uploaded.',
      'All data is synthetic. Results on synthetic accounts say little about real banking traffic, and no bank, NPCI or RBI system is connected.',
    ],
    snippet: {
      language: 'typescript',
      filename: 'api/src/worker/scoring.ts',
      code: `/**
 * Blended score. With the model's answer: the weighted mean of the rule score and the model's
 * probability (as 0-100). Without it (timeout or error): the rule score alone. Either way, up to
 * graphBoostMax points are added when the account's counterparties already have alerts.
 */
export const blend = (rule: number, mlProb: number | null, boost: number, c: Config) => {
  const base = mlProb === null ? rule : (c.ruleWeight * rule + c.mlWeight * 100 * mlProb) / (c.ruleWeight + c.mlWeight);
  return Math.round(clamp(base + boost, 0, 100) * 100) / 100;
};

/** 0 to graphBoostMax: full marks when 3 or more counterparties already have a live alert. */
export const graphBoost = (flaggedCounterparties: number, c: Config) =>
  Math.round(c.graphBoostMax * Math.min(flaggedCounterparties / 3, 1) * 100) / 100;`,
    },
  },

  'multi-college-library': {
    tagline: 'Role-scoped library circulation for several colleges.',
    nodes: [
      { label: 'React Admin and Student App + Axios', detail: 'All API calls go through one Axios instance that attaches the access token and refreshes it once when it expires.' },
      { label: 'Express REST API', detail: 'Routes for colleges, departments, libraries, books, students, staff and loans, with rate limits on public sign-in routes.' },
      { label: 'JWT + Role Scoping', detail: 'Checks the account is still active on every request, then filters each query to the caller’s college or library.' },
      { label: 'MongoDB with Conditional Updates', detail: 'Copy counts change only through conditional updates, so the last copy cannot be lent twice.' },
    ],
    decisions: [
      'Several requests can fail with 401 at once when a token expires. They share a single refresh call and are then retried, so a session is not dropped by competing refreshes.',
      'Access tokens last 15 minutes and refresh tokens 7 days, signed with separate secrets and tagged by type so neither works in the other’s place.',
      'The deployment is a single MongoDB server without multi-document transactions, so a copy is claimed with one atomic conditional decrement and handed back if the loan insert fails.',
      'Returns, renewals and fine settlement are conditional updates: a double submit gets a 409 instead of being applied twice.',
    ],
    snippet: {
      language: 'javascript',
      filename: 'api/axiosInstance.js',
      code: `// A single shared refresh call for every request that hits 401 at once.
let refreshPromise = null;

const refreshAccessTokenOnce = () => {
    if (!refreshPromise) {
        const refreshToken = getRefreshToken();
        if (!refreshToken) return Promise.reject(new Error("No refresh token"));

        refreshPromise = axios
            .post(\`\${BASE_URL}/user/refresh\`, { refreshToken })
            .then((res) => {
                const newAccessToken = res?.data?.accessToken;
                if (!newAccessToken) throw new Error("Refresh response had no accessToken");
                setAccessToken(newAccessToken);
                return newAccessToken;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
};`,
    },
  },

  'devtrack-se-platform': {
    tagline: 'Lifecycle workspace where requirements, tasks, tests, bugs and releases stay linked.',
    nodes: [
      { label: 'Vanilla JavaScript Single-Page App', detail: 'MoSCoW backlog, Kanban board, test runs, bug tracker, releases and the traceability matrix, built with Vite and Tailwind CSS.' },
      { label: 'Shared Domain Rules', detail: 'Roles, permissions and traceability are pure functions used by the app, the API and the tests.' },
      { label: 'LocalStorage + Firebase Sync', detail: 'The workspace lives in the browser and syncs to teammates through Firestore, whose security rules enforce the role table.' },
      { label: 'Node.js API · Prisma Schema · Docker', detail: 'A Node.js API with role checks and an audit trail, a PostgreSQL data model in Prisma, and Compose and Kubernetes files for running it.' },
    ],
    decisions: [
      'The traceability matrix starts from each requirement and gathers its tasks, test cases, test runs, bugs and releases. A requirement counts as verified only when the latest run of every linked test case passed.',
      'Four roles (Owner, Developer, Tester, Viewer) come from one permission table that the app, the API and the Firestore rules all follow.',
      'The API signs invitation links with HMAC and compares signatures in constant time, so an edited link is rejected.',
      'The API’s audit trail chains each entry to the hash of the one before it, so editing an old entry breaks verification.',
    ],
    snippet: {
      language: 'javascript',
      filename: 'src/rules.js',
      code: `export function buildTraceability({ requirements, tasks, testCases, testRuns, bugs, releases }) {
  return requirements.map(req => {
    const linkedTasks = tasks.filter(t => t.requirementIds?.includes(req.id));
    const linkedTestCases = testCases.filter(tc => tc.requirementIds?.includes(req.id));
    const linkedTestRuns = linkedTestCases.flatMap(tc => testRuns.filter(tr => tr.testCaseId === tc.id));
    const linkedBugs = bugs.filter(b => b.relatedRequirementId === req.id);
    const linkedReleases = releases.filter(r =>
      r.id === req.targetRelease || linkedTasks.some(t => r.taskIds?.includes(t.id))
    );
    return {
      requirement: req,
      tasks: linkedTasks,
      testCases: linkedTestCases,
      testRuns: linkedTestRuns,
      bugs: linkedBugs,
      releases: linkedReleases
    };
  });
}`,
    },
  },

  'hybrid-crypto-framework': {
    tagline: 'Zero-trust end-to-end encryption: the server only ever relays ciphertext.',
    nodes: [
      { label: 'React + Web Crypto Client', detail: 'Generates 2048-bit RSA keys in the browser, keeps private keys in IndexedDB, and encrypts and signs every message before it leaves the page.' },
      { label: 'AES-256-GCM + RSA-OAEP Hybrid Encryption', detail: 'A single-use AES-256 session key encrypts each message; only that small key is encrypted with the receiver’s RSA-OAEP public key.' },
      { label: 'RSA-PSS Signed Packet', detail: 'The sender signs a canonical form of the whole packet, timestamp and sequence number included; the receiver verifies it before decrypting.' },
      { label: 'Express + Socket.IO Relay', detail: 'Relays ciphertext live and serves public keys. Stale or future timestamps and repeated message IDs or sequence numbers are rejected as replays.' },
      { label: 'MongoDB + Argon2id / JWT', detail: 'Accounts with Argon2id password hashes and JWT sessions; ciphertext, replay records and security events are stored for the audit dashboard.' },
    ],
    decisions: [
      'Hybrid encryption: AES-256-GCM encrypts the message with a fresh session key, and RSA-OAEP encrypts only that key, so data stays fast to encrypt while keys are still exchanged asymmetrically. GCM’s authentication tag also exposes any change to the ciphertext.',
      'The RSA-PSS signature covers a canonical, sorted-key form of every security-sensitive field (sender, receiver, timestamp, sequence number, encrypted session key, nonce, ciphertext and auth tag), so no metadata can be altered without breaking verification.',
      'Zero-trust server: key generation, encryption, decryption, signing and verification all happen in the browser. The server is a relay and public-key directory, so a compromised server reveals only ciphertext.',
      'Replay protection on the relay: a packet is rejected if its timestamp is stale or in the future, or if its message ID or sequence number has been seen before in the conversation.',
    ],
    snippet: {
      language: 'typescript',
      filename: 'hybrid-crypto-framework/client/src/crypto/packetBuilder.ts',
      code: `// Canonical form of the packet for signing; the signature field itself is excluded.
export function canonicalizePacket(packet: Partial<SecurePacket>): Uint8Array {
  const signable: Record<string, any> = {
    authTag: packet.authTag,
    ciphertext: packet.ciphertext,
    dataType: packet.dataType,
    encryptedSessionKey: packet.encryptedSessionKey,
    messageId: packet.messageId,
    nonce: packet.nonce,
    protocolVersion: packet.protocolVersion,
    receiverId: packet.receiverId,
    senderId: packet.senderId,
    sequenceNumber: packet.sequenceNumber,
    timestamp: packet.timestamp,
  };

  // Include filename if present (for file transfers)
  if (packet.filename) {
    signable.filename = packet.filename;
  }

  // Deterministic JSON serialization (sorted keys, no whitespace)
  const canonical = JSON.stringify(signable, Object.keys(signable).sort());
  return new TextEncoder().encode(canonical);
}

// buildSecurePacket(): sign the canonical form with the sender's RSA-PSS private key
const canonicalData = canonicalizePacket(packet);
const signature = await signData(canonicalData, signingPrivateKey);
packet.signature = uint8ArrayToBase64(signature);`,
    },
  },

  bookflix: {
    tagline: 'Book recommendations from text, genre and popularity, with a SQL fallback.',
    nodes: [
      { label: 'React + TypeScript Client', detail: 'Catalogue, search, book pages, reviews, bookshelf and admin screens.' },
      { label: 'Spring Boot API', detail: 'JWT sign-in with reader and admin roles, catalogue and interaction routes, and recommendation orchestration.' },
      { label: 'MySQL 8.4 + Flyway', detail: 'Schema migrations and a repeatable seed of public-domain books.' },
      { label: 'FastAPI Recommendation Service', detail: 'TF-IDF and cosine similarity with genre affinity and smoothed popularity, on a private network behind a shared token.' },
    ],
    decisions: [
      'The engine is deliberately simple and explainable: text similarity, genre affinity and popularity, with no deep learning or paid AI service. A reader with only preferred genres still gets suggestions.',
      'If the recommender is disabled, slow or failing, the API answers with a SQL ranking and marks the response as degraded instead of returning a server error.',
      'The user id always comes from the verified token; no endpoint accepts one from the client.',
      'Books are soft-deleted, so likes, reviews and shelves survive and the model is rebuilt without the removed title.',
    ],
    snippet: {
      language: 'text',
      filename: 'docs/ml/recommendation-engine.md',
      code: `Established reader:  0.60 * content + 0.30 * genre + 0.10 * popularity
Cold start:          0.75 * genre   + 0.25 * popularity
No signals:          popularity only
Similar books:       0.85 * cosine  + 0.10 * genre overlap + 0.05 * popularity`,
    },
  },
};

export default projectArchitecture;
