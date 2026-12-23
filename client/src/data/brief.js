/**
 * Recruiter summary (/recruiter) and HR fact sheet (/hr), pages/Brief.jsx. The facts below were given by
 * Shanmukha; experience, education, certificates and projects are read from the other data files.
 */
export const candidate = {
  seeking: 'Internships and full-time roles',
  roles: [
    { label: 'Full-Stack Developer' },
    { label: 'DevOps', note: 'learning' },
  ],
  background: 'Cybersecurity',
  relocation: 'Open to relocation',
  cgpa: '8.5',
  // The hero's "Open to work" badge (sections/Hero.jsx); set open: false to hide it.
  availability: { open: true, graduating: 'May 2027' },
};

/** Case-study slugs (data/caseStudies.js), best first. */
export const featuredProjects = ['mulegraph-ai', 'devtrack', 'cyberguard-ai'];

/** Skills at a glance. DevOps tools are named from DevTrack's stack and the deployments; marked as learning. */
export const skillSummary = [
  { group: 'Full-stack', items: ['React.js', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'REST APIs', 'JWT & RBAC', 'SQL (Oracle certified)'] },
  { group: 'DevOps', note: 'learning', items: ['Docker', 'CI/CD', 'Git/GitHub', 'Vercel'] },
  { group: 'Security', items: ['Wireshark', 'Nmap', 'Network traffic analysis', 'Kali Linux'] },
];
