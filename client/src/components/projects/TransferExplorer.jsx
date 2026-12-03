import { lazy, Suspense, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Fingerprint, ShieldCheck } from 'lucide-react';
import ProjectDialog from '../ProjectDialog.jsx';
import TransferGraph from './TransferGraph.jsx';

// PixiJS renderer in its own chunk; the SVG graph shows while it loads (and if WebGL is missing).
const TransferCanvas = lazy(() => import('./TransferCanvas.jsx'));
import { ACCOUNTS, RISK, TRANSFERS, byId, inr } from './transferData.js';

function SampleBadge({ children = 'Synthetic sample data' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2F2F2]/40 bg-[#F2F2F2]/10 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#F2F2F2]">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#F2F2F2]" />
      {children}
    </span>
  );
}

/** Keyboard-accessible account picker (radio group with arrow-key roving focus). */
function AccountList({ selected, onSelect }) {
  const refs = useRef([]);
  const onKey = (e, i) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    let next = null;
    if (dir) next = (i + dir + ACCOUNTS.length) % ACCOUNTS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ACCOUNTS.length - 1;
    if (next === null) return;
    e.preventDefault();
    onSelect(ACCOUNTS[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label="Accounts" className="flex flex-wrap gap-1.5 md:flex-col md:flex-nowrap">
      {ACCOUNTS.map((a, i) => {
        const active = a.id === selected;
        return (
          <button
            key={a.id}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onSelect(a.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition md:w-full ${
              active ? 'border-[#F2F2F2]/80 bg-[#F2F2F2]/12' : 'border-white/12 bg-white/[0.04] hover:border-white/35'
            }`}
          >
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: RISK[a.risk].color }} />
            <span className="min-w-0">
              <span className="block font-mono text-[12px] font-semibold leading-tight text-white">{a.id}</span>
              <span className="hidden text-[11px] leading-tight text-white/75 md:block">{a.role}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Details({ account, onSelect }) {
  const out = TRANSFERS.filter((t) => t.from === account.id);
  const inc = TRANSFERS.filter((t) => t.to === account.id);
  const risk = RISK[account.risk];
  return (
    <div role="region" aria-live="polite" aria-label={`Details for ${account.id}`} className="flex flex-col gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-mono text-[15px] font-bold text-white">{account.id}</h3>
          <span className="rounded-full border px-2 py-0.5 text-[11px] font-semibold" style={{ color: risk.color, borderColor: `${risk.color}80` }}>
            {risk.label}
          </span>
        </div>
        <p className="mt-0.5 text-[13px] text-white/70">{account.role}</p>
        <p className="mt-1 flex items-center gap-1.5 font-mono text-[11.5px] text-ivory/75">
          <Fingerprint className="size-3.5" aria-hidden="true" /> Device {account.device}
        </p>
      </div>

      <div>
        <h4 className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-ivory/75">Outgoing transfers ({out.length})</h4>
        {out.length ? (
          <ul className="mt-1.5 flex flex-col gap-1">
            {out.map((t) => (
              <li key={t.to}>
                <button
                  type="button"
                  onClick={() => onSelect(t.to)}
                  className="group flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-left transition hover:border-[#F2F2F2]/60"
                  aria-label={`${t.to} ${inr(t.amount)} ${t.time}: transfer to ${t.to}. Select it`}
                >
                  <span className="flex items-center gap-1.5 font-mono text-[12px] text-white">
                    <ArrowRight className="size-3.5 text-[#F2F2F2]" aria-hidden="true" />
                    {t.to}
                  </span>{' '}
                  <span className="font-mono text-[12px] text-[#F2F2F2]">{inr(t.amount)}</span>{' '}
                  <span className="font-mono text-[11px] text-white/75">{t.time}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-[13px] text-white/75">No outgoing transfers in this sample.</p>
        )}
        <p className="mt-2 text-[12px] text-ivory/75">
          Incoming: {inc.length} transfer{inc.length === 1 ? '' : 's'}
          {inc.length ? `, ${inr(inc.reduce((s, t) => s + t.amount, 0))} total` : ''}
        </p>
      </div>

      {account.alert ? (
        <div className="rounded-xl border border-[#F2F2F2]/35 bg-[#F2F2F2]/[0.08] px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#F2F2F2]">
            <AlertTriangle className="size-3.5" aria-hidden="true" /> Illustrative alert
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-white/85">{account.alert}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#F2F2F2]">
            <ShieldCheck className="size-3.5" aria-hidden="true" /> No alert
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-white/80">Ordinary purchase-and-refund activity in this sample.</p>
        </div>
      )}
    </div>
  );
}

/** The explorer itself (used in the dialog and inline on the case study page). */
export function TransferExplorerPanel() {
  const [selected, setSelected] = useState('ACC-1001');
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SampleBadge />
        <span className="text-[12px] text-ivory/75">All accounts, amounts and alerts are invented to illustrate the patterns MuleGraph detects.</span>
      </div>
      <div className="grid gap-4 md:grid-cols-[170px_minmax(0,1fr)_270px]">
        <div className="order-2 md:order-1">
          <AccountList selected={selected} onSelect={setSelected} />
        </div>
        <div className="order-1 overflow-hidden rounded-xl border border-white/12 bg-[#000091]/70 md:order-2">
          <Suspense fallback={<TransferGraph selected={selected} onSelect={setSelected} className="h-auto w-full" />}>
            <TransferCanvas selected={selected} onSelect={setSelected} />
          </Suspense>
        </div>
        <div className="order-3">
          <Details account={byId[selected]} onSelect={setSelected} />
        </div>
      </div>
    </div>
  );
}

/** MuleGraph AI "Transfer Explorer" dialog. PixiJS loads only when it opens. */
export default function TransferExplorer({ open, onClose, project }) {
  return (
    <ProjectDialog
      open={open}
      onClose={onClose}
      size="xl"
      eyebrow="Interactive preview"
      title={`${project.title} · Transfer Explorer`}
      description="Select an account to follow its money. Outgoing transfers light up in white; alerts explain the pattern."
      closeLabel="Close Transfer Explorer"
    >
      <TransferExplorerPanel />
    </ProjectDialog>
  );
}
