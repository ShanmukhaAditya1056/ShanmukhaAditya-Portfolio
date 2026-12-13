import { createRef, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ClipboardList, ExternalLink, FlaskConical, Play, Rocket, Target } from 'lucide-react';
import ProjectDialog from '../ProjectDialog.jsx';
import AnimatedBeam from '../aceternity/AnimatedBeam.jsx';

/** Sample records (invented) showing one requirement traced through to release. */
export const STAGES = [
  {
    kind: 'Requirement',
    icon: Target,
    id: 'REQ-014',
    title: 'Password reset via email link',
    status: 'Approved',
    meta: 'MoSCoW: Must have',
    detail: 'Users who forget their password can request a single-use reset link sent to their verified email address.',
  },
  {
    kind: 'Sprint Task',
    icon: ClipboardList,
    id: 'TASK-231',
    title: 'Build token-based reset endpoint',
    status: 'Done',
    meta: 'Sprint 6 · Kanban: Done',
    detail: 'Generates a hashed, single-use token with a 30-minute expiry and emails the reset link. Linked to REQ-014.',
  },
  {
    kind: 'QA Test',
    icon: FlaskConical,
    id: 'TC-087',
    title: 'Reset link expires after 30 minutes',
    status: 'Passed',
    meta: 'Run #412 · 3 assertions',
    detail: 'Expired token rejected, already-used token rejected, valid token resets the password. Verifies TASK-231.',
  },
  {
    kind: 'Release',
    icon: Rocket,
    id: 'v1.4.0',
    title: 'Account recovery release',
    status: 'Released',
    meta: 'Deployed to production',
    detail: 'Ships with REQ-014 covered: one completed task and one passing test, traceable in both directions.',
  },
];
const STATUS_COLOR = { Approved: 'rgb(var(--rgb-ink))', Done: 'rgb(var(--rgb-ink))', Passed: 'rgb(var(--rgb-ink))', Released: 'rgb(var(--rgb-ink))' };

/**
 * Stage cards with Animated Beams between them. The beam into the selected stage is the "active
 * connection" (animated); earlier links on the path stay highlighted. Arrow keys move between stages.
 */
function StageTrack({ current, onSelect, baseId }) {
  const container = useRef(null);
  const nodeRefs = useMemo(() => STAGES.map(() => createRef()), []);
  const onKey = (e, i) => {
    const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: STAGES.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const n = (next + STAGES.length) % STAGES.length;
    onSelect(n);
    nodeRefs[n].current?.focus();
  };
  return (
    <div ref={container} className="relative">
      {STAGES.slice(1).map((_, k) => (
        <AnimatedBeam key={k} containerRef={container} fromRef={nodeRefs[k]} toRef={nodeRefs[k + 1]} active={k + 1 <= current} />
      ))}
      <div role="tablist" aria-label="Traceability stages" className="relative grid grid-cols-1 gap-7 sm:grid-cols-4 sm:gap-8">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          const reached = i <= current;
          const active = i === current;
          return (
            <button
              key={s.id}
              ref={nodeRefs[i]}
              type="button"
              role="tab"
              id={`${baseId}-tab-${i}`}
              aria-selected={active}
              aria-controls={`${baseId}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => onSelect(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative z-[1] flex items-center gap-2.5 rounded-xl border bg-av-cream px-3 py-2.5 text-left transition sm:flex-col sm:items-start ${
                active
                  ? 'border-gold shadow-[0_0_24px_-6px_rgb(var(--rgb-ink)/0.6)]'
                  : reached
                    ? 'border-gold/45'
                    : 'border-white/12 hover:border-white/35'
              }`}
            >
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${reached ? 'bg-gold/20 text-gold-soft' : 'bg-white/8 text-ivory/75'}`}>
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[10.5px] uppercase tracking-[0.12em] text-ivory/75">{s.kind}</span>
                <span className="block font-mono text-[13px] font-semibold text-ivory">{s.id}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The walkthrough itself (used in the dialog and inline on the case study page). */
export function TraceabilityPanel({ demoUrl }) {
  const baseId = useId();
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = STAGES[current];

  // "Trace it": walk the path one stage at a time.
  useEffect(() => {
    if (!playing) return undefined;
    if (current >= STAGES.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setCurrent((c) => c + 1), 900);
    return () => clearTimeout(t);
  }, [playing, current]);

  const select = (i) => {
    setPlaying(false);
    setCurrent(i);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-gold-soft">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
          Sample records
        </span>
        <button
          type="button"
          onClick={() => {
            setCurrent(0);
            setPlaying(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[12.5px] font-semibold text-ivory transition hover:border-gold hover:bg-white/15"
        >
          <Play className="size-3.5" aria-hidden="true" /> Trace it
        </button>
      </div>

      <StageTrack current={current} onSelect={select} baseId={baseId} />

      <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${current}`} aria-live="polite" className="mt-6 rounded-xl border border-white/15 bg-av-cream/70 px-4 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ivory/75">{stage.kind}</span>
          <span className="font-mono text-[13px] font-bold text-ivory">{stage.id}</span>
          <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold" style={{ color: STATUS_COLOR[stage.status], borderColor: `${STATUS_COLOR[stage.status]}80` }}>
            <CheckCircle2 className="size-3" aria-hidden="true" /> {stage.status}
          </span>
        </div>
        <h3 className="mt-1.5 text-[17px] font-bold leading-snug text-ivory">{stage.title}</h3>
        <p className="mt-0.5 text-[12.5px] text-ivory/75">{stage.meta}</p>
        <p className="mt-2 text-[14px] leading-relaxed text-ivory/85">{stage.detail}</p>
        <p className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11.5px] text-ivory/75">
          Trace:
          {STAGES.slice(0, current + 1).map((s, i) => (
            <span key={s.id} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">→</span>}
              <span className={i === current ? 'text-gold-soft' : 'text-ivory/75'}>{s.id}</span>
            </span>
          ))}
        </p>
      </div>

      {demoUrl && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a href={demoUrl} target="_blank" rel="noopener noreferrer" className="btn-cyan rounded-full px-4 py-2 text-[14px]">
            <ExternalLink className="size-4" aria-hidden="true" />
            Open DevTrack Live Demo
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <span className="text-[12px] text-ivory/75">The live demo needs a sign-in; these records are samples.</span>
        </div>
      )}
    </div>
  );
}

/** DevTrack "Requirement Traceability" walkthrough dialog. */
export default function Traceability({ open, onClose, project }) {
  return (
    <ProjectDialog
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow="Interactive preview"
      title={`${project.title.split(' — ')[0]} · Requirement Traceability`}
      description="Follow one requirement from the backlog to production. Select a stage to see its linked record."
      closeLabel="Close traceability walkthrough"
    >
      <TraceabilityPanel demoUrl={project.demoUrl} />
    </ProjectDialog>
  );
}
