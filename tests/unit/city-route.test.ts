import { describe, expect, it } from 'vitest';
import {
  DRIVE_STOPS,
  KEYBOARD_PROGRESS_PER_SECOND,
  nearestStation,
  stationProgress,
} from '@features/city/route';

describe('city route', () => {
  it('lists the drive stops in order', () => {
    expect(DRIVE_STOPS.map((stop) => stop.label)).toEqual([
      'Kollex',
      'Lendis',
      'Bookingkit',
      'Parand',
      'Code Europe',
    ]);
    expect(stationProgress(0)).toBe(0);
    expect(stationProgress(DRIVE_STOPS.length - 1)).toBe(1);
  });

  it('snaps progress to the nearest stop', () => {
    expect(nearestStation(0)).toBe(0);
    expect(nearestStation(0.2)).toBe(1);
    expect(nearestStation(1)).toBe(4);
  });

  it('keeps keyboard driving several times faster than a slow crawl', () => {
    expect(KEYBOARD_PROGRESS_PER_SECOND).toBeGreaterThan(0.6);
  });
});
