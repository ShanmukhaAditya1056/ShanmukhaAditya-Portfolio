/**
 * Content for the "Experience & Credentials" section (#experience).
 * Edit here only — the section renders whatever is listed.
 */
export const workExperience = [
  {
    id: 'carecs-cybersecurity-intern',
    role: 'Cybersecurity Intern',
    company: 'CareCs',
    location: 'Hyderabad, India',
    start: 'Nov 2025',
    end: 'Jan 2026',
    highlights: [
      'Monitored enterprise network traffic and analyzed packet captures using Wireshark to identify anomalous outbound connections and protocol misconfigurations.',
      'Configured and hardened perimeter firewall rules and access control lists (ACLs) to reduce attack surface across internal subnets.',
      'Conducted systematic vulnerability audits and endpoint security assessments, documenting remediation playbooks for engineering teams.',
    ],
    stack: ['Network Traffic Analysis', 'Wireshark', 'Firewall Hardening', 'Vulnerability Auditing', 'Kali Linux'],
  },
  {
    id: 'srinidhi-fullstack-intern',
    role: 'Full-Stack Web Development Intern',
    company: 'Srinidhi Innovative and Infosoft Pvt Ltd',
    location: 'Bengaluru, India',
    start: 'Aug 2025',
    end: 'Nov 2025',
    highlights: [
      'Engineered responsive full-stack MERN applications and modular RESTful APIs serving production client workflows.',
      'Implemented JWT authentication architectures with Role-Based Access Control (RBAC) and automated Axios token-refresh interceptors to eliminate session drops.',
      'Optimized MongoDB queries, schema indexes, and Express middleware pipelines for low-latency data retrieval and strict payload validation.',
    ],
    stack: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'JWT & RBAC', 'Axios Interceptors', 'REST APIs'],
  },
  {
    id: 'elevate-labs-cybersecurity-intern',
    role: 'Cyber Security Intern',
    company: 'Elevate Labs',
    location: 'Remote',
    start: 'May 2025',
    end: 'Jun 2025',
    highlights: [
      'Ran Nmap scans to map open ports and running services on target hosts, flagging exposed services for hardening.',
      'Captured and analyzed network traffic in Wireshark to spot suspicious connections and unencrypted protocols.',
      'Analyzed phishing emails for spoofed senders, header anomalies and malicious links, and wrote firewall rules that block unused ports.',
    ],
    stack: ['Wireshark', 'Nmap', 'Phishing Analysis', 'Firewall Rules'],
    // completion certificate, shown on the mission card (optional on any job)
    certificate: {
      title: 'Elevate Labs Cyber Security Internship',
      label: 'Best Performer',
      file: '/certificates/elevate-labs-cyber-security.jpg',
      downloadName: 'Shanmukha-Aditya-Elevate-Labs-Internship-Certificate.jpg',
      image: '/certificates/elevate-labs-cyber-security.jpg',
      envelope: { from: 'Elevate Labs', dept: 'Internship Program', postmark: '28 JUN 2025', monogram: 'E', award: 'Best Performer' },
    },
  },
];

export const education = [
  {
    id: 'simats-be-cse',
    degree: 'B.E. in Computer Science and Engineering',
    specialization: 'Specialization in Cyber Security',
    institution: 'SIMATS Engineering (Saveetha Institute of Medical and Technical Sciences), Chennai',
    timeline: 'Expected Graduation 2027',
    focusAreas: ['Network Security', 'Cryptography', 'Database Management Systems', 'Full-Stack Software Engineering'],
  },
];

/**
 * Certificates: files live in client/public/certificates/. "Download" saves `file` as `downloadName`.
 * With an `image` and `envelope`, "View" opens the envelope viewer (components/certificates/CertificateViewer.jsx):
 * the certificate arrives in an envelope from `from`, postmarked `postmark` and sealed with `monogram`
 * (or the issuer's mark, when `logo` names one in CertificateViewer.jsx).
 * Without them, "View" opens the file in a new tab.
 */
export const certifications = [
  {
    id: 'oracle-sql',
    title: 'Oracle Database SQL Certified Specialist',
    issuer: 'Oracle',
    issued: 'Nov 2024',
    file: '/certificates/oracle-sql.pdf',
    downloadName: 'Shanmukha-Aditya-Oracle-SQL-Certificate.pdf',
    image: '/certificates/oracle-sql.jpg',
    envelope: { from: 'Oracle University', dept: 'Certification Program', postmark: '14 NOV 2024', monogram: 'O', logo: 'oracle' },
    summary: 'Query optimization, relational schema design, indexing, and ACID transaction control.',
    competencies: ['SQL', 'Query Optimization', 'Schema Design', 'Indexing', 'ACID Transactions'],
  },
  {
    id: 'fullstack-professional',
    title: 'Full-Stack Web Development Professional Certificate',
    issuer: 'Professional Certificate',
    file: '/certificates/full-stack-web-development.pdf',
    downloadName: 'Shanmukha-Aditya-Full-Stack-Certificate.pdf',
    summary: 'End-to-end MERN architecture, REST API security, and deployment workflows.',
    competencies: ['MERN Architecture', 'REST API Security', 'Deployment Workflows', 'CI/CD'],
  },
  {
    id: 'nptel-iot',
    title: 'NPTEL Introduction to Internet of Things',
    issuer: 'NPTEL',
    issued: 'Oct 2025',
    file: '/certificates/nptel-iot.jpg',
    downloadName: 'Shanmukha-Aditya-NPTEL-IoT-Certificate.jpg',
    image: '/certificates/nptel-iot.jpg',
    envelope: { from: 'NPTEL · IIT Kharagpur', dept: 'Online Certification', postmark: 'OCT 2025', monogram: 'N', logo: 'nptel' },
    summary: 'Embedded network protocols, sensor telemetry, and edge-to-cloud security architectures.',
    competencies: ['Embedded Protocols', 'Sensor Telemetry', 'Edge-to-Cloud Security', 'MQTT'],
  },
];

/** Filter toggle options shown at the top of the section. */
export const experienceFilters = [
  { id: 'all', label: 'All' },
  { id: 'work', label: 'Engineering & Internships' },
  { id: 'credentials', label: 'Certifications & Education' },
];
