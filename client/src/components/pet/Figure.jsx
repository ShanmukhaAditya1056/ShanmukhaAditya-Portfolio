import { W, H } from './engine.js';

/** The drafting-compass drawing, shared by the corner pet (Compass.jsx) and the "who's viewing?" stage (AskStage.jsx). */
export default function Figure({ eyesRef, width = W, height = H, className = '' }) {
  return (
    <svg className={`pet__fig ${className}`} viewBox="-30 0 180 156" width={width} height={height} aria-hidden="true">
      <path className="pet__arc" d="M85 148 A47 7 0 1 1 -9 148 A47 7 0 1 1 85 148" pathLength="1" />
      <g className="pet__spin">
        <g className="pet__leg pet__leg--l">
          <line x1="60" y1="44" x2="38" y2="138" className="pet__ink" strokeWidth="7" strokeLinecap="round" />
          <line x1="57" y1="58" x2="41" y2="130" className="pet__inlay" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="138" x2="38" y2="149" className="pet__ink" strokeWidth="2" />
        </g>
        <g className="pet__leg pet__leg--r">
          <line x1="60" y1="44" x2="80" y2="122" className="pet__ink" strokeWidth="7" strokeLinecap="round" />
          <line x1="63" y1="58" x2="77" y2="114" className="pet__inlay" strokeWidth="2" strokeLinecap="round" />
          <g transform="rotate(-12 82 132)">
            <rect x="77" y="118" width="10" height="22" rx="1.5" className="pet__holder" strokeWidth="2" />
            <path d="M77 140 L87 140 L82 148Z" className="pet__fill" />
          </g>
        </g>
        <circle cx="60" cy="44" r="26" className="pet__ring" strokeWidth="1" strokeDasharray="3 4" />
        <rect x="55" y="4" width="10" height="22" rx="3" className="pet__fill" />
        <circle cx="60" cy="44" r="20" className="pet__hinge" strokeWidth="2.5" />
        <g ref={eyesRef} className="pet__eyes">
          <circle cx="52" cy="42" r="3.4" className="pet__fill" />
          <circle cx="68" cy="42" r="3.4" className="pet__fill" />
        </g>
        <g className="pet__shut" strokeWidth="2" strokeLinecap="round">
          <path d="M48 43 Q52 46 56 43" />
          <path d="M64 43 Q68 46 72 43" />
        </g>
        <g className="pet__dizzy" strokeWidth="1.6" strokeLinecap="round">
          <path d="M51 42 a1 1 0 0 1 2 0 a2 2 0 0 1 -4 0 a3 3 0 0 1 6 0" />
          <path d="M67 42 a1 1 0 0 1 2 0 a2 2 0 0 1 -4 0 a3 3 0 0 1 6 0" />
        </g>
        <path d="M55 52 Q60 56 65 52" className="pet__line pet__mouth" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="60" cy="54" rx="3.6" ry="4.6" className="pet__yawn" strokeWidth="1.6" />
        <g className="pet__cap" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M40 34 L80 34 L100 6 Z" className="pet__capcloth" />
          <rect x="37" y="31" width="46" height="7" rx="3.5" className="pet__fill" />
          <circle cx="100" cy="6" r="4.5" className="pet__fill" />
        </g>
        <g className="pet__party" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M46 28 L74 28 L60 -4 Z" className="pet__capcloth" />
          <path d="M51 18 L69 18 M55 9 L65 9" className="pet__line" />
          <circle cx="60" cy="-5" r="3.5" className="pet__fill" />
        </g>
      </g>
      <text className="pet__z" x="88" y="22">
        z
      </text>
      <text className="pet__z pet__z--2" x="98" y="10">
        z
      </text>
      <text className="pet__q" x="88" y="22">
        ?
      </text>
      <path className="pet__spark" d="M28 30 L19 24 M92 30 L101 24 M34 12 L29 3 M86 12 L91 3" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
