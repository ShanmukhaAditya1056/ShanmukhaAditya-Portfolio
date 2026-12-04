import { useEffect, useMemo } from 'react';
import { ArrowRight, Download, FileText, Mail } from 'lucide-react';
import projects from '../../../shared/projects.json';
import { GitHubIcon, LinkedInIcon } from '../components/BrandIcons.jsx';
import CertificateActions from '../components/certificates/CertificateActions.jsx';
import { candidate, featuredProjects, skillSummary } from '../data/brief.js';
import { CASE_STUDIES } from '../data/caseStudies.js';
import { certifications, education, workExperience } from '../data/experienceData.js';
import { profile } from '../data/profile.js';
import { resume } from '../data/resume.js';
import { AUDIENCES, storeAudience } from '../lib/audience.js';
import { assembleEmail } from '../lib/contactEmail.js';
import { openResume } from '../lib/resume.js';
import { Link } from '../lib/router.jsx';
import './Brief.css';

const edu = education[0];
const gradYear = edu.timeline.match(/\d{4}/)?.[0];
const roleLine = candidate.roles.map((r) => (r.note ? `${r.label} (${r.note})` : r.label)).join(' · ');

/** Panel with a mono label, like the rest of the drawing set. */
function Panel({ label, children, className = '' }) {
  return (
    <section className={`br__panel ${className}`} aria-label={label}>
      <h2 className="br__k">{label}</h2>
      {children}
    </section>
  );
}

