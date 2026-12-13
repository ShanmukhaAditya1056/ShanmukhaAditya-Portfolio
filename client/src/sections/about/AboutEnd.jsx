import { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { LogoMark } from '../../components/Logo.jsx';
import './AboutEnd.css';

/*
 * How the About section ends, before Skills. Three versions to compare, `?end=edge|sign|torn` (edge by default):
 *   edge  the front of his desk, with a drawer labelled "Skills, next"
 *   sign  his signature writes itself in, stamped with the monogram
 *   torn  the page tears off along a ragged edge onto the next one
 */
const ENDS = ['edge', 'sign', 'torn'];
function readEnd() {
  if (typeof window === 'undefined') return 'edge';
  const e = new URLSearchParams(window.location.search).get('end');
  return ENDS.includes(e) ? e : 'edge';
}

/** Adds `is-in` once the element is mostly on screen (the reveal is CSS). */
function useInView(threshold = 0.5) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

function Edge() {
  return (
    <div className="ae ae--edge">
      <div className="ae__desk">
        <span className="ae__lip" aria-hidden="true" />
        <div className="ae__panel">
          <span className="ae__drawer" aria-hidden="true">
            <span className="ae__knob" />
          </span>
          <a href="#skills" className="ae__drawer ae__drawer--go">
            <span className="ae__tag">Skills, next</span>
            <span className="ae__knob" aria-hidden="true" />
          </a>
          <span className="ae__drawer" aria-hidden="true">
            <span className="ae__knob" />
          </span>
        </div>
        <span className="ae__leg ae__leg--l" aria-hidden="true" />
        <span className="ae__leg ae__leg--r" aria-hidden="true" />
      </div>
    </div>
  );
}

function Sign() {
  const [ref, inView] = useInView(0.6);
  return (
    <div ref={ref} className={`ae ae--sign${inView ? ' is-in' : ''}`}>
      <div className="ae__sig-row">
        <span className="ae__sig" role="img" aria-label="Signed, Aditya" />
        <span className="ae__stamp" aria-hidden="true">
          <LogoMark size={56} tile={false} />
        </span>
      </div>
      <a href="#skills" className="ae__next">
        That's me. Next, what I build with <ArrowDown aria-hidden="true" />
      </a>
    </div>
  );
}

const TORN_FILL =
  'M0 0 L0 23.3 L20 14.5 L34 11.3 L56 21.7 L86 19.7 L97 16.1 L109 17.1 L136 16.0 L149 23.4 L170 20.3 L198 17.0 L209 25.6 L235 7.5 L251 13.8 L262 20.9 L274 14.2 L297 15.3 L320 5.8 L332 19.0 L349 21.1 L361 23.0 L388 23.4 L411 11.6 L422 19.6 L450 17.5 L463 23.2 L480 14.6 L510 22.6 L540 24.8 L568 15.0 L579 24.9 L607 6.3 L635 19.7 L657 18.6 L668 25.9 L685 28.3 L696 11.0 L723 13.1 L737 19.0 L756 5.5 L779 20.7 L793 8.5 L820 7.5 L833 6.2 L861 21.1 L880 13.7 L907 10.2 L938 13.2 L953 23.3 L966 6.7 L994 20.4 L1022 16.5 L1052 23.6 L1068 22.2 L1089 23.1 L1102 16.8 L1129 13.7 L1161 12.5 L1173 23.6 L1201 25.1 L1212 14.2 L1241 8.7 L1257 9.9 L1282 9.9 L1313 15.2 L1340 23.4 L1363 10.5 L1397 5.1 L1417 13.8 L1440 12.8 L1440 0 Z';
const TORN_FIBRE =
  'M0 20.8 L20 12.0 L34 8.8 L56 19.2 L86 17.2 L97 13.6 L109 14.6 L136 13.5 L149 20.9 L170 17.8 L198 14.5 L209 23.1 L235 5.0 L251 11.3 L262 18.4 L274 11.7 L297 12.8 L320 3.3 L332 16.5 L349 18.6 L361 20.5 L388 20.9 L411 9.1 L422 17.1 L450 15.0 L463 20.7 L480 12.1 L510 20.1 L540 22.3 L568 12.5 L579 22.4 L607 3.8 L635 17.2 L657 16.1 L668 23.4 L685 25.8 L696 8.5 L723 10.6 L737 16.5 L756 3.0 L779 18.2 L793 6.0 L820 5.0 L833 3.7 L861 18.6 L880 11.2 L907 7.7 L938 10.7 L953 20.8 L966 4.2 L994 17.9 L1022 14.0 L1052 21.1 L1068 19.7 L1089 20.6 L1102 14.3 L1129 11.2 L1161 10.0 L1173 21.1 L1201 22.6 L1212 11.7 L1241 6.2 L1257 7.4 L1282 7.4 L1313 12.7 L1340 20.9 L1363 8.0 L1397 2.6 L1417 11.3 L1440 10.3';

function Torn() {
  return (
    <div className="ae ae--torn" aria-hidden="true">
      <svg className="ae__tear" viewBox="0 0 1440 30" preserveAspectRatio="none" focusable="false">
        <path className="ae__tear-paper" d={TORN_FILL} />
        <path className="ae__tear-fibre" d={TORN_FIBRE} />
      </svg>
    </div>
  );
}

export default function AboutEnd() {
  const [end] = useState(readEnd);
  return end === 'sign' ? <Sign /> : end === 'torn' ? <Torn /> : <Edge />;
}
