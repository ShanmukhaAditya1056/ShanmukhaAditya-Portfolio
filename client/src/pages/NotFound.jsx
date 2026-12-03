import { useEffect } from 'react';
import { ArrowLeft, FolderGit2 } from 'lucide-react';
import { Link, useLocation } from '../lib/router.jsx';
import { petReact } from '../lib/pet.js';
import './NotFound.css';

/**
 * 404 as a rejected drawing: the sheet for the requested address is an empty, crossed-out frame with a
 * REJECTED stamp, and a title block that names the missing path. Hermes palette only; paper mode swaps it.
 */
export default function NotFound() {
  const { path } = useLocation();
  useEffect(() => {
    petReact('confused');
  }, [path]);
  const checked = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();

  return (
    <section className="page page--flow" aria-labelledby="nf-title">
      <div className="flow">
        <div className="nf">
          <i className="nf__tick nf__tick--tl" aria-hidden="true" />
          <i className="nf__tick nf__tick--br" aria-hidden="true" />

          <div className="nf__drawing" aria-hidden="true">
            <span className="nf__dim">W 0000 PX · H 0000 PX</span>
            <div className="nf__frame">
              <svg className="nf__void" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1="0" y1="0" x2="100" y2="100" />
                <line x1="100" y1="0" x2="0" y2="100" />
              </svg>
              <span className="nf__stamp">
                <b>Rejected</b>
                <span>Sheet not found</span>
              </span>
            </div>
          </div>

          <div className="nf__copy">
            <p className="nf__k">Error 404 · Drawing set</p>
            <h1 id="nf-title" tabIndex={-1} className="nf__title">
              Sheet not found
            </h1>
            <p className="nf__lead">
              There’s no drawing at <code>{path}</code> in this set. It may have moved, or the address has a typo.
            </p>
            <div className="nf__acts">
              <Link to="/" className="nf__btn nf__btn--solid">
                <ArrowLeft aria-hidden="true" /> Back home
              </Link>
              <Link to="/#projects" className="nf__btn">
                <FolderGit2 aria-hidden="true" /> View projects
              </Link>
            </div>
          </div>

          <dl className="nf__tb">
            <div>
              <dt>Drawing no.</dt>
              <dd>404</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>Rejected</dd>
            </div>
            <div className="nf__tb-path">
              <dt>Requested</dt>
              <dd>{path}</dd>
            </div>
            <div>
              <dt>Checked</dt>
              <dd>{checked}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
