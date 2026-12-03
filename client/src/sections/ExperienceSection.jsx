import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createTimeline, stagger as aStagger } from "animejs";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  Award,
  ChevronDown,
  Download,
  Eye,
  GraduationCap,
  MapPin,
} from "lucide-react";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../components/ui/toggle-group.jsx";
import {
  certifications,
  education,
  experienceFilters,
  workExperience,
} from "../data/experienceData.js";
import "./About.css"; // shared blueprint sheet styles (panels, heading, grid)
import "./Experience.css";
import HalftoneFigure from "../components/HalftoneFigure.jsx";

gsap.registerPlugin(ScrollTrigger);

/* ---------- certificate files: only link what actually exists ---------- */
const fileChecks = new Map();
/** True once the PDF is confirmed to exist (SPA fallbacks answer missing files with index.html). */
function useFileAvailable(url) {
  const [ok, setOk] = useState(() => fileChecks.get(url) === true);
  useEffect(() => {
    if (!url) return undefined;
    let alive = true;
    if (!fileChecks.has(url)) {
      fileChecks.set(
        url,
        fetch(url, { method: "HEAD" })
          .then(
            (r) =>
              r.ok &&
              !(r.headers.get("content-type") || "").includes("text/html"),
          )
          .catch(() => false),
      );
    }
    Promise.resolve(fileChecks.get(url)).then((v) => {
      fileChecks.set(url, v);
      if (alive) setOk(v);
    });
    return () => {
      alive = false;
    };
  }, [url]);
  return ok;
}

function CertificateActions({ cert }) {
  const available = useFileAvailable(cert.file);
  if (!cert.file || !available)
    return <span className="ex__pending">Certificate file pending</span>;
  return (
    <span className="ex__actions">
      <a
        href={cert.file}
        target="_blank"
        rel="noopener noreferrer"
        className="ex__act"
        aria-label={`View ${cert.title} certificate (opens in a new tab)`}
      >
        <Eye aria-hidden="true" /> View
      </a>
      <a
        href={cert.file}
        download={cert.downloadName}
        className="ex__act"
        aria-label={`Download ${cert.title} certificate`}
      >
        <Download aria-hidden="true" /> Download
      </a>
    </span>
  );
}

/* ---------- shared bits ---------- */
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const toIndex = (s) => {
  const [m, y] = s.split(" ");
  return Number(y) * 12 + MONTHS.indexOf(m);
};

function Panel({ code, title, meta, className = "", children }) {
  return (
    <SpotlightCard
      as="section"
      className={`ab__panel ex__panel ${className}`}
      aria-label={title}
    >
      <i className="ab__corner ab__corner--tl" aria-hidden="true" />
      <i className="ab__corner ab__corner--tr" aria-hidden="true" />
      <i className="ab__corner ab__corner--bl" aria-hidden="true" />
      <i className="ab__corner ab__corner--br" aria-hidden="true" />
      <header className="ab__bar">
        <span>
          {code} — {title}
        </span>
        {meta && <span className="ab__bar-meta">{meta}</span>}
      </header>
      <div className="ab__panel-body">{children}</div>
    </SpotlightCard>
  );
}

/* ---------- Mission dial: a month ring you spin (drag with inertia, keys, wheel when focused) ---------- */
const GRAD_YEAR =
  Number((education[0]?.timeline.match(/\d{4}/) || [])[0]) || null;
