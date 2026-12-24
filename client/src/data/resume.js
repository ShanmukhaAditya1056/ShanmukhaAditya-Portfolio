/**
 * On-site résumé (components/resume/ResumeViewer.jsx). Same content as public/resume.pdf, so when the CV
 * changes update both. The email and profile links come from data/profile.js.
 * `bold` is the phrase the PDF sets in bold.
 * `tags` are the skill-filter chips each line evidences; `track` orders experience and skill groups for the Full-stack / Security view.
 */
export const SKILL_CHIPS = [
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'REST APIs',
  'JWT',
  'RBAC',
  'Axios',
  'SQL',
  'Network security',
  'Security audits',
  'Wireshark',
  'Git',
  'Postman',
  'Docker',
  'Testing',
];
/** Chips that lead in the Security view. */
export const SECURITY_CHIPS = ['Network security', 'Security audits', 'Wireshark', 'JWT', 'RBAC'];

export const resume = {
  name: 'Shanmukha Aditya Madala',
  phone: '+91 86887 30655',
  location: 'Chennai, India',
  portfolio: 'https://shanmukhaaditya-portfolio.vercel.app',
  summary:
    'Computer Science (Cybersecurity) student graduating in May 2027, with three internships in full-stack (MERN) development and network security. Builds tested REST APIs and React applications secured with JWT and RBAC.',
  skills: [
    {
      group: 'Programming Languages',
      track: 'fs',
      items: [
        { label: 'JavaScript (ES6+)' },
        { label: 'Java' },
        { label: 'Python' },
        { label: 'SQL', tag: 'SQL' },
        { label: 'HTML5' },
        { label: 'CSS3' },
      ],
    },
    {
      group: 'Frontend',
      track: 'fs',
      items: [
        { label: 'React.js', tag: 'React' },
        { label: 'Tailwind CSS' },
        { label: 'Material UI' },
        { label: 'Bootstrap' },
        { label: 'Axios', tag: 'Axios' },
        { label: 'Vite' },
      ],
    },
    {
      group: 'Backend',
      track: 'fs',
      items: [
        { label: 'Node.js', tag: 'Node.js' },
        { label: 'Express.js', tag: 'Express' },
        { label: 'REST APIs', tag: 'REST APIs' },
        { label: 'FastAPI' },
        { label: 'Socket.IO' },
      ],
    },
    {
      group: 'Databases',
      track: 'fs',
      items: [{ label: 'MongoDB', tag: 'MongoDB' }, { label: 'Oracle SQL', tag: 'SQL' }, { label: 'Neo4j' }, { label: 'Firebase' }],
    },
    {
      group: 'Security',
      track: 'sec',
      items: [
        { label: 'JWT', tag: 'JWT' },
        { label: 'RBAC', tag: 'RBAC' },
        { label: 'Session Management' },
        { label: 'Vulnerability Assessment', tag: 'Security audits' },
        { label: 'Firewall Configuration', tag: 'Network security' },
        { label: 'Nmap', tag: 'Network security' },
        { label: 'Wireshark', tag: 'Wireshark' },
      ],
    },
    {
      group: 'Tools and Testing',
      track: 'fs',
      items: [{ label: 'Git', tag: 'Git' }, { label: 'Docker', tag: 'Docker' }, { label: 'Postman', tag: 'Postman' }, { label: 'Vitest', tag: 'Testing' }],
    },
  ],
  experience: [
    {
      org: 'CareCs',
      place: 'Hyderabad, India',
      role: 'Cybersecurity Intern',
      dates: '11/2025 – 01/2026',
      track: 'sec',
      bullets: [
        {
          text: 'Monitored network traffic and analyzed packet captures in Wireshark to help secure enterprise endpoints.',
          tags: ['Network security', 'Wireshark'],
        },
        {
          text: 'Audited systems for vulnerabilities, remediated risks and tightened firewall rules.',
          tags: ['Security audits', 'Network security'],
        },
      ],
    },
    {
      org: 'Srinidhi Innovative and Infosoft Pvt Ltd',
      place: 'Bengaluru, India',
      role: 'Full-Stack Web Development Intern',
      dates: '08/2025 – 11/2025',
      track: 'fs',
      bullets: [
        {
          text: 'Built a MERN-stack application, designing its REST APIs for CRUD operations with server-side request validation.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs'],
        },
        {
          text: 'Engineered an Axios client with JWT interceptors and silent token refresh, avoiding repeated sign-ins.',
          tags: ['Axios', 'JWT'],
        },
        {
          text: 'Optimized MongoDB queries and Express middleware, and enforced role-based access with JWT and RBAC.',
          tags: ['MongoDB', 'Express', 'JWT', 'RBAC'],
        },
      ],
    },
    {
      org: 'Elevate Labs',
      place: 'Remote',
      role: 'Cybersecurity Intern',
      dates: '05/2025 – 06/2025',
      track: 'sec',
      bullets: [
        {
          text: 'Mapped open ports with Nmap, traced suspicious traffic in Wireshark and wrote firewall rules to block unused ports.',
          tags: ['Wireshark', 'Network security'],
        },
        {
          text: 'Analyzed phishing emails and earned the Best Performer award.',
          bold: 'Best Performer',
          tags: ['Network security'],
        },
      ],
    },
  ],
  projects: [
    {
      name: 'MuleGraph AI',
      link: { label: 'github.com/ShanmukhaAditya1056/mulegraph', href: 'https://github.com/ShanmukhaAditya1056/mulegraph' },
      dates: '09/2026 – 12/2026',
      stack: 'React, Node.js, Express.js, FastAPI, PostgreSQL, Neo4j, Redis, Flutter, Docker',
      bullets: [
        {
          text: 'Built a money-mule investigation platform with web, Android and customer apps, and access control for 5 staff roles.',
          tags: ['React', 'Node.js', 'Express', 'RBAC', 'REST APIs'],
        },
        {
          text: 'Engineered a Redis Streams scoring pipeline: 6,001 load-test payments, 0 lost, 534 ms p95 payment-to-alert time.',
          bold: '6,001 load-test payments, 0 lost',
          tags: ['Node.js', 'Testing'],
        },
        {
          text: 'Trained a Random Forest that reached 93.7% precision and 84% recall on 7,000 held-out synthetic accounts.',
          bold: '93.7% precision',
          tags: [],
        },
        {
          text: 'Automated 270 tests across API, web, mobile, load and ML, with GitHub Actions running the suites.',
          bold: '270 tests',
          tags: ['Testing'],
        },
      ],
    },
    {
      name: 'DevTrack',
      link: { label: 'devtrack-ten-chi.vercel.app', href: 'https://devtrack-ten-chi.vercel.app' },
      dates: '10/2026 – 12/2026',
      stack: 'JavaScript, Vite, Tailwind CSS, Firebase, Node.js, Docker, GitHub Actions',
      bullets: [
        {
          text: 'Built and deployed a platform with 4 user roles that traces requirements to sprint tasks, test runs, bugs and releases.',
          tags: ['RBAC'],
        },
        {
          text: 'Set up a CI pipeline that runs 14 test suites, then builds the app and its Docker image.',
          bold: '14 test suites',
          tags: ['Testing', 'Docker', 'Git'],
        },
      ],
    },
    {
      name: 'Hybrid Cryptographic Framework',
      link: { label: 'GitHub', href: 'https://github.com/ShanmukhaAditya1056/Hybrid-Cryptographic-Framework' },
      dates: '09/2026',
      stack: 'MERN stack, Socket.IO, Web Crypto API',
      bullets: [
        {
          text: 'Developed end-to-end encrypted messaging with AES-256-GCM, RSA-OAEP and RSA-PSS signatures.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB'],
        },
        {
          text: 'Added replay detection and an attack simulator covering eavesdropping, tampering and replay.',
          tags: ['Network security'],
        },
      ],
    },
    {
      name: 'Multi-College Library Management System',
      dates: '01/2025 – 05/2025',
      stack: 'MERN stack, JWT',
      bullets: [
        {
          text: 'Developed a platform that automates library operations across colleges, with API routes secured by JWT and RBAC.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'JWT', 'RBAC'],
        },
        {
          text: 'Designed indexed database schemas for catalog, membership and loan queries.',
          tags: ['MongoDB'],
        },
      ],
    },
  ],
  certifications: [
    { text: 'Oracle Database SQL Certified Specialist', tags: ['SQL'] },
    { text: 'Full-Stack Web Development Professional Certificate', tags: ['React', 'Node.js', 'Express', 'MongoDB'] },
    { text: 'NPTEL Introduction to Internet of Things', tags: [] },
  ],
  languages: 'English (Proficient), Telugu (Native)',
  education: {
    school: 'SIMATS Engineering',
    place: 'Chennai, India',
    degree: 'B.E., Computer Science (Cybersecurity) | CGPA: 8.5/10',
    dates: '08/2023 – 05/2027',
  },
};
