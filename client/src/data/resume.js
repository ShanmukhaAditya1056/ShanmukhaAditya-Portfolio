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
          text: 'Built a MERN-stack application by designing RESTful APIs for efficient CRUD operations; implemented robust server-side validation that improved data processing speeds by 30% and reduced average API response time by 25%.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB', 'REST APIs'],
        },
        {
          text: 'Architected an Axios HTTP client with automated JWT interceptors and silent token-refresh logic, decreasing session drops by 20% and improving application stability for approximately 150 active users.',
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
          text: 'Monitored real-time network traffic and managed firewall configurations, securing 200+ enterprise endpoints and maintaining 99.9% network uptime across the organization.',
          tags: ['Network security'],
        },
        {
          text: 'Conducted 15+ security audits and vulnerability assessments, identifying and remediating 10+ critical risks to reduce the overall attack surface by an estimated 40%.',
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
      name: 'Library Management System',
      dates: '01/2025 – 05/2025',
      stack: 'React, Node.js, Express, MongoDB, JWT',
      bullets: [
        {
          text: 'Developed a centralized platform to automate multi-college library operations, streamlining administrative workflows and reducing manual overhead for 5+ institutions.',
          tags: ['React', 'Node.js', 'Express', 'MongoDB'],
        },
        {
          text: 'Designed optimized MongoDB schemas with strategic indexing, cutting average query retrieval time by 40%.',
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
          text: 'Deployed a fully responsive portfolio website showcasing technical projects with an optimized UI/UX, achieving a 95+ Lighthouse performance score.',
          tags: ['React', 'UI/UX'],
        },
        {
          text: 'Implemented an event-driven contact pipeline to reliably capture visitor messages, reducing manual follow-up response time by 50%.',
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
