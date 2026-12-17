import { describe, expect, it } from 'vitest';
import {
  DRIVE_STOPS,
  KEYBOARD_PROGRESS_PER_SECOND,
  nearestStation,
  progressAlongSections,
  stationProgress,
} from '@features/city/route';

describe('city route', () => {
  it('maps the page sections onto the road', () => {
    expect(DRIVE_STOPS.map((stop) => stop.pill)).toEqual([
      '/start',
      '/kollex',
      '/work',
      '/career',
      '/skills',
      '/contact',
    ]);
    expect(stationProgress(0)).toBe(0);
    expect(stationProgress(5)).toBe(1);
  });

  it('follows scroll between section starts', () => {
    expect(progressAlongSections(0, [0, 100, 200], 300)).toBe(0);
    expect(progressAlongSections(150, [0, 100, 200], 300)).toBeCloseTo(0.75);
    expect(nearestStation(1, 6)).toBe(5);
  });

  it('keeps keyboard driving brisk', () => {
    expect(KEYBOARD_PROGRESS_PER_SECOND).toBeGreaterThan(0.6);
  });
});
