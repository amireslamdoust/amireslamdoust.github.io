import { describe, expect, it } from 'vitest';
import {
  ABOUT_PARAGRAPHS,
  CASE_STUDIES,
  CERTIFICATION,
  CV_SUMMARY,
  EDUCATION,
  EXPERIENCE,
  HIGHLIGHTS,
  LANGUAGES,
  OPEN_SOURCE,
  SELECTED_PROJECTS,
  SKILLS,
  SPEAKING,
} from '@content/site-content';
import { AMIR_IDENTITY } from '@domain/models/identity';

function monthIndex(label: string): number {
  const [month, year] = label.split('/');
  return Number(year) * 12 + Number(month);
}

describe('site content', () => {
  it('keeps required sections non-empty', () => {
    expect(AMIR_IDENTITY.fullName.length).toBeGreaterThan(0);
    expect(AMIR_IDENTITY.roleLine.length).toBeGreaterThan(0);
    expect(CV_SUMMARY.length).toBeGreaterThan(0);
    expect(ABOUT_PARAGRAPHS.length).toBeGreaterThan(0);
    expect(EXPERIENCE.length).toBeGreaterThan(0);
    expect(SKILLS.length).toBeGreaterThan(0);
    expect(CASE_STUDIES.length).toBeGreaterThan(0);
    expect(SELECTED_PROJECTS.length).toBeGreaterThan(0);
    expect(HIGHLIGHTS.length).toBeGreaterThan(0);
    expect(LANGUAGES.length).toBeGreaterThan(0);
    expect(EDUCATION.degree.length).toBeGreaterThan(0);
    expect(SPEAKING.title.length).toBeGreaterThan(0);
    expect(CERTIFICATION.name.length).toBeGreaterThan(0);

    for (const role of EXPERIENCE) {
      expect(role.title.length).toBeGreaterThan(0);
      expect(role.employer.length).toBeGreaterThan(0);
      expect(role.bullets.length).toBeGreaterThan(0);
    }

    for (const group of SKILLS) {
      expect(group.label.length).toBeGreaterThan(0);
      expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it('keeps case study slugs unique and aligned with selected projects', () => {
    const slugs = CASE_STUDIES.map((study) => study.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toEqual([
      'shared-frontend-platform',
      'real-time-platform',
      'ticketing-platform',
    ]);

    for (const project of SELECTED_PROJECTS) {
      expect(slugs).toContain(project.caseStudySlug);
    }
  });

  it('uses https for external links', () => {
    for (const href of [
      AMIR_IDENTITY.contact.linkedIn,
      AMIR_IDENTITY.contact.github,
      AMIR_IDENTITY.contact.website,
      OPEN_SOURCE.href,
    ]) {
      expect(href.startsWith('https://')).toBe(true);
    }
  });

  it('lists experience in reverse chronological order', () => {
    const starts = EXPERIENCE.map((role) => monthIndex(role.startLabel));
    for (let index = 1; index < starts.length; index += 1) {
      expect(starts[index - 1]).toBeGreaterThanOrEqual(starts[index] ?? 0);
    }
  });

  it('keeps language scores between 1 and 5', () => {
    for (const language of LANGUAGES) {
      expect(language.score).toBeGreaterThanOrEqual(1);
      expect(language.score).toBeLessThanOrEqual(5);
    }
  });
});
