import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { certifications, workExperience } from '../../client/src/data/experienceData.js';
import { CASE_STUDIES } from '../../client/src/data/caseStudies.js';
import { projectArchitecture } from '../../client/src/data/projectArchitectureData.js';
import { resume } from '../../client/src/data/resume.js';

const publicFile = (path) => new URL(`../../client/public${path}`, import.meta.url);
const certificates = [...certifications, ...workExperience.flatMap((j) => (j.certificate ? [j.certificate] : []))];

describe('portfolio data', () => {
  it('only links certificate files that exist', () => {
    for (const c of certificates) {
      for (const path of [c.file, c.image].filter(Boolean)) expect(existsSync(publicFile(path)), path).toBe(true);
    }
  });
  it('gives every project a unique id', () => {
    const projects = JSON.parse(readFileSync(new URL('../../shared/projects.json', import.meta.url)));
    expect(new Set(projects.map((p) => p.id)).size).toBe(projects.length);
  });

  it('gives every case study a project, an architecture entry, a share card and a rewrite', () => {
    const ids = JSON.parse(readFileSync(new URL('../../shared/projects.json', import.meta.url))).map((p) => p.id);
    const rewrites = ['../../vercel.json', '../../client/vercel.json'].map((f) =>
      JSON.parse(readFileSync(new URL(f, import.meta.url))).rewrites.map((r) => r.source)
    );
    for (const [slug, study] of Object.entries(CASE_STUDIES)) {
      expect(ids, slug).toContain(study.projectId);
      expect(projectArchitecture[study.projectId]?.decisions[study.decisionIndex], slug).toBeTruthy();
      expect(existsSync(publicFile(`/og/${slug}.png`)), slug).toBe(true);
      for (const sources of rewrites) expect(sources).toContain(`/projects/${slug}`);
    }
  });

  it('keeps unverified figures and personal details out of the résumé', () => {
    // Measured in the MuleGraph repository (ml/models/model_info.json).
    const text = JSON.stringify(resume).replace('93.7% precision and 84% recall', '');
    expect(text).not.toMatch(/\d+\s?%|\b\d+\+|\b\d{3}\s+(active\s+)?users\b/);
    expect(text).not.toMatch(/\+91|\b\d{10}\b/);
  });
});
