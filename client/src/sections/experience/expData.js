/*
 * Content for the Experience receipt. Everything comes from data/experienceData.js; this file only gathers the
 * certificates in one place: the certifications list plus certificates attached to an internship (Elevate Labs).
 */
import { certifications, education, workExperience } from '../../data/experienceData.js';

export { certifications, education, workExperience };

/** The company name as people say it: "Srinidhi Innovative and Infosoft Pvt Ltd" → "Srinidhi". */
export const short = (company) => (company.startsWith('Srinidhi') ? 'Srinidhi' : company);

export const degree = education[0];

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const order = (s) => (s ? +s.split(' ')[1] * 12 + MON.indexOf(s.split(' ')[0]) : Infinity);

/**
 * Every certificate, oldest first (undated last). An internship's certificate is dated by the month the internship
 * ended, and keeps its award (`label`, e.g. "Best Performer") and the job it belongs to.
 */
export const CERTS = [
  ...certifications.map((c) => ({ ...c, when: c.issued ?? null })),
  ...workExperience
    .filter((j) => j.certificate)
    .map((j) => ({
      ...j.certificate,
      id: `${j.id}-certificate`,
      issuer: short(j.company),
      when: j.end,
      award: j.certificate.label,
      summary: `Internship certificate: ${j.role}, ${j.start} to ${j.end}.`,
      job: j.id,
    })),
].sort((a, b) => order(a.when) - order(b.when));
