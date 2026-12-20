import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { certifications, workExperience } from '../../client/src/data/experienceData.js';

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
});
