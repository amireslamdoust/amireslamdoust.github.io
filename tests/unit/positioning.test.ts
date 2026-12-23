import { describe, expect, it } from 'vitest';
import {
  ABOUT_PARAGRAPHS,
  CASE_STUDIES,
  CERTIFICATION,
  CV_SUMMARY,
  EDUCATION,
  EXPERIENCE,
  HIGHLIGHTS,
  KOLLEX_TITLE_LINE,
  OPEN_SOURCE,
  POSITIONING,
  SELECTED_PROJECTS,
  SKILLS,
} from '@content/site-content';
import { AMIR_IDENTITY } from '@domain/models/identity';
import { assertPublicSafeCopy } from '@domain/policies/forbidden-content';

function collect(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(collect).join('\n');
  if (value && typeof value === 'object') {
    return Object.values(value).map(collect).join('\n');
  }
  return '';
}

const publicCopy = collect({
  AMIR_IDENTITY,
  ABOUT_PARAGRAPHS,
  CASE_STUDIES,
  CERTIFICATION,
  CV_SUMMARY,
  EDUCATION,
  EXPERIENCE,
  HIGHLIGHTS,
  KOLLEX_TITLE_LINE,
  OPEN_SOURCE,
  POSITIONING,
  SELECTED_PROJECTS,
  SKILLS,
});

describe('lead positioning copy', () => {
  it('stays free of forbidden public claims', () => {
    expect(() => assertPublicSafeCopy(publicCopy, 'site content')).not.toThrow();
    expect(publicCopy.toLowerCase()).not.toMatch(/residence permit|\bvisa\b|\bswift\b/);
    expect(publicCopy).not.toMatch(/Engineering Manager at/i);
    expect(EDUCATION.degree.startsWith('Bachelor of Science (BSc)')).toBe(true);
  });

  it('positions lead scope without changing the Kollex title', () => {
    expect(AMIR_IDENTITY.fullName).toBe('Amir ES');
    expect(AMIR_IDENTITY.roleLine).toContain('Tech Lead');
    expect(AMIR_IDENTITY.roleLine).toContain('TypeScript, React, Node.js');
    expect(AMIR_IDENTITY.experienceYearsLabel).toBe('~12 years');
    expect(KOLLEX_TITLE_LINE).toContain('Senior Frontend Engineer (Frontend Tech Lead)');
    expect(EXPERIENCE.find((role) => role.id === 'kollex')?.title).toBe(
      'Senior Frontend Engineer (Frontend Tech Lead)',
    );
    expect(publicCopy).not.toMatch(/\+49/);
    expect(publicCopy).not.toMatch(/Engineering Manager at/i);
    expect(publicCopy).not.toMatch(/It is not an Engineering Manager title/);
  });

  it('publishes the verified Kollex facts from the CV', () => {
    const kollex = EXPERIENCE.find((role) => role.id === 'kollex');
    const kollexCopy = collect({
      bullets: kollex?.bullets,
      highlights: HIGHLIGHTS,
      study: CASE_STUDIES[0],
    });
    for (const fact of [
      '1:1s',
      'onboarding and training',
      'interviewing frontend hires',
      '~5 engineering teams',
      '155 to 6',
      'Node 24',
      'Arvato/PayPal',
      'Mollie',
      'Datadog RUM',
      'D2B',
      'PR #5366',
    ]) {
      expect(kollexCopy).toContain(fact);
    }
    expect(CV_SUMMARY.startsWith(
      'Hands-on Tech Lead and Software Engineer who leads people, sets technical direction, and ships production systems across web, backend, and mobile, with ~12 years of engineering experience.',
    )).toBe(true);
    expect(ABOUT_PARAGRAPHS[0]).toBe(
      'I am a hands-on Tech Lead and Software Engineer. I lead people, set technical direction, and ship production systems across web, backend, and mobile, with ~12 years of engineering experience.',
    );
    expect(CV_SUMMARY).not.toMatch(/12 years of experience leading people/);
    expect(ABOUT_PARAGRAPHS.join(' ')).not.toMatch(/12 years of experience leading people/);
    expect(CV_SUMMARY).toContain('~5 teams');
    expect(CV_SUMMARY).toContain('5–8 engineers');
    expect(kollex?.bullets.join(' ')).toContain('5,000+');
    expect(SKILLS[0]?.label).toBe('Leadership');
  });

  it('uses the updated Parand team size and LAITEC facts', () => {
    const parand = EXPERIENCE.find((role) => role.id === 'parand');
    const laitec = EXPERIENCE.find((role) => role.id === 'laitec');
    expect(parand?.title).toBe('Team Lead (5–8 engineers)');
    expect(parand?.bullets.join(' ')).toContain('5–8 engineers');
    expect(parand?.bullets.join(' ')).not.toContain('4–5');
    expect(laitec?.bullets.join(' ')).toContain('15,000+ students');
    expect(laitec?.employer).toBe('Sharif University of Technology (LAITEC)');
  });

  it('keeps case studies on the approved set', () => {
    expect(CASE_STUDIES.map((study) => study.slug)).toEqual([
      'shared-frontend-platform',
      'real-time-platform',
      'ticketing-platform',
    ]);
    expect(publicCopy.toLowerCase()).not.toMatch(
      /\bstartup\b|\bfounder\b|\bside project\b|\bsolo\b|saas products i shipped|ai-agent|mcp servers/,
    );
    expect(OPEN_SOURCE.href).toBe(
      'https://github.com/DataDog/browser-sdk/pull/5366',
    );
  });
});
