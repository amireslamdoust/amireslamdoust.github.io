import { describe, expect, it } from 'vitest';
import {
  GANTRY_CLEARANCE,
  TRACK_SAMPLES,
  corridorIntrusions,
  frameAt,
  layoutGantryPillars,
  layoutObstacles,
  pillarsInsideGantryLine,
  sampleTrack,
} from '@features/city/clearance';

describe('road clearance', () => {
  it('keeps every prop outside the racing corridor', () => {
    const samples = sampleTrack(TRACK_SAMPLES);
    expect(samples.length).toBeGreaterThanOrEqual(200);
    const obstacles = layoutObstacles(samples);
    expect(corridorIntrusions(obstacles, samples)).toEqual([]);
  });

  it('stands gantry pillars outside the kerb line and parks the finish at t = 1', () => {
    const samples = sampleTrack();
    const pillars = layoutGantryPillars();
    expect(pillarsInsideGantryLine(pillars, samples)).toEqual([]);
    const finish = pillars.filter((pillar) => pillar.t === 1);
    expect(finish).toHaveLength(2);
    const end = frameAt(1);
    for (const pillar of finish) {
      const along = (pillar.x - end.x) * end.tx + (pillar.z - end.z) * end.tz;
      const across = Math.abs((pillar.x - end.x) * end.rx + (pillar.z - end.z) * end.rz);
      expect(Math.abs(along)).toBeLessThan(0.05);
      expect(across).toBeGreaterThanOrEqual(GANTRY_CLEARANCE);
    }
  });
});