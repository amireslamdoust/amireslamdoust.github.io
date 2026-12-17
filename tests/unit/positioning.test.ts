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
  POSITIONING,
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
  POSITIONING,
});

describe('lead positioning copy', () => {
  it('stays free of forbidden public claims', () => {
    expect(() => assertPublicSafeCopy(publicCopy, 'site content')).not.toThrow();
    expect(publicCopy.toLowerCase()).not.toMatch(/residence permit|\bvisa\b|\bswift\b/);
    expect(publicCopy).not.toMatch(/Engineering Manager at/i);
    expect(EDUCATION.degree.startsWith('BSc')).toBe(true);
  });

  it('positions lead scope without changing the Kollex title', () => {
    expect(AMIR_IDENTITY.roleLine).toContain('Tech Lead');
    expect(AMIR_IDENTITY.roleLine).toContain('TypeScript, React, Node.js');
    expect(AMIR_IDENTITY.experienceYearsLabel).toBe('12 years');
    expect(KOLLEX_TITLE_LINE).toContain('Senior Frontend Engineer');
    expect(KOLLEX_TITLE_LINE).toContain('Frontend Tech Lead');
    expect(EXPERIENCE.find((role) => role.id === 'kollex')?.title).toBe(
      'Senior Frontend Engineer',
    );
    expect(publicCopy).not.toMatch(/\+49/);
    expect(publicCopy).not.toMatch(/Engineering Manager at/i);
  });

  it('publishes the verified 2026 Kollex facts', () => {
    const kollex = EXPERIENCE.find((role) => role.id === 'kollex');
    const kollexCopy = collect({
      bullets: kollex?.bullets,
      highlights: HIGHLIGHTS,
      study: CASE_STUDIES[0],
    });
    for (const fact of [
      '66 legacy endpoints',
      '155 to 6',
      'Node 24',
      '4.3',
      'Arvato (PayPal)',
      'Mollie',
      'Datadog RUM',
      'React Native and Expo',
      'D2B',
    ]) {
      expect(kollexCopy).toContain(fact);
    }
    expect(KOLLEX_TITLE_LINE).toContain('Senior Frontend Engineer');
    expect(CV_SUMMARY).toContain('D2B checkout');
    expect(CV_SUMMARY).toContain('5–8 engineers');
    expect(kollex?.bullets.join(' ')).toContain('5,000+');
  });

  it('uses the updated Parand team size and leaves LAITEC alone', () => {
    const parand = EXPERIENCE.find((role) => role.id === 'parand');
    const laitec = EXPERIENCE.find((role) => role.id === 'laitec');
    expect(parand?.bullets.join(' ')).toContain('5–8 engineers');
    expect(parand?.bullets.join(' ')).not.toContain('4–5');
    expect(laitec?.bullets).toEqual([
      'Turned an offline registration system into an online platform; introduced PHPUnit, phpmd and CI/CD.',
    ]);
    expect(laitec?.employer).toBe('Sharif University of Technology (LAITEC)');
  });
});
