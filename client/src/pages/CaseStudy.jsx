import { useState } from 'react';
import { ArrowLeft, ExternalLink, Hash, ListTree } from 'lucide-react';
import { ArchitectureTabs } from '../components/ArchitectureModal.jsx';
import { GitHubIcon } from '../components/BrandIcons.jsx';
import ProjectMedia from '../components/projects/ProjectMedia.jsx';
import { TransferExplorerPanel } from '../components/projects/TransferExplorer.jsx';
import { TraceabilityPanel } from '../components/projects/Traceability.jsx';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '../components/ui/dialog.jsx';
import { CASE_STUDIES } from '../data/caseStudies.js';
import { projectArchitecture } from '../data/projectArchitectureData.js';
import projects from '../../../shared/projects.json';
import { Link } from '../lib/router.jsx';
import { useLenis } from '../lib/smoothScroll.js';
import '../sections/Projects.css';

const SECTIONS = [
  { id: 'problem', label: 'Problem' },
  { id: 'contribution', label: 'My contribution' },
  { id: 'preview', label: 'Screenshot' },
  { id: 'interactive', label: 'Interactive demo' }, // only when the study has one
  { id: 'decision', label: 'Technical decision' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'links', label: 'Links' },
];

function Heading({ id, children }) {
  return (
    <h2 id={id} className="type-h2 group flex scroll-mt-24 items-center gap-2" tabIndex={-1}>
      {children}
      <a href={`#${id}`} className="text-gold-soft/0 transition group-hover:text-gold-soft/80 focus-visible:text-gold-soft" aria-label={`Link to ${typeof children === 'string' ? children : id}`}>
        <Hash className="size-5" aria-hidden="true" />
      </a>
    </h2>
  );
}

function Toc({ sections, onNavigate }) {
  return (
    <ol className="space-y-1">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            onClick={onNavigate ? (e) => onNavigate(e, s.id) : undefined}
            className="flex gap-3 rounded-lg px-2 py-1.5 text-[14px] text-ivory/75 transition hover:bg-white/[0.06] hover:text-ivory"
          >
            <span className="font-mono text-[11px] text-gold-soft/80">{String(i + 1).padStart(2, '0')}</span>
            {s.label}
          </a>
        </li>
      ))}
    </ol>
  );
}