const R = 200; // tick ring radius (SVG units)
const polar = (deg, r) => [
  Math.sin((deg * Math.PI) / 180) * r,
  -Math.cos((deg * Math.PI) / 180) * r,
];
const arcPath = (a0, a1, r) => {
  const [x0, y0] = polar(a0, r);
  const [x1, y1] = polar(a1, r);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

function useDialModel() {
  return useMemo(() => {
    const jobs = workExperience.map((j, k) => ({
      ...j,
      n: k + 1,
      short: j.company.split(" ")[0],
      kind: /cyber|security/i.test(j.role) ? "SECURITY" : "FULL-STACK",
      a: toIndex(j.start),
      b: toIndex(j.end),
    }));
    const d = new Date();
    const nowRaw = d.getFullYear() * 12 + d.getMonth();
    const start = Math.min(...jobs.map((j) => j.a)) - 1;
    const end = Math.max(
      GRAD_YEAR ? GRAD_YEAR * 12 + 11 : 0,
      nowRaw + 1,
      ...jobs.map((j) => j.b + 1),
    );
    const N = end - start + 1;
    const step = 360 / N;
    // arcs sit on their own tracks, oldest mission outermost
    [...jobs].sort((x, y) => x.a - y.a).forEach((j, k) => (j.r = 170 - k * 24));
    return {
      jobs,
      start,
      end,
      N,
      step,
      now: Math.min(end, Math.max(start, nowRaw)),
      ang: (i) => (i - start) * step,
    };
  }, []);
}

function MissionDial({ active, onSelect, showWork, reduced }) {
  const m = useDialModel();
  const { jobs, start, end, N, step, now, ang } = m;
  const stage = useRef(null);
  const svg = useRef(null);
  const ring = useRef(null);
  const pointer = useRef(null);
  const ticks = useRef([]);
  const latest = jobs.reduce((x, y) => (y.a > x.a ? y : x));
  const [sel, setSel] = useState(latest.a);
  const [hover, setHover] = useState(null);
  const s = useRef({
    rot: 0,
    vel: 0,
    target: 0,
    k: 140,
    mode: "snap",
    drag: null,
    user: false,
    sel: latest.a,
    wake: null,
  });

  const wrap = (i) => start + ((((i - start) % N) + N) % N);
  const rotFor = (i, near) => {
    const t = -(ang(wrap(i)) + step / 2);
    return t + Math.round((near - t) / 360) * 360;
  };
  const monthAt = (rot) =>
    start + Math.min(N - 1, Math.floor((((-rot % 360) + 360) % 360) / step));
  const jobAt = (i) =>
    jobs.filter((j) => i >= j.a && i <= j.b).sort((x, y) => y.a - x.a)[0] ||
    null;

  const cur = () =>
    s.current.mode === "snap" ? monthAt(s.current.target) : s.current.sel;
  const go = (i, user = true, k = 140) => {
    const st = s.current;
    st.user = user;
    st.k = k;
    st.target = rotFor(i, st.mode === "snap" ? st.target : st.rot);
    st.mode = "snap";
    if (reduced) st.rot = st.target;
    st.wake?.();
  };

  // physics + render loop (imperative; React only re-renders when the selected month changes)
  useEffect(() => {
    const st = s.current;
    st.rot = st.target = rotFor(latest.a, 0);
    let raf = 0;
    let last = 0;
    let visible = false;
    let introduced = reduced;
    const frame = (t) => {
      const dt = Math.min(0.04, (t - (last || t)) / 1000) || 0.016;
      last = t;
      if (st.mode === "free") {
        st.rot += st.vel * dt;
        st.vel *= Math.pow(0.05, dt);
        if (Math.abs(st.vel) < 40) {
          st.target = rotFor(monthAt(st.rot), st.rot);
          st.mode = "snap";
          st.k = 140;
        }
      } else if (st.mode === "snap") {
        const c = 2 * Math.sqrt(st.k) * 0.72; // slightly under-damped: a soft detent overshoot
        st.vel += ((st.target - st.rot) * st.k - st.vel * c) * dt;
        st.rot += st.vel * dt;
      }
      ring.current.setAttribute("transform", `rotate(${st.rot.toFixed(3)})`);
      svg.current.style.setProperty("--rot", st.rot.toFixed(3));
      // fisheye: ticks swell as they pass under the pointer
      ticks.current.forEach((el, k) => {
        if (!el) return;
        let a = ((((k * step + st.rot) % 360) + 540) % 360) - 180;
        const prox = Math.max(0, 1 - Math.abs(a) / (step * 2.6));
        const i = start + k;
        const len = (i % 12 === 0 ? 14 : i % 3 === 0 ? 10 : 6) + prox * 16;
        const [x2, y2] = polar(k * step, R - len);
        el.setAttribute("x2", x2.toFixed(2));
        el.setAttribute("y2", y2.toFixed(2));
        el.style.strokeOpacity = 0.45 + prox * 0.55;
      });
      const i = monthAt(st.rot);
      if (i !== st.sel) {
        st.sel = i;
        setSel(i);
        if (st.user) onSelect(jobAt(i)?.id ?? null);
        if (!reduced)
          pointer.current?.animate(
            [
              { transform: "translate(-50%, 0)" },
              { transform: "translate(-50%, 5px)" },
              { transform: "translate(-50%, 0)" },
            ],
            { duration: 160, easing: "ease-out" },
          );
      }
      const settled =
        st.mode === "snap" &&
        Math.abs(st.target - st.rot) < 0.01 &&
        Math.abs(st.vel) < 0.05;
      raf = visible && !settled ? requestAnimationFrame(frame) : 0;
    };
    st.wake = () => {
      if (!raf && visible) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !introduced && e.intersectionRatio >= 0.35) {
          introduced = true; // spin in from a quarter-turn away
          st.rot = st.target + 300;
          st.vel = 0;
          st.k = 60;
          st.mode = "snap";
        }
        if (visible) st.wake();
      },
      { threshold: [0, 0.35] },
    );
    io.observe(stage.current);
    frame(performance.now());
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      st.wake = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a mission hovered in LOG B spins the dial to it (without echoing selections back)
  useEffect(() => {
    if (!active || jobAt(s.current.sel)?.id === active) return;
    const j = jobs.find((x) => x.id === active);
    if (j) go(j.a, false, 90);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // wheel spins only while the dial has focus, so page scrolling is never hijacked
  useEffect(() => {
    const el = stage.current;
    const onWheel = (e) => {
      if (document.activeElement !== el) return;
      e.preventDefault();
      go(cur() + Math.sign(e.deltaY || e.deltaX));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const angleOf = (e) => {
    const r = stage.current.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientX - r.left - r.width / 2,
        -(e.clientY - r.top - r.height / 2),
      ) *
        180) /
      Math.PI
    );
  };
  const onDown = (e) => {
    if (e.button !== 0) return;
    const st = s.current;
    st.drag = { a: angleOf(e), t: performance.now(), moved: 0 };
    st.mode = "drag";
    st.user = true;
    st.vel = 0;
    stage.current.setPointerCapture(e.pointerId);
    st.wake?.();
  };
  const onMove = (e) => {
    const st = s.current;
    if (!st.drag) return;
    const a = angleOf(e);
    const delta = ((a - st.drag.a + 540) % 360) - 180;
    const t = performance.now();
    const dt = Math.max(1, t - st.drag.t) / 1000;
    st.rot += delta;
    st.vel = st.vel * 0.6 + (delta / dt) * 0.4;
    st.drag = { a, t, moved: st.drag.moved + Math.abs(delta) };
    st.wake?.();
  };
  const onUp = () => {
    const st = s.current;
    if (!st.drag) return;
    st.lastMoved = st.drag.moved;
    st.drag = null;
    if (reduced) {
      st.mode = "snap";
      st.target = st.rot = rotFor(monthAt(st.rot), st.rot);
    } else st.mode = "free"; // coast with the flick's velocity, then snap to a month
    st.wake?.();
  };
  const onKey = (e) => {
    const i = cur();
    const map = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: start,
      End: end,
      n: now,
      N: now,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    go(map[e.key]);
  };
  const clickArc = (j) => {
    if ((s.current.lastMoved || 0) > 4) return; // that was a drag, not a click
    go(j.a + Math.floor((j.b - j.a) / 2));
  };

  /* ----- what the pointer is on ----- */
  const job = jobAt(sel);
  const edu = education[0];
  const status = job
    ? "● ON MISSION"
    : sel > now
      ? "◌ PROJECTED"
      : "○ BETWEEN MISSIONS";
  const rel =
    sel === now
      ? "NOW"
      : sel < now
        ? `${now - sel} MO AGO`
        : `IN ${sel - now} MO`;
  const label = `${MONTHS[sel % 12]} ${Math.floor(sel / 12)}`;
  const itemKey = job ? job.id : sel > now ? "deg-next" : "deg-past";
  const ticksArr = Array.from({ length: N }, (_, k) => start + k);

  return (
    <div className="ex__dial">
      <div className="ex__dial-wrap">
        <div
          ref={stage}
          className={`ex__dial-stage ${hover ? "has-hover" : ""}`}
          role="slider"
          tabIndex={0}
          aria-label="Career dial: spin to choose a month"
          aria-valuemin={0}
          aria-valuemax={N - 1}
          aria-valuenow={sel - start}
          aria-valuetext={`${label}: ${job ? `${job.role} at ${job.company}` : status.slice(2).toLowerCase()}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onKey}
        >
          <span ref={pointer} className="ex__dial-pointer" aria-hidden="true">
            SELECTED
          </span>
          <svg
            ref={svg}
            className="ex__dial-svg"
            viewBox="-250 -250 500 500"
            aria-hidden="true"
          >
            {/* fixed selection window under the pointer */}
            <path
              className="ex__dial-window"
              d={`${arcPath(-step / 2, step / 2, 214)} L${polar(step / 2, 108).join(" ")} A108 108 0 0 0 ${polar(-step / 2, 108).join(" ")} Z`}
            />
            <circle className="ex__dial-orbit" r="236" />
            <g ref={ring}>
              <circle className="ex__dial-rim" r={R} />
              <circle className="ex__dial-inner" r="110" />
              {ticksArr.map((i, k) => {
                const [x1, y1] = polar(k * step, R);
                const [x2, y2] = polar(k * step, R - 6);
                return (
                  <line
                    key={i}
                    ref={(el) => (ticks.current[k] = el)}
                    className={`ex__dial-tick ${i % 12 === 0 ? "is-year" : ""}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                  />
                );
              })}
              {ticksArr
                .filter((i) => i % 3 === 0)
                .map((i) => {
                  const [x, y] = polar(ang(i) + step / 2, 224);
                  return (
                    <text
                      key={i}
                      className={`ex__dial-label ${i % 12 === 0 ? "is-year" : ""} ${i === sel ? "is-on" : ""}`}
                      x={x}
                      y={y}
                    >
                      {MONTHS[i % 12].toUpperCase()}
                      {i % 12 === 0 ? ` ${Math.floor(i / 12)}` : ""}
                    </text>
                  );
                })}
              {/* degree track: the whole ring is study time, ending at graduation */}
              <path className="ex__dial-degree" d={arcPath(1, 359, 124)} />
              {GRAD_YEAR && (
                <path
                  className="ex__dial-grad"
                  transform={`rotate(${ang(end) + step / 2})`}
                  d="M0 -136 L8 -124 L0 -112 L-8 -124 Z"
                />
              )}
              {jobs.map((j) => {
                const d = arcPath(ang(j.a) + 0.6, ang(j.b + 1) - 0.6, j.r);
                const on = job?.id === j.id;
                return (
                  <g
                    key={j.id}
                    className={`ex__dial-arc ${on ? "is-on" : ""} ${hover === j.id ? "is-hover" : ""}`}
                    onPointerEnter={() => setHover(j.id)}
                    onPointerLeave={() => setHover(null)}
                    onClick={() => clickArc(j)}
                  >
                    <path className="ex__dial-arc-hit" d={d} />
                    <path className="ex__dial-arc-fill" d={d} />
                    <path
                      className="ex__dial-arc-glow"
                      d={d}
                      pathLength="100"
                    />
                  </g>
                );
              })}
              {/* NOW */}
              <g
                className="ex__dial-now"
                transform={`rotate(${ang(now) + step / 2})`}
              >
                <path d={`M0 -${R} V-96`} />
                <circle className="ex__dial-now-ring" cy={-R} r="6" />
                <circle cy={-R} r="4.5" />
              </g>
            </g>
          </svg>
        </div>
        <button
          type="button"
          className="ex__dial-hub"
          onClick={() => go(now)}
          aria-label={`${Math.floor(sel / 12)} ${MONTHS[sel % 12]} ${rel}, selected. Jump to now`}
        >
          <b>{Math.floor(sel / 12)}</b> <span>{MONTHS[sel % 12].toUpperCase()}</span> <em>{rel}</em>
        </button>
      </div>

      <div className="ex__dial-detail">
        <div className="ex__dial-jumps" role="group" aria-label="Jump to">
          <button
            type="button"
            className="ex__dial-jump"
            onClick={() => go(cur() - 1)}
            aria-label="Previous month"
          >
            ‹
          </button>
          {jobs
            .slice()
            .sort((x, y) => x.a - y.a)
            .map((j) => (
              <button
                key={j.id}
                type="button"
                className={`ex__dial-jump ${job?.id === j.id ? "is-on" : ""}`}
                aria-pressed={job?.id === j.id}
                onClick={() => go(j.a)}
              >
                {j.short}
              </button>
            ))}
          {GRAD_YEAR && (
            <button
              type="button"
              className={`ex__dial-jump ${sel === end ? "is-on" : ""}`}
              aria-pressed={sel === end}
              onClick={() => go(end)}
            >
              ◆ GRAD {GRAD_YEAR}
            </button>
          )}
          <button
            type="button"
            className={`ex__dial-jump ${sel === now ? "is-on" : ""}`}
            aria-pressed={sel === now}
            onClick={() => go(now)}
          >
            ⌖ NOW
          </button>
          <button
            type="button"
            className="ex__dial-jump"
            onClick={() => go(cur() + 1)}
            aria-label="Next month"
          >
            ›
          </button>
        </div>

        <div className="ex__dial-readout" aria-live="polite">
          <span className="ex__dial-month">{label.toUpperCase()}</span>
          <span className={`ex__dial-status ${job ? "is-live" : ""}`}>
            {status}
          </span>
        </div>

        <motion.div
          key={itemKey}
          className="ex__dial-card"
          initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {job ? (
            <>
              <span className="ab__k">
                MISSION {String(job.n).padStart(2, "0")} // {job.kind} ·{" "}
                {job.start.toUpperCase()} — {job.end.toUpperCase()}
              </span>
              <h3>{job.role}</h3>
              <p className="ex__dial-org">
                <b>{job.company}</b> · {job.location}
              </p>
              <p className="ex__dial-text">{job.highlights[0]}</p>
              <ul className="ab__tags" aria-label="Tools">
                {job.stack.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <span className="ab__k">
                DEGREE // {edu.timeline.toUpperCase()}
              </span>
              <h3>
                {sel > now
                  ? "Final stretch · graduation ahead"
                  : "Studying & building"}
              </h3>
              <p className="ex__dial-org">
                <b>{edu.degree}</b> · {edu.specialization}
              </p>
              <p className="ex__dial-text">
                {sel > now
                  ? `Projected: final-year coursework and capstone work, graduating ${GRAD_YEAR ?? "soon"}.`
                  : "Between missions: coursework, side projects and the case studies on this site."}
              </p>
              <ul className="ab__tags" aria-label="Focus areas">
                {edu.focusAreas.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </motion.div>

        {job && (
          <div className="ex__dial-progress">
            <span className="ab__k">
              MONTH {sel - job.a + 1} / {job.b - job.a + 1}
            </span>
            <span className="ex__dial-meter">
              <i
                style={{
                  width: `${((sel - job.a + 1) / (job.b - job.a + 1)) * 100}%`,
                }}
              />
            </span>
            {showWork && (
              <button
                type="button"
                className="ex__more"
                onClick={() => {
                  onSelect(job.id);
                  document
                    .getElementById(`job-${job.id}`)
                    ?.closest("li")
                    ?.scrollIntoView({
                      behavior: reduced ? "auto" : "smooth",
                      block: "center",
                    });
                }}
              >
                Open dossier ↓
              </button>
            )}
          </div>
        )}
        <p className="ex__dial-hint" aria-hidden="true">
          DRAG TO SPIN · CLICK AN ARC · ← → KEYS · CLICK THE HUB FOR NOW
        </p>
      </div>
    </div>
  );
}

/* ---------- telemetry: live mini-visuals per mission (illustrative) ---------- */
function useVisible(ref) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/** Packet stream (security): packets flow across lanes; now and then one is flagged as an anomaly. */
function PacketStream({ reduced }) {
  const ref = useRef(null);
  const on = useVisible(ref);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext("2d");
    const lanes = 4;
    const packets = Array.from({ length: 26 }, (_, i) => ({
      x: Math.random(),
      lane: i % lanes,
      v: 0.08 + Math.random() * 0.12,
      w: 6 + Math.random() * 16,
      flag: 0,
    }));
    let raf = 0;
    let last = performance.now();
    let nextFlag = 1.2;
    const draw = (t) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      nextFlag -= dt;
      if (nextFlag < 0) {
        const p = packets[(Math.random() * packets.length) | 0];
        p.flag = 1;
        nextFlag = 1.4 + Math.random();
      }
      const lh = h / lanes;
      ctx.strokeStyle = "rgba(242,242,242,.15)";
      for (let l = 1; l < lanes; l++) {
        ctx.beginPath();
        ctx.moveTo(0, l * lh);
        ctx.lineTo(w, l * lh);
        ctx.stroke();
      }
      ctx.font = "500 9px JetBrains Mono, monospace";
      for (const p of packets) {
        if (!reduced) p.x += p.v * dt;
        if (p.x > 1.05) {
          p.x = -0.05;
          p.flag = 0;
        }
        const x = p.x * w;
        const y = p.lane * lh + lh / 2;
        if (p.flag > 0) {
          p.flag = Math.max(0, p.flag - dt * 0.45);
          ctx.strokeStyle = "#F2F2F2";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x - p.w / 2 - 4, y - 8, p.w + 8, 16);
          ctx.fillStyle = "#F2F2F2";
          ctx.fillText(
            "ANOMALY",
            Math.max(0, Math.min(w - 48, x - p.w / 2 - 4)),
            y - 11,
          );
        }
        ctx.fillStyle = p.flag > 0 ? "#F2F2F2" : "rgba(242,242,242,.55)";
        ctx.fillRect(x - p.w / 2, y - 3, p.w, 6);
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    if (on || reduced) raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [on, reduced]);
  return <canvas ref={ref} className="ex__packets" aria-hidden="true" />;
}

/** Request waterfall (full-stack): an API request traced through auth, DB and render; replays on a loop (Anime.js). */
const WATERFALL = [
  ["GET /api/cases", 0, 100],
  ["JWT verify · RBAC", 6, 14],
  ["MongoDB query", 20, 46],
  ["Serialize + 200 OK", 66, 12],
  ["React render", 78, 22],
];
function Waterfall({ reduced }) {
  const ref = useRef(null);
  const on = useVisible(ref);
  useEffect(() => {
    if (reduced || !on) return undefined;
    const bars = ref.current.querySelectorAll(".ex__wf-bar");
    const tl = createTimeline({ loop: true, loopDelay: 1400 });
    tl.add(bars, {
      scaleX: [0, 1],
      duration: 600,
      ease: "outExpo",
      delay: aStagger(260),
    }).add(bars, { opacity: [1, 0.35], duration: 400, delay: 900 });
    return () => tl.revert();
  }, [on, reduced]);
  return (
    <div ref={ref} className="ex__wf" aria-hidden="true">
      {WATERFALL.map(([label, at, len]) => (
        <div key={label} className="ex__wf-row">
          <span>{label}</span>
          <span className="ex__wf-track">
            <i
              className="ex__wf-bar"
              style={{ left: `${at}%`, width: `${len}%` }}
            />
          </span>
          <span className="ex__wf-ms">{Math.round(len * 1.8)}ms</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- mission dossier ---------- */
function Mission({ job, n, active, onHover, reduced }) {
  const security = /cyber|security/i.test(job.role);
  return (
    <motion.li
      layout
      className={`ex__mission ${active ? "is-on" : ""}`}
      onPointerEnter={() => onHover(job.id)}
      onPointerLeave={() => onHover(null)}
    >
      <article aria-labelledby={`job-${job.id}`}>
        <header className="ex__m-head">
          <span className="ab__k">
            MISSION {String(n).padStart(2, "0")} //{" "}
            {security ? "SECURITY" : "FULL-STACK"}
          </span>
          <span className="ex__dates">
            <time>{job.start}</time> — <time>{job.end}</time>
          </span>
        </header>
        <h4 id={`job-${job.id}`} className="ex__role">
          {job.role}
        </h4>
        <p className="ex__org">
          <b>{job.company}</b>
          <span>
            <MapPin aria-hidden="true" /> {job.location}
          </span>
        </p>

        <div className="ex__telemetry">
          <span className="ab__k">
            TELEMETRY // {security ? "PACKET STREAM" : "REQUEST TRACE"} ·
            ILLUSTRATIVE
          </span>
          {security ? (
            <PacketStream reduced={reduced} />
          ) : (
            <Waterfall reduced={reduced} />
          )}
        </div>

        <ul className="ex__checks">
          {job.highlights.map((h) => (
            <li key={h}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <rect x="1" y="1" width="18" height="18" />
                <path
                  className="ex__tick-mark"
                  d="M5 10.5 L8.5 14 L15 6.5"
                  pathLength="1"
                />
              </svg>
              <span>{h}</span>
            </li>
          ))}
        </ul>
        <ul className="ab__tags" aria-label={`${job.role} tools`}>
          {job.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </article>
    </motion.li>
  );
}

/* ---------- credentials ---------- */
function Seal({ children }) {
  const rings = useMemo(() => {
    const out = [];
    for (let j = 0; j < 10; j++) {
      let d = "";
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * Math.PI * 2;
        const r = 40 + 5 * Math.sin(12 * t + j * 0.6);
        d += `${i ? "L" : "M"}${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`;
      }
      out.push(d + "Z");
    }
    return out;
  }, []);
  return (
    <span className="ex__seal" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="ex__seal-rings">
        {rings.map((d, i) => (
          <path key={i} d={d} />
        ))}
        <circle cx="50" cy="50" r="27" />
      </svg>
      <span className="ex__seal-icon">{children}</span>
    </span>
  );
}

function CertificationCard({ cert, n }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <motion.li layout className="ex__cred">
      <article aria-labelledby={`cert-${cert.id}`}>
        <Seal>
          <Award />
        </Seal>
        <div className="ex__cred-main">
          <span className="ab__k">
            CERT {String(n).padStart(2, "0")} // {cert.issuer.toUpperCase()}
          </span>
          <h4 id={`cert-${cert.id}`}>{cert.title}</h4>
          <p>{cert.summary}</p>
          <div className="ex__cred-row">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((o) => !o)}
              className="ex__more"
            >
              Key competencies{" "}
              <ChevronDown
                className={open ? "is-open" : ""}
                aria-hidden="true"
              />
            </button>
            <CertificateActions cert={cert} />
          </div>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ul
                id={panelId}
                key="competencies"
                aria-label={`${cert.title} key competencies`}
                className="ab__tags ex__comp"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {cert.competencies.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
        <span className="ex__stamp" aria-hidden="true">
          VERIFIED
        </span>
      </article>
    </motion.li>
  );
}

const column = {
  layout: true,
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8, transition: { duration: 0.16 } },
  transition: { type: "spring", stiffness: 300, damping: 32 },
};

export default function ExperienceSection() {
  const root = useRef(null);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(null);
  const [reduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const showWork = filter !== "credentials";
  const showCreds = filter !== "work";
  const both = showWork && showCreds;

  useLayoutEffect(() => {
    const el = root.current;
    if (reduced) return undefined;
    const q = gsap.utils.selector(el);
    const setX = gsap.quickTo(el, "--mx", { duration: 0.5, ease: "power3" });
    const setY = gsap.quickTo(el, "--my", { duration: 0.5, ease: "power3" });
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      setX(e.clientX - r.left);
      setY(e.clientY - r.top);
    };
    el.addEventListener("pointermove", onMove);

    const ctx = gsap.context(() => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: q(".ab__head")[0],
            start: "top 80%",
            toggleActions: "play none none none",
          },
        })
        .from(q(".ab__char"), {
          yPercent: 110,
          duration: 0.9,
          ease: "expo.out",
          stagger: 0.04,
        })
        .fromTo(
          q(".ab__outline text"),
          { strokeDashoffset: 1000, fillOpacity: 0 },
          { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut" },
          0.2,
        )
        .to(q(".ab__outline text"), { fillOpacity: 0.12, duration: 0.5 }, 1.6)
        .from(
          q(".ab__meta > *, .ex__filter"),
          { autoAlpha: 0, x: -12, duration: 0.6, stagger: 0.08 },
          0.1,
        )
        .from(
          q(".ab__rule"),
          {
            scaleX: 0,
            transformOrigin: "0 50%",
            duration: 1.2,
            ease: "power3.inOut",
          },
          0.2,
        );

      // Dial: readout panel slides in beside the ring (the ring itself spins in from MissionDial)
      gsap.from(q(".ex__dial-detail > *"), {
        autoAlpha: 0,
        x: 18,
        duration: 0.6,
        ease: "power3.out",
        stagger: 0.08,
        scrollTrigger: {
          trigger: q(".ex__dial")[0],
          start: "top 75%",
          toggleActions: "play none none none",
        },
      });

      // Dossiers: each checklist ticks itself off as it scrolls into view
      q(".ex__checks").forEach((list) => {
        gsap
          .timeline({
            scrollTrigger: { trigger: list, start: "top 80%", toggleActions: "play none none none" },
          })
          .fromTo(
            list.querySelectorAll(".ex__tick-mark"),
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 0.45,
              ease: "power2.out",
              stagger: 0.35,
            },
          )
          .from(
            list.querySelectorAll("li > span"),
            { autoAlpha: 0.25, duration: 0.45, stagger: 0.35 },
            0,
          );
      });

      // Stamps thud onto each certificate
      q(".ex__stamp").forEach((s) => {
        gsap.fromTo(
          s,
          { autoAlpha: 0, scale: 2.2, rotate: -30 },
          {
            autoAlpha: 1,
            scale: 1,
            rotate: -14,
            duration: 0.5,
            ease: "back.out(2.4)",
            scrollTrigger: { trigger: s, start: "top 85%", toggleActions: "play none none none" },
          },
        );
      });
    }, el);

    return () => {
      el.removeEventListener("pointermove", onMove);
      ctx.revert();
    };
  }, [reduced]);

  // Filtering changes layout: let ScrollTrigger re-measure once Motion has settled
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 450);
    return () => clearTimeout(t);
  }, [filter]);

  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="ab ex"
      ref={root}
    >
      {/* SVG filter for the ink-stamp texture */}
      <svg
        width="0"
        height="0"
        className="ex__defs"
        aria-hidden="true"
        focusable="false"
      >
        <filter id="ex-ink">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="4"
          />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </svg>

      <HalftoneFigure kind="compass" />
      <div className="ab__wrap">
        <header className="ab__head">
          <div className="ab__meta">
            <span>// 04 — EXPERIENCE</span>
            <span>SHEET 04 / 06</span>
            <span>
              {workExperience.length} MISSIONS · {certifications.length}{" "}
              CERTIFICATES · {education.length} DEGREE
            </span>
          </div>
          <h2 id="experience-title" className="ab__title">
            <span className="ab__line" aria-hidden="true">
              {[..."EXPERIENCE"].map((c, i) => (
                <span key={i} className="ab__char">
                  {c}
                </span>
              ))}
            </span>
            <svg
              className="ab__outline"
              viewBox="0 0 560 96"
              aria-hidden="true"
            >
              <text
                x="3"
                y="84"
                textLength="550"
                lengthAdjust="spacingAndGlyphs"
              >
                THE LOGBOOK
              </text>
            </svg>
            <span className="sr-only">Experience and credentials</span>
          </h2>
          <div className="ab__rule" aria-hidden="true" />
          <ToggleGroup
            type="single"
            value={filter}
            onValueChange={(v) => v && setFilter(v)}
            aria-label="Filter experience"
            className="ex__filter"
          >
            {experienceFilters.map((f) => (
              <ToggleGroupItem
                key={f.id}
                value={f.id}
                className="ex__filter-item"
              >
                {f.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </header>

        <Panel
          code="LOG A"
          title="Mission Dial"
          meta="SPIN TO TRAVEL · LIVE NOW MARKER"
          className="ex__panel--gantt"
        >
          <MissionDial
            active={active}
            onSelect={setActive}
            showWork={showWork}
            reduced={reduced}
          />
        </Panel>

        <LayoutGroup>
          <motion.div
            layout
            className={`ex__grid ${both ? "is-both" : "is-single"}`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {showWork && (
                <motion.div
                  key="work"
                  {...column}
                  className="ex__col ex__col--work"
                >
                  <Panel code="LOG B" title="Missions" meta="DOSSIERS">
                    <ol className="ex__missions">
                      {workExperience.map((job, i) => (
                        <Mission
                          key={job.id}
                          job={job}
                          n={i + 1}
                          active={active === job.id}
                          onHover={setActive}
                          reduced={reduced}
                        />
                      ))}
                    </ol>
                  </Panel>
                </motion.div>
              )}
              {showCreds && (
                <motion.div
                  key="creds"
                  {...column}
                  className="ex__col ex__col--creds"
                >
                  <Panel
                    code="FILE C"
                    title="Credentials"
                    meta="SEALED + VERIFIED"
                  >
                    <ol className="ex__creds">
                      {education.map((item) => (
                        <motion.li
                          layout
                          key={item.id}
                          className="ex__cred ex__cred--edu"
                        >
                          <article aria-labelledby={`edu-${item.id}`}>
                            <Seal>
                              <GraduationCap />
                            </Seal>
                            <div className="ex__cred-main">
                              <span className="ab__k">
                                DEGREE // {item.timeline.toUpperCase()}
                              </span>
                              <h4 id={`edu-${item.id}`}>{item.degree}</h4>
                              <p>
                                <b>{item.specialization}</b> ·{" "}
                                {item.institution}
                              </p>
                              <ul className="ab__tags" aria-label="Focus areas">
                                {item.focusAreas.map((f) => (
                                  <li key={f}>{f}</li>
                                ))}
                              </ul>
                            </div>
                            <span
                              className="ex__stamp ex__stamp--soft"
                              aria-hidden="true"
                            >
                              IN PROGRESS
                            </span>
                          </article>
                        </motion.li>
                      ))}
                      {certifications.map((cert, i) => (
                        <CertificationCard
                          key={cert.id}
                          cert={cert}
                          n={i + 1}
                        />
                      ))}
                    </ol>
                  </Panel>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </div>
    </section>
  );
}
