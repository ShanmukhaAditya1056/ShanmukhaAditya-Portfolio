import { useId } from 'react';
import { ACCOUNTS, RISK, TRANSFERS, byId, inr } from './transferData.js';

const R = 22;

/** Edge path from node edge to node edge (straight, or a quadratic curve through `curve`). */
function edgePath(t) {
  const a = byId[t.from];
  const b = byId[t.to];
  if (t.curve) {
    const c = t.curve;
    const sa = Math.hypot(c.x - a.x, c.y - a.y);
    const sb = Math.hypot(c.x - b.x, c.y - b.y);
    const ax = a.x + ((c.x - a.x) / sa) * R;
    const ay = a.y + ((c.y - a.y) / sa) * R;
    const bx = b.x + ((c.x - b.x) / sb) * (R + 4);
    const by = b.y + ((c.y - b.y) / sb) * (R + 4);
    return { d: `M${ax},${ay} Q${c.x},${c.y} ${bx},${by}`, mx: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, my: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y };
  }
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  return {
    d: `M${a.x + ux * R},${a.y + uy * R} L${b.x - ux * (R + 4)},${b.y - uy * (R + 4)}`,
    mx: (a.x + b.x) / 2,
    my: (a.y + b.y) / 2,
  };
}

/**
 * Directed transfer graph (SVG). `selected` highlights that account's outgoing transfers (gold, flowing)
 * and incoming ones (soft). Clicking a node calls `onSelect`; keyboard users use the account list instead,
 * so the graph itself is presentational.
 */
export default function TransferGraph({ selected, onSelect, showAmounts = true, className = '' }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 660 400" className={className} aria-hidden="true">
      <defs>
        {['gold', 'soft', 'dim'].map((k) => (
          <marker key={k} id={`${uid}-arrow-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={k === 'gold' ? 'rgb(var(--rgb-red))' : k === 'soft' ? 'rgb(var(--rgb-ink)/0.55)' : 'rgb(var(--rgb-ink)/0.2)'} />
          </marker>
        ))}
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0%" stopColor="rgb(var(--rgb-red))" stopOpacity="0.45" />
          <stop offset="100%" stopColor="rgb(var(--rgb-red))" stopOpacity="0" />
        </radialGradient>
      </defs>

      {TRANSFERS.map((t) => {
        const { d } = edgePath(t);
        const out = t.from === selected;
        const inc = t.to === selected;
        const kind = out ? 'gold' : inc ? 'soft' : 'dim';
        return (
          <path
            key={`${t.from}-${t.to}`}
            d={d}
            fill="none"
            stroke={out ? 'rgb(var(--rgb-red))' : inc ? 'rgb(var(--rgb-ink)/0.55)' : 'rgb(var(--rgb-ink)/0.2)'}
            strokeWidth={out ? 2.5 : 1.5}
            markerEnd={`url(#${uid}-arrow-${kind})`}
            className={out ? 'tx-flow' : undefined}
            style={{ transition: 'stroke 0.3s, stroke-width 0.3s' }}
          />
        );
      })}

      {ACCOUNTS.map((a) => {
        const active = a.id === selected;
        const risk = RISK[a.risk];
        return (
          <g
            key={a.id}
            transform={`translate(${a.x} ${a.y})`}
            onClick={onSelect ? () => onSelect(a.id) : undefined}
            style={{ cursor: onSelect ? 'pointer' : undefined }}
          >
            {active && <circle r={R * 2.2} fill={`url(#${uid}-glow)`} />}
            <circle r={R} fill="rgb(var(--rgb-cream))" stroke={risk.color} strokeWidth={active ? 3 : 1.6} />
            <text textAnchor="middle" dy="4" fill="rgb(var(--rgb-ink))" fontSize="11" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontWeight="600">
              {a.id.slice(4)}
            </text>
            <text textAnchor="middle" y={R + 15} fill="rgb(var(--rgb-ink)/0.65)" fontSize="10.5" fontFamily="Montserrat, sans-serif">
              {a.role}
            </text>
          </g>
        );
      })}

      {showAmounts &&
        TRANSFERS.filter((t) => t.from === selected).map((t) => {
          const { mx, my } = edgePath(t);
          const label = inr(t.amount);
          const w = label.length * 6.6 + 12;
          return (
            <g key={`amt-${t.to}`} transform={`translate(${mx} ${my})`}>
              <rect x={-w / 2} y={-10} width={w} height={20} rx={10} fill="rgb(var(--rgb-cream))" stroke="rgb(var(--rgb-ink))" strokeWidth="1" />
              <text textAnchor="middle" dy="4" fill="rgb(var(--rgb-ink))" fontSize="11" fontFamily="'JetBrains Mono', ui-monospace, monospace">
                {label}
              </text>
            </g>
          );
        })}
    </svg>
  );
}
