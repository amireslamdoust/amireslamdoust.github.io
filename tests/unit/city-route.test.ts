import { describe, expect, it } from 'vitest';
import {
  DISTRICTS,
  districtFromHash,
  nearestStation,
  progressFromScroll,
  stationProgress,
} from '@features/city/route';

describe('city route', () => {
  it('spaces six districts from start to contact', () => {
    expect(DISTRICTS).toHaveLength(6);
    expect(stationProgress(0)).toBe(0);
    expect(stationProgress(DISTRICTS.length - 1)).toBe(1);
    expect(stationProgress(1)).toBeCloseTo(0.2);
  });

  it('snaps scroll progress to the nearest station', () => {
    expect(nearestStation(0.12)).toBe(1);
    expect(nearestStation(0.04)).toBe(0);
    expect(nearestStation(1)).toBe(5);
    expect(progressFromScroll(250, 1000)).toBe(0.25);
    expect(progressFromScroll(0, 0)).toBe(0);
  });

  it('maps in-page hashes onto districts', () => {
    expect(districtFromHash('#about')).toBe('hero');
    expect(districtFromHash('work')).toBe('work');
    expect(districtFromHash('#experience')).toBe('experience');
    expect(districtFromHash('#missing')).toBeUndefined();
  });
});
