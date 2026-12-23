import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RotateCw } from 'lucide-react';
import { profile } from '../../data/profile.js';
import useGithubActivity from '../../hooks/useGithubActivity.js';
import './GithubActivity.css';

/*
 * GitHub activity: a small paper card under the record crate with the profile numbers and the contribution
 * calendar (data: server/routes/githubActivity.js, cached there). Hover or tap a day for its count.
 */
const CELL = 11;
const STEP = 14; // cell + gap
const LEFT = 30; // weekday labels
const TOP = 18; // month labels
const TIP_HALF = 140; // half the widest tooltip ("No contributions on Wed, Dec 31, 2025")
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nf = new Intl.NumberFormat('en-US');

const utc = (iso) => new Date(`${iso}T00:00:00Z`);
const longDate = (iso) =>
  utc(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const countText = (n) => (n === 0 ? 'No contributions' : `${nf.format(n)} contribution${n === 1 ? '' : 's'}`);

/** Days → positioned cells (one column per week, Sunday on top) and month labels. */
function layout(days) {
  const first = utc(days[0].date);
  const offset = first.getUTCDay();
  const cells = days.map((d, i) => {
    const slot = i + offset;
    return { ...d, x: LEFT + Math.floor(slot / 7) * STEP, y: TOP + (slot % 7) * STEP };
  });
  const months = [];
  let last = -1;
  for (const c of cells) {
    const date = utc(c.date);
    if (date.getUTCDate() > 7 || date.getUTCDay() !== 0) continue; // the first Sunday of each month starts its label
    const col = (c.x - LEFT) / STEP;
    if (last >= 0 && col - last < 3) continue;
    months.push({ x: c.x, label: MONTHS[date.getUTCMonth()] });
    last = col;
  }
  const cols = Math.ceil((days.length + offset) / 7);
  return { cells, months, width: LEFT + cols * STEP, height: TOP + 7 * STEP };
}

function Heatmap({ days, total }) {
  const scroller = useRef(null);
  const card = useRef(null);
  const [tip, setTip] = useState(null);
  const { cells, months, width, height } = layout(days);

  // narrow screens scroll the calendar; start on the latest weeks
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [days]);

  // a tapped day stays up until a tap elsewhere or Escape
  useEffect(() => {
    if (!tip) return undefined;
    const outside = (e) => !card.current?.contains(e.target) && setTip(null);
    const esc = (e) => e.key === 'Escape' && setTip(null);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [tip]);

  const show = (e) => {
    const i = e.target.dataset?.i;
    if (i === undefined) return setTip(null);
    const r = e.target.getBoundingClientRect();
    const box = card.current.getBoundingClientRect();
    const half = Math.min(TIP_HALF, box.width / 2); // keep the tooltip inside the card at either end
    const x = Math.min(Math.max(r.left + r.width / 2 - box.left, half), box.width - half);
    return setTip({ i: Number(i), x, y: r.top - box.top });
  };
  const hide = () => setTip(null);
  const day = tip && cells[tip.i];
  const range = `${longDate(days[0].date)} to ${longDate(days[days.length - 1].date)}`;

  return (
    <div ref={card} className="gh__map" onPointerLeave={(e) => e.pointerType === 'mouse' && hide()}>
      {/* focusable so keyboard users can scroll the calendar when it is wider than the screen */}
      <div ref={scroller} className="gh__scroll" onScroll={hide} tabIndex={0} role="group" aria-label="Contribution calendar">
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${countText(total)} from ${range}.`}
          onPointerOver={show}
          onPointerDown={show}
        >
          <g aria-hidden="true" className="gh__axis">
            {months.map((m) => (
              <text key={`${m.x}`} x={m.x} y={11}>
                {m.label}
              </text>
            ))}
            {[
              [1, 'Mon'],
              [3, 'Wed'],
              [5, 'Fri'],
            ].map(([row, label]) => (
              <text key={label} x={0} y={TOP + row * STEP + 9}>
                {label}
              </text>
            ))}
          </g>
          <g aria-hidden="true">
            {cells.map((c, i) => (
              <rect key={c.date} data-i={i} x={c.x} y={c.y} width={CELL} height={CELL} rx={2} className={`gh__day gh__day--${c.level}`} />
            ))}
          </g>
        </svg>
      </div>
      {day && (
        <p className="gh__tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true">
          <b>{countText(day.count)}</b> on {longDate(day.date)}
        </p>
      )}
      <div className="gh__legend" aria-hidden="true">
        Less
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`gh__day gh__day--${l}`} />
        ))}
        More
      </div>
    </div>
  );
}

const STATS = [
  ['repos', 'Repositories'],
  ['contributions', 'Contributions · 12\u00a0mo'],
  ['stars', 'Stars'],
  ['followers', 'Followers'],
];

export default function GithubActivity() {
  const { ref, status, data, retry } = useGithubActivity();
  const url = data?.profileUrl || profile.github;

  return (
    <section ref={ref} className="gh" aria-labelledby="gh-title" aria-busy={status === 'loading' || Boolean(data?.waiting)}>
      <header className="gh__head">
        {data?.avatarUrl ? (
          <img src={data.avatarUrl} alt="" width="44" height="44" loading="lazy" className="gh__avatar" />
        ) : (
          <span className="gh__avatar gh__skel" aria-hidden="true" />
        )}
        <div className="gh__who">
          <p className="gh__eyebrow">GitHub activity</p>
          <h3 id="gh-title" className="gh__user">
            @{data?.login || url.replace(/.*github\.com\//, '')}
          </h3>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="pa__btn gh__cta">
          View GitHub profile <ArrowUpRight aria-hidden="true" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>

      {status === 'error' ? (
        <div role="alert" className="gh__error">
          <p>GitHub activity could not be loaded right now.</p>
          <button type="button" className="pa__btn" onClick={retry}>
            <RotateCw aria-hidden="true" /> Retry
          </button>
        </div>
      ) : (
        <>
          <dl className="gh__stats">
            {STATS.map(([k, label]) => (
              <div key={k} className="gh__stat">
                <dt>{label}</dt>
                <dd>{data?.[k] != null ? nf.format(data[k]) : data && !data.waiting ? '—' : <span className="gh__skel gh__skel--num" aria-hidden="true" />}</dd>
              </div>
            ))}
          </dl>
          {!data || (data.waiting && !data.days?.length) ? (
            <div className="gh__map gh__skel gh__skel--map" aria-hidden="true" />
          ) : data.days?.length ? (
            <Heatmap days={data.days} total={data.contributions ?? data.days.reduce((s, d) => s + d.count, 0)} />
          ) : (
            <p className="gh__note">Contribution graph unavailable right now.</p>
          )}
          {(status === 'loading' || data?.waiting) && <span className="sr-only">Loading GitHub activity…</span>}
        </>
      )}
    </section>
  );
}