/* ---------- recruiter: can this person do the job? ---------- */
function RecruiterSheet() {
  const picks = featuredProjects.map((slug) => {
    const cs = CASE_STUDIES[slug];
    return { slug, cs, p: projects.find((x) => x.id === cs.projectId) };
  });
  return (
    <div className="br__grid">
      <Panel label="Experience · 3 internships" className="br__exp">
        <ol className="br__jobs">
          {workExperience.map((job) => (
            <li key={job.id}>
              <p className="br__job-head">
                <b>{job.role}</b>
                <span>
                  {job.start} – {job.end}
                </span>
              </p>
              <p className="br__job-org">
                {job.company} · {job.location}
              </p>
              <ul className="br__tags" aria-label={`${job.role} tools`}>
                {job.stack.slice(0, 4).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              {job.certificate && (
                <div className="br__cert-row">
                  <span>Certificate · {job.certificate.label}</span>
                  <CertificateActions cert={job.certificate} />
                </div>
              )}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel label="Selected projects" className="br__proj">
        <ol className="br__projects">
          {picks.map(({ slug, cs, p }) => (
            <li key={slug}>
              <h3>{cs.name}</h3>
              <p>{p.outcome}</p>
              <ul className="br__tags" aria-label={`${cs.name} stack`}>
                {p.stack.slice(0, 4).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p className="br__links">
                <Link to={`/projects/${slug}`}>
                  Case study <ArrowRight aria-hidden="true" />
                </Link>
                {p.demoUrl && (
                  <a href={p.demoUrl} target="_blank" rel="noopener noreferrer">
                    Live demo
                  </a>
                )}
                {p.repoUrl && (
                  <a href={p.repoUrl} target="_blank" rel="noopener noreferrer">
                    Code
                  </a>
                )}
              </p>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel label="Skills" className="br__skills">
        <dl>
          {skillSummary.map((g) => (
            <div key={g.group}>
              <dt>
                {g.group}
                {g.note && <em> · {g.note}</em>}
              </dt>
              <dd>
                <ul className="br__tags">
                  {g.items.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel label="Certifications" className="br__certs">
        <ul className="br__cert-list">
          {certifications.map((c) => (
            <li key={c.id}>
              <span className="br__cert-name">
                <b>{c.title}</b>
                {c.issuer}
                {c.issued && ` · ${c.issued}`}
              </span>
              <CertificateActions cert={c} />
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ---------- HR: eligible, available, verifiable? ---------- */
function HrSheet({ email }) {
  const facts = [
    ['Applying for', candidate.seeking],
    ['Target roles', roleLine],
    ['Education', `${edu.degree}, ${edu.specialization}`],
    ['College', edu.institution],
    ['Graduation', gradYear ? `${gradYear} (expected)` : edu.timeline],
    ['CGPA', candidate.cgpa],
    ['Location', candidate.relocation],
    ['Languages', resume.languages],
  ];
  return (
    <div className="br__grid br__grid--hr">
      <Panel label="Candidate details" className="br__facts">
        <dl className="br__table">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div>
            <dt>Contact</dt>
            <dd>
              <a href={`mailto:${email}`}>{email}</a>
              <br />
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn profile
              </a>
            </dd>
          </div>
        </dl>
      </Panel>

      <Panel label="Internships" className="br__intern">
        <div className="br__scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col">Role</th>
                <th scope="col">Location</th>
                <th scope="col">Dates</th>
                <th scope="col">Certificate</th>
              </tr>
            </thead>
            <tbody>
              {workExperience.map((job) => (
                <tr key={job.id}>
                  <th scope="row">{job.company}</th>
                  <td>{job.role}</td>
                  <td>{job.location}</td>
                  <td className="br__nowrap">
                    {job.start} – {job.end}
                  </td>
                  <td>{job.certificate ? <CertificateActions cert={job.certificate} /> : <span className="br__none">
                      — <span className="sr-only">none on file</span>
                    </span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel label="Certifications" className="br__certs">
        <div className="br__scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Certificate</th>
                <th scope="col">Issuer</th>
                <th scope="col">Issued</th>
                <th scope="col">File</th>
              </tr>
            </thead>
            <tbody>
              {certifications.map((c) => (
                <tr key={c.id}>
                  <th scope="row">{c.title}</th>
                  <td>{c.issuer}</td>
                  <td className="br__nowrap">{c.issued ?? '—'}</td>
                  <td>
                    <CertificateActions cert={c} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/**
 * One-sheet summaries for people screening candidates (see lib/audience.js): /recruiter answers "can this
 * person do the job?", /hr answers "eligible, available, verifiable?". Both end with the way into the full
 * portfolio. Opening either counts as answering Compass's "who's viewing?" question.
 */
export default function Brief({ kind }) {
  const email = useMemo(assembleEmail, []);
  const other = kind === 'hr' ? 'recruiter' : 'hr';
  useEffect(() => storeAudience(kind), [kind]);

  return (
    <article className="br" aria-labelledby="br-title">
      <header className="br__head">
        <p className="br__k">
          {AUDIENCES[kind].title} · sheet SA-00
        </p>
        <h1 id="br-title" tabIndex={-1}>
          {profile.name}
        </h1>
        <p className="br__role">
          {candidate.roles.map((r, i) => (
            <span key={r.label}>
              {i > 0 && <i aria-hidden="true"> · </i>}
              {r.label}
              {r.note && <em> ({r.note})</em>}
            </span>
          ))}
          <i aria-hidden="true"> · </i>
          {candidate.background} background
        </p>
        <ul className="br__status" aria-label="At a glance">
          <li>{candidate.seeking}</li>
          <li>
            B.E. CSE ({edu.specialization.replace(/^Specialization in /, '')}) · {gradYear}
          </li>
          <li>CGPA {candidate.cgpa}</li>
          <li>{candidate.relocation}</li>
        </ul>
        <div className="br__acts">
          <button type="button" className="br__btn br__btn--solid" onClick={openResume}>
            <FileText aria-hidden="true" /> View résumé
          </button>
          <a className="br__btn" href={profile.resume} download={profile.resumeFileName}>
            <Download aria-hidden="true" /> PDF
          </a>
          <a className="br__btn" href={`mailto:${email}`}>
            <Mail aria-hidden="true" /> Email
          </a>
          <a className="br__btn" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
            <LinkedInIcon size={15} /> LinkedIn
          </a>
          <a className="br__btn" href={profile.github} target="_blank" rel="noopener noreferrer">
            <GitHubIcon size={15} /> GitHub
          </a>
        </div>
      </header>

      {kind === 'hr' ? <HrSheet email={email} /> : <RecruiterSheet />}

      <footer className="br__foot">
        <Link to="/" className="br__btn br__btn--solid">
          Open the full portfolio <ArrowRight aria-hidden="true" />
        </Link>
        <Link to={AUDIENCES[other].path} className="br__btn">
          Switch to the {AUDIENCES[other].title}
        </Link>
      </footer>
    </article>
  );
}
