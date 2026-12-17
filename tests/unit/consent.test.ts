import { describe, expect, it } from 'vitest';
import { loadGoogleAnalytics, readConsent, shouldShowBanner } from '@features/analytics/consent';

describe('analytics consent', () => {
  it('shows the banner only when an id exists and no choice is stored', () => {
    expect(shouldShowBanner(undefined, null)).toBe(false);
    expect(shouldShowBanner('G-TEST', null)).toBe(true);
    expect(shouldShowBanner('G-TEST', 'declined')).toBe(false);
    expect(shouldShowBanner('G-TEST', 'accepted')).toBe(false);
  });

  it('reads only the two stored choices', () => {
    expect(readConsent({ getItem: () => 'accepted' })).toBe('accepted');
    expect(readConsent({ getItem: () => 'nope' })).toBeNull();
  });

  it('injects gtag only when asked, and only once', () => {
    const scripts: { src: string }[] = [];
    const documentRef = {
      head: { append: (script: { src: string }) => scripts.push(script) },
      querySelector: () => (scripts.length ? scripts[0] : null),
      createElement: () => ({ async: false, src: '', dataset: {} as { ga?: string } }),
      defaultView: { dataLayer: [] as unknown[], gtag: undefined as unknown },
    };
    loadGoogleAnalytics('G-TEST', documentRef as unknown as Document);
    loadGoogleAnalytics('G-TEST', documentRef as unknown as Document);
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.src).toContain('googletagmanager.com/gtag/js?id=G-TEST');
  });
});
