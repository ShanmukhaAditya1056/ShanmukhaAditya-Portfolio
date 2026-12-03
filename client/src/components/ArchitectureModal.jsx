import { useId, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Copy, GitBranch, ShieldCheck, Terminal } from 'lucide-react';
import ProjectDialog from './ProjectDialog.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs.jsx';

const TABS = [
  { id: 'flow', label: 'System Flow', icon: GitBranch },
  { id: 'decisions', label: 'Security & Engineering', icon: ShieldCheck },
  { id: 'code', label: 'Production Snippet', icon: Terminal },
];

/* ---------- Tab 1: interactive pipeline diagram ---------- */

function Connector({ index }) {
  return (
    <div aria-hidden="true" className="relative flex shrink-0 items-center justify-center self-stretch md:w-10 md:self-auto">
      {/* track: vertical on phones, horizontal from md */}
      <span className="absolute left-1/2 h-7 w-px -translate-x-1/2 bg-white/25 md:left-0 md:top-1/2 md:h-px md:w-full md:-translate-y-1/2 md:translate-x-0" />
      {/* travelling request packet */}
      <motion.span
        className="absolute left-1/2 top-[var(--p)] size-2 rounded-full bg-linen shadow-[0_0_10px_2px_rgba(242,242,242,0.55)] md:left-[var(--p)] md:top-1/2"
        initial={false}
        animate={{ '--p': ['0%', '100%'] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: index * 0.35, repeatDelay: 0.6 }}
        style={{ '--p': '0%', translateX: '-50%', translateY: '-50%' }}
      />
      <ArrowRight className="relative hidden size-3.5 text-white/60 md:block" />
    </div>
  );
}

function SystemFlow({ nodes, baseId }) {
  const [selected, setSelected] = useState(0);
  const current = nodes[selected];
  return (
    <div>
      <ol className="flex flex-col items-stretch md:flex-row md:items-center" aria-label="Request pipeline">
        {nodes.map((node, i) => {
          const active = i === selected;
          return (
            <li key={node.label} className="contents">
              {i > 0 && <Connector index={i - 1} />}
              <button
                type="button"
                onClick={() => setSelected(i)}
                onMouseEnter={() => setSelected(i)}
                onFocus={() => setSelected(i)}
                aria-pressed={active}
                aria-describedby={`${baseId}-flow-detail`}
                className={`relative flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold leading-snug transition md:block md:min-w-0 md:flex-1 md:text-center ${
                  active
                    ? 'border-linen/80 bg-linen/15 text-white shadow-[0_0_0_1px_rgba(242,242,242,0.35)]'
                    : 'border-white/20 bg-white/5 text-white/85 hover:border-white/45 hover:bg-white/10'
                }`}
              >
                <span className="mt-0.5 shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] leading-none text-white/60 md:absolute md:-top-2.5 md:left-2 md:mt-0">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>{node.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div
        id={`${baseId}-flow-detail`}
        role="status"
        aria-live="polite"
        className="mt-5 rounded-xl border border-white/15 bg-ink/25 px-4 py-3 text-[14px] leading-relaxed text-white/90"
      >
        <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-linen/90">Stage {selected + 1}</span>
        {current.detail}
      </div>
    </div>
  );
}

/* ---------- Tab 2: decisions ---------- */

function Decisions({ items }) {
  return (
    <ul className="space-y-3">
      {items.map((text, i) => (
        <li key={i} className="flex gap-3 rounded-xl border border-white/12 bg-white/5 px-4 py-3 text-[14px] leading-relaxed text-white/90">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-linen" aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Tab 3: code snippet with lightweight highlighting ---------- */

const TOKEN =
  /(\/\/.*$)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b(?:const|let|var|function|return|async|await|import|export|from|default|if|else|for|of|in|new|throw|try|catch|finally|class|extends|this|typeof|null|undefined|true|false|break|continue|while|switch|case|unknown|string)\b)/g;

function highlightLine(line, key) {
  const out = [];
  let last = 0;
  let m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line)) !== null) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const cls = m[1] ? 'italic text-ivory/70' : m[2] ? 'text-ivory' : m[3] ? 'text-ivory' : 'text-ivory';
    out.push(
      <span key={`${key}-${m.index}`} className={cls}>
        {m[0]}
      </span>
    );
    last = m.index + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

function CodeSnippet({ snippet }) {
  const [copied, setCopied] = useState(false);
  const lines = snippet.code.split('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = snippet.code;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-white/15 bg-[#000091]/90">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="flex gap-1.5">
            <i className="size-2.5 rounded-full bg-[#F2F2F2]" />
            <i className="size-2.5 rounded-full bg-[#F2F2F2]" />
            <i className="size-2.5 rounded-full bg-[#F2F2F2]" />
          </span>
          <span className="truncate font-mono text-[12px] text-white/70">{snippet.filename}</span>
          <span className="hidden rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-white/60 sm:inline">{snippet.language}</span>
        </div>
        <button
          type="button"
          onClick={copy}
          aria-live="polite"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12px] font-semibold text-white transition hover:border-linen hover:bg-white/20"
        >
          {copied ? <Check className="size-3.5 text-ivory" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy Code'}
        </button>
      </div>
      <pre className="overflow-x-auto px-1 py-3 font-mono text-[12.5px] leading-[1.6] text-ivory" tabIndex={0}>
        <code>
          {lines.map((line, i) => (
            <span key={i} className="flex">
              <span aria-hidden="true" className="w-9 shrink-0 select-none pr-3 text-right text-white/30">
                {i + 1}
              </span>
              <span className="whitespace-pre">{highlightLine(line, i)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/* ---------- Tabs (shadcn/ui) — shared by the dialog and the case study pages ---------- */

export function ArchitectureTabs({ data, className = '' }) {
  const baseId = useId();
  return (
    <Tabs defaultValue="flow" className={className}>
      <TabsList aria-label="Architecture views" className="mb-5">
        {TABS.map(({ id, label, icon: Icon }) => (
          <TabsTrigger key={id} value={id}>
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="flow">
        <SystemFlow nodes={data.nodes} baseId={baseId} />
      </TabsContent>
      <TabsContent value="decisions">
        <Decisions items={data.decisions} />
      </TabsContent>
      <TabsContent value="code">
        <CodeSnippet snippet={data.snippet} />
      </TabsContent>
    </Tabs>
  );
}

/* ---------- Dialog ---------- */

/** "View Architecture" dialog on the shared shadcn/ui Dialog shell. */
export default function ArchitectureModal({ open, onClose, project, data }) {
  return (
    <ProjectDialog
      open={Boolean(open && data)}
      onClose={onClose}
      eyebrow="Architecture"
      title={project.title}
      description={data?.tagline}
      closeLabel="Close architecture dialog"
    >
      {data && <ArchitectureTabs data={data} />}
    </ProjectDialog>
  );
}
