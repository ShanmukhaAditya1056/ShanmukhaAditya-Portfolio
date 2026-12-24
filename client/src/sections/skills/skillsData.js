/*
 * The Skills section's content (the workshop wall, SkillsPegboard.jsx). Everything here comes from the
 * repository: skill groups (data/profile.js), the evidence below, and project stacks (shared/projects.json).
 */
import { skillGroups } from '../../data/profile.js';
import { CASE_STUDY_PATH } from '../../data/caseStudies.js';
import projects from '../../../../shared/projects.json';

export { skillGroups };

/**
 * Where each skill shows up in the repository's own content (projects.json stacks,
 * projectArchitectureData.js, experienceData.js). Kinds: case study page, architecture dialog, timeline.
 */
export const EVIDENCE = {
  Frontend: [
    { skill: 'React.js', where: 'MuleGraph AI graph canvas', to: '/projects/mulegraph-ai' },
    { skill: 'Tailwind CSS', where: 'DevTrack dashboard', to: '/projects/devtrack' },
    { skill: 'React.js', where: 'Library System client with Axios interceptor', arch: 'multi-college-library' },
  ],
  'Backend & APIs': [
    { skill: 'JWT & RBAC Auth', where: 'Library System role-scoped access', arch: 'multi-college-library' },
    { skill: 'Axios Interceptors', where: 'Library System shared token refresh', arch: 'multi-college-library' },
    { skill: 'MongoDB', where: 'Library System conditional copy updates', arch: 'multi-college-library' },
    { skill: 'Python', where: 'MuleGraph AI scoring service', to: '/projects/mulegraph-ai' },
  ],
  'Cybersecurity & Tools': [
    { skill: 'Wireshark', where: 'Packet-capture analysis at CareCs', href: '#experience' },
    { skill: 'Network Traffic Analysis', where: 'CareCs cybersecurity internship', href: '#experience' },
    { skill: 'Linux (Kali/Ubuntu)', where: 'Kali Linux tooling during the CareCs internship', href: '#experience' },
    { skill: 'GitHub Actions', where: 'DevTrack CI workflow', to: '/projects/devtrack' },
  ],
};

/** The creative-development toolkit; every entry links to where it runs in this portfolio. */
export const TOOLKIT = [
  { name: 'Three.js', cat: '3D', where: 'Network sculpture', to: '/playground#exp-card-network' },
  { name: 'React Three Fiber', cat: '3D', where: 'Network sculpture', to: '/playground#exp-card-network' },
  { name: 'Spline', cat: '3D', where: 'Desktop sculpture', to: '/playground#exp-card-sculpture' },
  { name: 'Babylon.js', cat: '3D', where: '3D project gallery', to: '/gallery' },
  { name: 'WebGL', cat: 'Graphics', where: 'Network sculpture', to: '/playground#exp-card-network' },
  { name: 'PixiJS', cat: 'Graphics', where: 'Library transfer simulator', href: '#projects' },
  { name: 'GSAP', cat: 'Motion', where: 'Infinite zoom intro · hero timeline', href: '#home' },
  { name: 'Motion', cat: 'Motion', where: 'Clearance ID springs', href: '#about' },
  { name: 'Anime.js', cat: 'Motion', where: 'Receipt printer feed', href: '#experience' },
  { name: 'Theatre.js', cat: 'Motion', where: 'Sculpture camera sequence', to: '/playground#exp-card-network' },
  { name: 'Lenis', cat: 'Motion', where: 'Case-study smooth scroll', to: '/projects/mulegraph-ai' },
  { name: 'Lottie', cat: 'Motion', where: 'Contact success check', href: '#contact' },
  { name: 'React Bits', cat: 'UI', where: 'Spotlight on certificate slips', href: '#experience' },
  { name: 'Aceternity UI', cat: 'UI', where: 'Traceability beams', href: '#projects' },
  { name: 'Magic UI', cat: 'UI', where: 'Traceability animated beam', href: '#projects' },
  { name: 'shadcn/ui', cat: 'UI', where: 'Desk ID dialog · toggle groups', href: '#about' },
];
export const CATS = ['All', '3D', 'Graphics', 'Motion', 'UI'];

export const SHORT = { Frontend: 'FRONTEND', 'Backend & APIs': 'BACKEND', 'Cybersecurity & Tools': 'SECURITY' };
export const TOTAL = skillGroups.reduce((n, g) => n + g.skills.length, 0);

/* Skills without a mark are the ones used in internships or claimed on the résumé. */
export const LEVELS = {
  'Used in my projects': ['TypeScript', 'Flutter', 'Java', 'Spring Boot', 'Python', 'FastAPI', 'PostgreSQL', 'Firebase', 'Machine Learning'],
  Learning: ['Docker', 'GitHub Actions'],
};
export const levelOf = (skill) => Object.keys(LEVELS).find((level) => LEVELS[level].includes(skill)) ?? '';

/* How a skill is spelled in project stacks, where that differs from its name here. */
const STACK_NAMES = {
  'React.js': ['React', 'React.js'],
  Python: ['Python', 'FastAPI', 'scikit-learn'],
  'Machine Learning': ['Machine Learning', 'scikit-learn'],
  'JWT & RBAC Auth': ['JWT'],
};

/**
 * Where a skill was used: its evidence entries, then every project whose stack names it (linked to the project's
 * case study). A project already covered by an evidence link isn't listed twice. Empty if the repo has nothing.
 */
export function usedIn(skill) {
  const evidence = Object.values(EVIDENCE)
    .flat()
    .filter((e) => e.skill === skill);
  const names = STACK_NAMES[skill] ?? [skill];
  const fromProjects = projects
    .filter((p) => p.stack.some((s) => names.includes(s)))
    .map((p) => ({ skill, where: p.title, to: CASE_STUDY_PATH[p.id] ?? '#projects' }))
    .filter((p) => !evidence.some((e) => e.to && e.to.split('#')[0] === p.to));
  return [...evidence, ...fromProjects];
}
