import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Layers, Network, Route } from 'lucide-react';
import ArchitectureModal from '../../components/ArchitectureModal.jsx';
import { OPEN_ARCHITECTURE_EVENT } from '../../components/CommandPalette.jsx';
import { GitHubIcon } from '../../components/BrandIcons.jsx';
import TransferExplorer from '../../components/projects/TransferExplorer.jsx';
import Traceability from '../../components/projects/Traceability.jsx';
import { projectArchitecture } from '../../data/projectArchitectureData.js';
import { CASE_STUDY_PATH } from '../../data/caseStudies.js';
import { Link } from '../../lib/router.jsx';
import './projShared.css';

/* Projects (ProjCrate.jsx) pieces: dialogs, the action buttons, the heading, small helpers. */

/** The interactive demos a project can open (projects.json `preview`). */
export const DEMOS = {
  'transfer-explorer': { label: 'Try Transfer Explorer', icon: Network, Dialog: TransferExplorer },
  traceability: { label: 'Trace a Requirement', icon: Route, Dialog: Traceability },
};
export const CATEGORY_LABEL = { fullstack: 'Full-Stack', cyber: 'Security' };
export const cats = (p) => (p.categories ?? ['fullstack']).map((c) => CATEGORY_LABEL[c] ?? c);
export const shortTitle = (t) => t.split(/\s+[—–-]\s+/)[0];
/** Featured projects first, then the rest in their order. */
export const ordered = (projects) => [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)];
export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fine = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * The Architecture and demo dialogs. The command palette's "Inspect … Architecture" calls `onFocus(id)` first, so
 * the version can bring that project forward, then opens its dialog.
 */
export function useProjectDialogs(projects, onFocus) {
  const [arch, setArch] = useState({ id: null, open: false });
  const [demo, setDemo] = useState({ id: null, open: false });
  const focus = useRef(onFocus);
  focus.current = onFocus;

  useEffect(() => {
    const onOpen = (e) => {
      const id = e.detail?.id;
      if (!projectArchitecture[id]) return;
      focus.current?.(id);
      setArch({ id, open: true });
    };
    window.addEventListener(OPEN_ARCHITECTURE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ARCHITECTURE_EVENT, onOpen);
  }, []);

  const openArch = useCallback((id) => setArch({ id, open: true }), []);
  const openDemo = useCallback((id) => setDemo({ id, open: true }), []);
  const archProject = projects.find((p) => p.id === arch.id);
  const demoProject = projects.find((p) => p.id === demo.id);
  const Demo = demoProject && DEMOS[demoProject.preview]?.Dialog;
  const dialogs = (
    <>
      {archProject && <ArchitectureModal open={arch.open} onClose={() => setArch((a) => ({ ...a, open: false }))} project={archProject} data={projectArchitecture[archProject.id]} />}
      {Demo && <Demo open={demo.open} onClose={() => setDemo((d) => ({ ...d, open: false }))} project={demoProject} />}
    </>
  );
  return { openArch, openDemo, dialogs };
}

/** A project's actions: its demo (if any), then case study, GitHub, Architecture and live demo, each if it exists. */
export function ProjectActions({ project, openArch, openDemo, className = 'pa', tabIndex }) {
  const demo = DEMOS[project.preview];
  const DemoIcon = demo?.icon;
  const caseStudy = CASE_STUDY_PATH[project.id];
  return (
    <div className={className}>
      {demo && (
        <button type="button" className="pa__btn pa__btn--solid" aria-haspopup="dialog" tabIndex={tabIndex} onClick={() => openDemo(project.id)}>
          <DemoIcon aria-hidden="true" />
          {demo.label}
        </button>
      )}
      {caseStudy && (
        <Link to={caseStudy} className="pa__btn" tabIndex={tabIndex}>
          <BookOpen aria-hidden="true" />
          Case study<span className="sr-only"> for {project.title}</span>
        </Link>
      )}
      {project.repoUrl && (
        <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="pa__btn" tabIndex={tabIndex}>
          <GitHubIcon aria-hidden="true" />
          GitHub<span className="sr-only"> repository for {project.title} (opens in a new tab)</span>
        </a>
      )}
      {projectArchitecture[project.id] && (
        <button type="button" className="pa__btn" aria-haspopup="dialog" tabIndex={tabIndex} onClick={() => openArch(project.id)}>
          <Layers aria-hidden="true" />
          Architecture<span className="sr-only"> of {project.title}</span>
        </button>
      )}
      {project.demoUrl && (
        <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="pa__btn" tabIndex={tabIndex}>
          <ExternalLink aria-hidden="true" />
          Live demo<span className="sr-only"> of {project.title} (opens in a new tab)</span>
        </a>
      )}
    </div>
  );
}

/** The section heading every Projects version shares. */
export function ProjHead({ title, lead }) {
  return (
    <header className="ph">
      <p className="ph__eyebrow">Projects</p>
      <h2 id="projects-title" className="ph__title">
        {title}
      </h2>
      <p className="ph__lead">{lead}</p>
    </header>
  );
}