function MobileToc({ sections }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="btn-glass rounded-full px-4 py-2 text-[14px] lg:hidden">
        <ListTree className="size-4" aria-hidden="true" /> Contents
      </SheetTrigger>
      <SheetContent side="bottom" closeLabel="Close contents">
        <SheetTitle className="text-[17px]">On this page</SheetTitle>
        <SheetDescription className="sr-only">Jump to a section of the case study.</SheetDescription>
        <div className="mt-4">
          <Toc
            sections={sections}
            onNavigate={(e, id) => {
              e.preventDefault();
              setOpen(false);
              setTimeout(() => {
                const el = document.getElementById(id);
                el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
                el?.focus({ preventScroll: true });
                window.history.replaceState(null, '', `#${id}`);
              }, 260);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function CaseStudy({ slug }) {
  const study = CASE_STUDIES[slug];
  const project = projects.find((p) => p.id === study.projectId);
  const arch = projectArchitecture[project.id];
  const decision = arch.decisions[study.decisionIndex];
  const sections = SECTIONS.filter((s) => s.id !== 'interactive' || study.interactive).map((s) =>
    s.id === 'preview' && project.media?.type !== 'screenshot' ? { ...s, label: 'Interface preview' } : s
  );
  useLenis(study.smoothScroll);

  return (
    <article className="page page--flow" aria-labelledby="case-title">
      <div className="flow">
        <Link to="/#projects" className="text-link inline-flex items-center gap-1.5 text-[14px] font-semibold">
          <ArrowLeft className="size-4" aria-hidden="true" /> All projects
        </Link>

        <header className="mt-6 max-w-[860px]">
          <p className="type-eyebrow">Case study{study.smoothScroll ? ' · long read' : ''}</p>
          <h1 id="case-title" tabIndex={-1} className="type-h1 mt-3 outline-none">
            {project.title.split(' — ')[0]}
          </h1>
          <p className="type-lead mt-4">{arch.tagline} {project.outcome}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="btn-cyan rounded-full px-4 py-2.5 text-[14.5px]">
                <GitHubIcon width={16} height={16} aria-hidden="true" /> GitHub
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {project.demoUrl && (
              <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="btn-glass rounded-full px-4 py-2.5 text-[14.5px]">
                <ExternalLink className="size-4" aria-hidden="true" /> Live Demo
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            <MobileToc sections={sections} />
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="type-eyebrow mb-3">On this page</p>
              <Toc sections={sections} />
            </div>
          </nav>

          <div className="min-w-0 space-y-14">
            <section aria-labelledby="problem">
              <Heading id="problem">Problem</Heading>
              {study.problem.map((p) => (
                <p key={p.slice(0, 20)} className="type-body mt-3 max-w-[72ch]">
                  {p}
                </p>
              ))}
            </section>

            <section aria-labelledby="contribution">
              <Heading id="contribution">My contribution</Heading>
              <ul className="mt-4 max-w-[72ch] space-y-2.5">
                {study.contribution.map((c) => (
                  <li key={c.slice(0, 24)} className="type-body flex gap-3">
                    <span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-gold" />
                    {c}
                  </li>
                ))}
              </ul>
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Stack">
                {project.stack.map((s) => (
                  <li key={s} className="tag">
                    {s}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="preview">
              <Heading id="preview">{project.media?.type === 'screenshot' ? 'Screenshot' : 'Interface preview'}</Heading>
              <figure className="surface mt-4 overflow-hidden">
                <ProjectMedia project={project} />
                <figcaption className="px-5 py-3 text-[13px] text-ivory/65">
                  {project.media?.type === 'screenshot' ? project.media.alt : 'Interface preview built from the documented functionality. Not a screenshot.'}
                </figcaption>
              </figure>
            </section>

            {study.interactive && (
              <section aria-labelledby="interactive">
                <Heading id="interactive">{study.interactiveTitle}</Heading>
                <div className="surface mt-4 p-4 sm:p-6">
                  {study.interactive === 'explorer' ? <TransferExplorerPanel /> : <TraceabilityPanel demoUrl={project.demoUrl} />}
                </div>
              </section>
            )}

            <section aria-labelledby="decision">
              <Heading id="decision">Technical decision: {study.decisionTitle}</Heading>
              <p className="type-body mt-3 max-w-[72ch]">{decision}</p>
              <p className="type-body mt-3 text-[14px] text-ivory/65">From {arch.snippet.filename}:</p>
              <pre className="mt-2 max-h-[420px] overflow-auto rounded-xl border border-white/15 bg-[#000091]/95 p-4 font-mono text-[12.5px] leading-[1.6] text-ivory" tabIndex={0} aria-label={`Code: ${arch.snippet.filename}`}>
                <code>{arch.snippet.code}</code>
              </pre>
            </section>

            <section aria-labelledby="architecture">
              <Heading id="architecture">Architecture</Heading>
              <div className="surface mt-4 p-4 sm:p-6">
                <ArchitectureTabs data={arch} />
              </div>
            </section>

            <section aria-labelledby="links">
              <Heading id="links">Links</Heading>
              <ul className="mt-4 flex flex-wrap gap-3">
                {project.repoUrl && (
                  <li>
                    <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1.5 font-semibold">
                      <GitHubIcon width={16} height={16} aria-hidden="true" /> Source on GitHub
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                )}
                {project.demoUrl && (
                  <li>
                    <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1.5 font-semibold">
                      <ExternalLink className="size-4" aria-hidden="true" /> Live Demo
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                )}
                <li>
                  <Link to="/#projects" className="text-link inline-flex items-center gap-1.5 font-semibold">
                    <ArrowLeft className="size-4" aria-hidden="true" /> Back to all projects
                  </Link>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </article>
  );
}
