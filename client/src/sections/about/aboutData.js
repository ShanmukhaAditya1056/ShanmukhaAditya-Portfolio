/*
 * The About section's content, shared by the desk and its chat easter egg. Every number is counted from the
 * repository's data files, not typed in.
 */
import { profile } from '../../data/profile.js';
import { certifications, education, workExperience } from '../../data/experienceData.js';
import projects from '../../../../shared/projects.json';

export { profile, certifications, workExperience };

/** Completion certificates from internships, listed apart from the professional certifications */
export const internshipCertificates = workExperience.filter((j) => j.certificate).map((j) => ({ id: j.id, ...j.certificate }));

export const EVIDENCE = [
  { value: workExperience.length, label: 'Internships' },
  { value: projects.length, label: 'Documented projects' },
  { value: certifications.length, label: 'Certifications' },
];

/** Principles, taken from the bio */
export const APPROACH = [
  ['Clean APIs', 'Predictable REST contracts, validated payloads, clear errors.'],
  ['Usable interfaces', 'Fast, accessible components that explain themselves.'],
  ['Reliable deployments', 'Small releases that are easy to verify and roll back.'],
  ['Iterate on feedback', 'Ship a small step, measure, refine.'],
];

export const [EDU] = education;
// Oldest first: internships end-dated earlier come first, then the degree.
export const PATH = [
  ...[...workExperience].reverse().map((j) => ({ when: `${j.start} — ${j.end}`, title: j.role, where: j.company })),
  { when: EDU.timeline, title: EDU.degree, where: EDU.specialization },
];

export const EXTRA =
  'My strongest work sits where product engineering meets security: a money-mule investigation platform built on synthetic data, and a lifecycle platform whose traceability matrix links requirements to sprint tasks and QA test runs.';

/** The case studies the About copy points at */
export const CASE_STUDIES = [
  { to: '/projects/mulegraph-ai', label: 'MuleGraph AI case study' },
  { to: '/projects/devtrack', label: 'DevTrack case study' },
];

/** His picture, from the Intro video (public/avatar): waist-up */
export const PORTRAIT = { src: '/avatar/hero-hello.webp', w: 520, h: 780 };

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
