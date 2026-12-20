# Portfolio audit report

Branch `audit/production-readiness`. Nothing has been pushed or deployed.

## Progress checklist

- [x] Phase 0: baseline (build, `npm audit`, Lighthouse, screenshots, test tooling, crash reproduced)
- [x] Phase 1: crashes (navigation crash, error boundaries, WebGL fallbacks)
- [x] Phase 2: security and contact form
- [x] Phase 3: intro, navigation, receipt, projects, shortcuts, hero overlap, mascot
- [x] Phase 4: data and content checked against the project repositories
- [x] Phase 5: 13 screen sizes, axe on both themes, dialog focus
- [ ] Phase 6: performance and SEO
- [ ] Phase 7: lint, CI, full cross-browser run, final report

## Content corrections (phase 4)

Each project claim was compared with the project's own repository. These statements were published and are not supported by the code:

| Project | Published claim | What the repository shows |
| --- | --- | --- |
| MuleGraph AI | Tamper-evident, SHA-256 hash-chained audit log, with a code excerpt | Listed in its README as planned and not built |
| MuleGraph AI | Device fingerprinting, MongoDB `$graphLookup`, JWT, MERN | TypeScript, Express, PostgreSQL, Neo4j, Firebase; no device signal |
| DevTrack | React, Prisma writes validated with Zod in a transaction, with a code excerpt | Plain JavaScript; LocalStorage and Firestore; Prisma schema only |
| CyberGuard AI | Multi-hop redirect resolver, SSRF guard, Safe Browsing hash prefixes, Socket.io console, with a code excerpt | None of these exist; Safe Browsing is an optional source with an empty key |
| Library system | MongoDB transactions; refresh token in an httpOnly cookie; 40% faster queries; 5+ institutions | Its README says transactions are deliberately not used; the token is sent in the request body; no measurement |

All four case studies, their architecture dialogs, the share cards and the matching skill, preview and search text were rewritten from the real code. The Hybrid Cryptographic Framework entry checked out and is unchanged.

Other changes: Bookflix added with its own case study ("Recomendation System" came from a misspelled GitHub topic); unverifiable résumé figures removed; `resume.pdf` regenerated from the site data without phone or town (`node scripts/resume-pdf.mjs`); share cards generated from the data (`node scripts/og-cards.mjs`); DevTrack card shows the dashboard with sample data; internship certificate listed apart from professional certifications; the phone chat now says it is an automated assistant.

## To confirm

- CGPA 8.5, graduation May 2027, and all internship dates.
- Library system: the résumé dates it January to May 2025, but the repositories start in October 2025 and belong to the `srinidhi-intern` organisation with several authors. Confirm the dates and your share of the work.
- Skill levels on the workshop wall: dashed tags mean "used in my projects" or "learning". The split is a judgement from your repositories.
- DevTrack's README offers one-click demo logins that the live demo no longer has.
- Bookflix's GitHub topic `recomendation-system` is still misspelled on GitHub.
- The Render API serves `shared/projects.json` too. Redeploy it together with the site, or visitors will see the old project text.
