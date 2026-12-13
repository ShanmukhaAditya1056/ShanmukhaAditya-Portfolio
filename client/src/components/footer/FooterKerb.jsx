import { useRef } from 'react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { profile } from '../../data/profile.js';
import { SHEETS, toSheet, toTop, useActiveSheet, useIst, useScrollProgress } from './footerShared.js';
import { FootItem, YEAR, useFooterItems } from './footerParts.jsx';
import './footerShared.css';
import './FooterKerb.css';

/*
 * Site footer: the street corner. A note with the signature, a signpost whose arms are the sections (the one on
 * screen is lit), a notice board for the links and extras, and the kerb along the bottom with a manhole cover
 * that fills with scroll progress and takes you back to the top.
 */
export default function FooterKerb({ onReplayIntro }) {
  const cover = useRef(null);
  const active = useActiveSheet();
  const ist = useIst();
  const { elsewhere, extras } = useFooterItems(onReplayIntro);
  useScrollProgress(cover);

  return (
    <footer className="fs fk">
      <div className="fs__wrap fk__wrap">
        <div className="fk__note">
          <img src="/signature.png" alt={`Signed, ${profile.name}`} width="800" height="206" loading="lazy" className="fs__sig" />
          <p className="fk__line">Thanks for walking by.</p>
          <a href="/#contact" onClick={toSheet('contact')} className="fk__cta">
            Write to me <ArrowRight aria-hidden="true" />
          </a>
        </div>

        <nav className="fk__post" aria-label="Sections">
          <span className="fk__finial" aria-hidden="true" />
          <ul>
            {SHEETS.map(([id, label], i) => (
              <li key={id}>
                <a href={`/#${id}`} onClick={toSheet(id)} className={`fk__arm ${i % 2 ? 'fk__arm--l' : ''} ${active === id ? 'is-on' : ''}`} aria-current={active === id ? 'location' : undefined}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <span className="fk__pole" aria-hidden="true" />
        </nav>

        <div className="fk__board">
          <div>
            <p className="fk__k">Elsewhere</p>
            <ul>
              {elsewhere.map((it) => (
                <li key={it.k}>
                  <FootItem item={it} className="fk__link" />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="fk__k">Extras</p>
            <ul>
              {extras.map((it) => (
                <li key={it.k} className={it.kbd ? 'fs__kbd' : undefined}>
                  <FootItem item={it} className="fk__link" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="fk__kerb">
        <div className="fk__kerb-in">
          <span>
            © {YEAR} {profile.name}
          </span>
          <span>IST {ist}</span>
          <button ref={cover} type="button" className="fk__cover" onClick={toTop} aria-label="Back to top">
            <ArrowUp aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
