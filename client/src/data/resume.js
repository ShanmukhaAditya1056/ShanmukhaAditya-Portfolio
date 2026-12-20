/**
 * On-site résumé (components/resume/ResumeViewer.jsx). Same content as public/resume.pdf, so when the CV
 * changes update both. Contact is email + LinkedIn only: no phone number or address on the site.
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
  'UI/UX',
];
/** Chips that lead in the Security view. */
export const SECURITY_CHIPS = ['Network security', 'Security audits', 'Wireshark', 'JWT', 'RBAC'];

export const resume = {
  name: 'Shanmukha Aditya M',
  summary:
    'Results-driven Full-Stack Software Developer specializing in the MERN stack (MongoDB, Express.js, React, Node.js) to build scalable, production-ready web applications. Proficient in architecting fortified RESTful APIs with JWT authentication and RBAC, optimizing database queries for high-performance data retrieval, and ensuring code reliability through rigorous Postman testing and Git-based version control.',
  skills: [
    {
      group: 'Languages',
      track: 'fs',
      items: [
        { label: 'JavaScript (ES6+)' },
        { label: 'TypeScript' },
        { label: 'Java' },
        { label: 'Python' },
        { label: 'HTML5' },
        { label: 'CSS3' },
        { label: 'SQL', tag: 'SQL' },
      ],
    },
    {
      group: 'Frontend',
      track: 'fs',
      items: [{ label: 'React.js', tag: 'React' }, { label: 'Bootstrap' }, { label: 'Material UI' }, { label: 'Axios', tag: 'Axios' }],
    },
    {
      group: 'Backend',
      track: 'fs',
      items: [
        { label: 'Node.js', tag: 'Node.js' },
        { label: 'Express.js', tag: 'Express' },
        { label: 'REST API Development', tag: 'REST APIs' },
      ],
    },
    {
      group: 'Auth / Security',
      track: 'sec',
      items: [
        { label: 'JWT Authentication', tag: 'JWT' },
        { label: 'Role-Based Access Control (RBAC)', tag: 'RBAC' },
        { label: 'Session Management' },
      ],
    },
    {
      group: 'Database',
      track: 'fs',
      items: [
        { label: 'MongoDB (CRUD operations, indexing strategy)', tag: 'MongoDB' },
        { label: 'SQL (Oracle DB)', tag: 'SQL' },
        { label: 'PostgreSQL', tag: 'SQL' },
      ],
    },
    {
      group: 'Tools & Practices',
      track: 'sec',
      items: [{ label: 'Git/GitHub', tag: 'Git' }, { label: 'Postman', tag: 'Postman' }, { label: 'Wireshark', tag: 'Wireshark' }],
    },
  ],
  experience: [
    {
      org: 'Srinidhi Innovative and Infosoft Pvt Ltd',
      place: 'Bengaluru, India',
      role: 'Full-Stack Web Development Intern',
      dates: '08/2025 – 11/2025',
      track: 'fs',
      bullets: [
        {
          text: 'Built a MERN-stack application by designing RESTful APIs for efficient CRUD operations; implemented server-side validation of request data.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs'],
        },
        {
          text: 'Architected an Axios HTTP client with automated JWT interceptors and silent token-refresh logic, keeping sessions alive without repeated sign-ins.',
          tags: ['Axios', 'JWT'],
        },
      ],
    },
    {
      org: 'CareCs',
      place: 'Hyderabad, India',
      role: 'Cybersecurity Intern',
      dates: '11/2025 – 01/2026',
      track: 'sec',
      bullets: [
        {
          text: 'Monitored real-time network traffic and managed firewall configurations, helping keep enterprise endpoints secure.',
          tags: ['Network security'],
        },
        {
          text: 'Conducted security audits and vulnerability assessments, identifying and remediating risks to reduce the attack surface.',
          tags: ['Security audits'],
        },
      ],
    },
    {
      org: 'Elevate Labs',
      place: 'Remote',
      role: 'Cyber Security Intern',
      dates: '05/2025 – 06/2025',
      track: 'sec',
      bullets: [
        {
          text: 'Ran Nmap scans and Wireshark captures to map open ports and spot suspicious traffic.',
          tags: ['Wireshark', 'Network security'],
        },
        {
          text: 'Analyzed phishing emails and wrote firewall rules; awarded Best Performer.',
          tags: ['Network security'],
        },
      ],
    },
  ],
  projects: [
    {
      name: 'MuleGraph AI',
      stack: 'React, TypeScript, Node.js, FastAPI, PostgreSQL, Neo4j, Flutter',
      bullets: [
        {
          text: 'Built a money-mule investigation platform: web console, Android app and customer reporting portal over an Express API with role-based access.',
          tags: ['React', 'Node.js', 'Express', 'RBAC', 'REST APIs'],
        },
        {
          text: 'Scored payments with explainable rules and a Random Forest served by FastAPI, trained and tested on synthetic data only.',
          tags: ['SQL'],
        },
      ],
    },
    {
      name: 'DevTrack',
      stack: 'JavaScript, Vite, Tailwind CSS, Firebase, Node.js, Docker',
      bullets: [
        {
          text: 'Built a software lifecycle workspace linking requirements, sprint tasks, test runs, bugs and releases in a traceability matrix, with four user roles.',
          tags: ['RBAC', 'Git'],
        },
      ],
    },
    {
      name: 'Library Management System',
      dates: '01/2025 – 05/2025',
      stack: 'React, Node.js, Express, MongoDB, JWT',
      bullets: [
        {
          text: 'Developed a centralized platform to automate multi-college library operations, streamlining administrative workflows across colleges.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB'],
        },
        {
          text: 'Designed MongoDB schemas with indexes for catalogue, membership and loan queries.',
          tags: ['MongoDB'],
        },
        {
          text: 'Secured backend endpoints using JWT authentication and RBAC, protecting sensitive user data across all API routes.',
          tags: ['JWT', 'RBAC', 'REST APIs'],
        },
      ],
    },
    {
      name: 'Portfolio Web Application',
      dates: '06/2025 – 08/2025',
      stack: 'React, CSS, JavaScript, Automated Pipelines',
      bullets: [
        {
          text: 'Deployed a responsive portfolio website showcasing technical projects.',
          tags: ['React', 'UI/UX'],
        },
        {
          text: 'Implemented a contact pipeline that validates visitor messages and emails them through a Node.js API.',
          tags: [],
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
    degree: 'B.E. in Computer Science (Cybersecurity)',
    dates: '08/2023 – 05/2027',
  },
};
