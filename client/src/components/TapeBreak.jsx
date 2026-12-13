import { profile } from '../data/profile.js';
import './TapeBreak.css';

/* Enough copies of the focus areas to cover a wide screen; the run is drawn twice so the loop has no seam. */
const RUN = Array.from({ length: 3 }, () => profile.focusAreas).flat();

/**
 * A straight ink tape closing the hero, so the hero and the About desk (both yellow) read as two sections.
 * Decorative: the same words are the hero's stickers.
 */
export default function TapeBreak() {
  return (
    <div className="tb" aria-hidden="true">
      <div className="tb__tape">
        <div className="tb__track">
          {[0, 1].map((half) => (
            <span key={half} className="tb__run">
              {RUN.map((w, i) => (
                <span key={i} className="tb__item">
                  {w}
                  <i>✦</i>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
