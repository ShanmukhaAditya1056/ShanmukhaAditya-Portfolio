import { BookOpen, Code2, FileCode2, Globe2, KeyRound, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import TransferGraph from './TransferGraph.jsx';
import './ProjectMedia.css';

/* All sizes are container-relative (cqw) so a preview looks identical in a featured card and a small grid card. */
const c = (n) => `${n}cqw`;
const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" };

function Window({ title, children }) {
  return (
    <div className="absolute flex flex-col overflow-hidden border border-white/12 bg-av-cream/90 shadow-[0_20px_40px_-20px_rgb(var(--rgb-shadow)/0.35)]" style={{ inset: `${c(10)} ${c(6)} ${c(4)}`, borderRadius: c(2.2) }}>
      <div className="flex shrink-0 items-center border-b border-white/10 bg-white/[0.04]" style={{ gap: c(0.9), padding: `${c(1.3)} ${c(1.8)}` }}>
        {['rgb(var(--rgb-ink))', 'rgb(var(--rgb-ink))', 'rgb(var(--rgb-ink))'].map((col, i) => (
          <i key={i} className="rounded-full" style={{ width: c(1.3), height: c(1.3), background: col, opacity: 0.8 }} />
        ))}
        <span className="truncate text-white/55" style={{ ...mono, fontSize: c(1.9), marginLeft: c(1) }}>
          {title}
        </span>
      </div>
      <div className="relative min-h-0 flex-1" style={{ padding: c(2.4) }}>
        {children}
      </div>
    </div>
  );
}

/** CyberGuard AI: URL scan with multi-hop redirect chain and a Safe Browsing verdict. */
function CyberGuardPreview() {
  const checks = [
    ['Rules engine', 'flagged'],
    ['On-device model', 'flagged'],
    ['Domain reputation', 'unknown'],
  ];
  return (
    <Window title="CyberGuard · URL scan">
      <div className="flex items-center border border-white/15 bg-white/[0.05] text-white/80" style={{ ...mono, fontSize: c(2.2), gap: c(1.2), padding: `${c(1.2)} ${c(1.8)}`, borderRadius: c(1.4) }}>
        <Globe2 style={{ width: c(2.4), height: c(2.4) }} className="text-av-ink" aria-hidden="true" />
        secure-login-verify.example
      </div>
      <ol className="flex flex-col" style={{ marginTop: c(2.2), gap: c(1.1) }}>
        {checks.map(([name, result], i) => (
          <li key={name} className="flex items-center justify-between text-white/75" style={{ ...mono, fontSize: c(2) }}>
            <span className="flex items-center" style={{ gap: c(1.2) }}>
              <span className="text-white/40">check {i + 1}</span>
              {name}
            </span>
            <span className={result === 'flagged' ? 'text-av-ink' : 'text-white/45'}>{result}</span>
          </li>
        ))}
      </ol>
      <div className="absolute flex items-center justify-between border border-av-ink/40 bg-av-ink/10" style={{ left: c(2.4), right: c(2.4), bottom: c(2.4), padding: `${c(1.4)} ${c(1.8)}`, borderRadius: c(1.4) }}>
        <span className="flex items-center font-semibold text-av-ink" style={{ fontSize: c(2.3), gap: c(1) }}>
          <ShieldAlert style={{ width: c(2.6), height: c(2.6) }} aria-hidden="true" /> Phishing · high risk
        </span>
        <span className="text-white/55" style={{ ...mono, fontSize: c(1.8) }}>On-device verdict</span>
      </div>
    </Window>
  );
}

/** Multi-College Library: tenant switcher + circulation table. */
function LibraryPreview() {
  const rows = [
    ['Operating System Concepts', 'Borrowed', 'Due 12 Dec'],
    ['Database System Concepts', 'Available', '4 copies'],
    ['Computer Networks', 'Reserved', 'Queue 2'],
    ['Data Structures in C', 'Available', '2 copies'],
  ];
  const tone = { Borrowed: 'text-av-ink', Available: 'text-av-ink', Reserved: 'text-av-ink' };
  return (
    <Window title="Library · Circulation">
      <div className="flex" style={{ gap: c(1), marginBottom: c(2) }}>
        {['College A', 'College B', 'College C'].map((t, i) => (
          <span key={t} className={`border ${i === 0 ? 'border-linen/70 bg-linen/15 text-white' : 'border-white/12 text-white/55'}`} style={{ fontSize: c(1.9), padding: `${c(0.6)} ${c(1.5)}`, borderRadius: c(5) }}>
            {t}
          </span>
        ))}
      </div>
      <ul className="flex flex-col" style={{ gap: c(1) }}>
        {rows.map(([title, status, info]) => (
          <li key={title} className="flex items-center justify-between border-b border-white/8 text-white/80" style={{ fontSize: c(2.05), paddingBottom: c(0.9) }}>
            <span className="flex items-center" style={{ gap: c(1.2) }}>
              <BookOpen style={{ width: c(2.2), height: c(2.2) }} className="text-white/40" aria-hidden="true" />
              {title}
            </span>
            <span className="flex items-center" style={{ gap: c(1.6) }}>
              <span className={`font-semibold ${tone[status]}`}>{status}</span>
              <span className="text-white/40" style={{ ...mono, fontSize: c(1.7) }}>{info}</span>
            </span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

/** Hybrid Cryptographic Framework: AES-256-GCM message, RSA-OAEP key exchange, RSA-PSS signature. */
function CryptoPreview() {
  return (
    <Window title="Secure channel · E2E">
      <div className="flex items-center justify-between" style={{ gap: c(1.6) }}>
        <div className="border border-white/15 bg-white/[0.06] text-white/90" style={{ fontSize: c(2.2), padding: `${c(1.3)} ${c(1.8)}`, borderRadius: c(1.6) }}>
          “Meet at 10:30”
        </div>
        <Lock style={{ width: c(3), height: c(3) }} className="shrink-0 text-av-ink" aria-hidden="true" />
        <div className="truncate border border-av-ink/40 bg-av-ink/10 text-av-ink" style={{ ...mono, fontSize: c(1.9), padding: `${c(1.3)} ${c(1.6)}`, borderRadius: c(1.6) }}>
          9f2c…a17e·b04d
        </div>
      </div>
      <ul className="flex flex-col" style={{ marginTop: c(2.6), gap: c(1.2) }}>
        {[
          [Lock, 'AES-256-GCM', 'message encrypted in the browser'],
          [KeyRound, 'RSA-OAEP', 'session key exchanged'],
          [ShieldCheck, 'RSA-PSS', 'signature verified'],
        ].map(([Icon, alg, text]) => (
          <li key={alg} className="flex items-center text-white/75" style={{ fontSize: c(2), gap: c(1.2) }}>
            <Icon style={{ width: c(2.3), height: c(2.3) }} className="text-av-ink" aria-hidden="true" />
            <span className="font-semibold text-white" style={mono}>{alg}</span>
            {text}
          </li>
        ))}
      </ul>
      <p className="absolute text-white/45" style={{ ...mono, fontSize: c(1.7), left: c(2.4), bottom: c(2) }}>
        server relays ciphertext only
      </p>
    </Window>
  );
}

/** Phishing URL Detection: pattern-dictionary scan + algorithm benchmark (KMP / Rabin-Karp / Aho-Corasick). */
function PatternScanPreview() {
  const bars = [
    ['Aho-Corasick', 34],
    ['KMP', 71],
    ['Rabin-Karp', 88],
  ];
  return (
    <Window title="URL checker · benchmark">
      <div className="border border-white/15 bg-white/[0.05] text-white/80" style={{ ...mono, fontSize: c(2.1), padding: `${c(1.2)} ${c(1.8)}`, borderRadius: c(1.4) }}>
        paypa1-account-verify.com/login
      </div>
      <p className="font-semibold text-av-ink" style={{ fontSize: c(2.2), marginTop: c(1.6) }}>
        Suspicious · 3 patterns matched · risk 0.82
      </p>
      <ul className="flex flex-col" style={{ marginTop: c(2), gap: c(1.1) }}>
        {bars.map(([name, w]) => (
          <li key={name} className="flex items-center" style={{ gap: c(1.4), fontSize: c(1.9) }}>
            <span className="text-white/70" style={{ ...mono, width: c(17) }}>{name}</span>
            <span className="h-[0.7em] rounded-full bg-gradient-to-r from-av-ink to-av-ink" style={{ width: `${w * 0.45}%` }} />
          </li>
        ))}
      </ul>
    </Window>
  );
}

/** Any other repository: a neutral code-window preview with its stack. */
function RepoPreview({ project }) {
  return (
    <Window title={`${project.id}`}>
      <div className="flex h-full" style={{ gap: c(2.4) }}>
        <ul className="flex flex-col text-white/55" style={{ ...mono, fontSize: c(1.9), gap: c(1) }}>
          {['client/', 'server/', 'README.md', 'package.json'].map((f) => (
            <li key={f} className="flex items-center" style={{ gap: c(0.8) }}>
              <FileCode2 style={{ width: c(2), height: c(2) }} aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
        <div className="flex-1 text-white/75" style={{ ...mono, fontSize: c(1.9), lineHeight: 1.7 }}>
          <Code2 style={{ width: c(2.6), height: c(2.6) }} className="mb-[0.6em] text-av-ink" aria-hidden="true" />
          {project.stack.slice(0, 4).map((s) => (
            <div key={s}>
              <span className="text-av-ink">import</span> {s}
            </div>
          ))}
        </div>
      </div>
    </Window>
  );
}

const PREVIEWS = {
  cyberguard: CyberGuardPreview,
  library: LibraryPreview,
  crypto: CryptoPreview,
  'pattern-scan': PatternScanPreview,
  repo: RepoPreview,
};

/**
 * Card media at a fixed 16:10 ratio: a real screenshot when the project has one, otherwise a
 * clearly labelled "Interface preview" drawn from the project's documented functionality.
 */
export default function ProjectMedia({ project }) {
  const media = project.media ?? { type: 'preview', variant: 'repo' };
  if (media.type === 'screenshot') {
    return (
      <div className="project-media">
        <img src={media.src} alt={media.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" />
        <span className="project-media__badge">Live demo screenshot</span>
      </div>
    );
  }
  const Preview = PREVIEWS[media.variant];
  return (
    <div className="project-media project-media--preview" role="img" aria-label={`Interface preview of ${project.title} (illustration, not a screenshot)`}>
      <div aria-hidden="true" className="absolute inset-0">
        {media.variant === 'mulegraph' ? (
          <div className="absolute" style={{ inset: `${c(4)} ${c(3)} ${c(2)}` }}>
            <TransferGraph selected="ACC-1001" className="h-full w-full" />
          </div>
        ) : Preview ? (
          <Preview project={project} />
        ) : (
          <RepoPreview project={project} />
        )}
      </div>
      <span className="project-media__badge">Interface preview</span>
    </div>
  );
}
