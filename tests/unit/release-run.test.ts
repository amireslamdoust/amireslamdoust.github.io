import { describe, expect, it } from 'vitest';
import { createShip, resetRun, startRun, step, togglePause } from '@features/release-run/engine';

describe('release run', () => {
  it('scores a caught release and raises the combo', () => {
    const started = startRun(createShip(400, 300, 0));
    const overlapping = {
      ...started,
      spawnIn: 5,
      items: [
        {
          id: 1,
          kind: 'release' as const,
          x: started.shipX,
          y: started.shipY,
          radius: 8,
          vy: 0,
        },
      ],
    };
    const result = step(overlapping, { dt: 0.016, move: 0, pointerX: null }, () => 0);
    expect(result.events.some((event) => event.type === 'catch')).toBe(true);
    expect(result.state.score).toBe(10);
    expect(result.state.combo).toBe(1);
    expect(result.state.lives).toBe(3);
  });

  it('loses a life and the combo when an incident hits', () => {
    const started = startRun(createShip(400, 300, 4));
    const overlapping = {
      ...started,
      combo: 3,
      spawnIn: 5,
      items: [
        {
          id: 1,
          kind: 'incident' as const,
          x: started.shipX,
          y: started.shipY,
          radius: 8,
          vy: 0,
        },
      ],
    };
    const result = step(overlapping, { dt: 0.016, move: 0, pointerX: null }, () => 0);
    expect(result.state.lives).toBe(2);
    expect(result.state.combo).toBe(0);
    expect(result.state.phase).toBe('running');
  });

  it('ends the run and keeps the best score', () => {
    const started = startRun(createShip(400, 300, 15));
    const lastLife = {
      ...started,
      lives: 1,
      score: 40,
      spawnIn: 5,
      items: [
        {
          id: 1,
          kind: 'incident' as const,
          x: started.shipX,
          y: started.shipY,
          radius: 8,
          vy: 0,
        },
      ],
    };
    const result = step(lastLife, { dt: 0.016, move: 0, pointerX: null }, () => 0);
    expect(result.state.phase).toBe('over');
    expect(result.state.best).toBe(40);
    const reset = resetRun(result.state);
    expect(reset.phase).toBe('idle');
    expect(reset.best).toBe(40);
    expect(reset.score).toBe(0);
  });

  it('does not simulate while paused', () => {
    const paused = togglePause(startRun(createShip(320, 240, 0)));
    const result = step(paused, { dt: 0.5, move: 1, pointerX: null }, () => 0.99);
    expect(result.state.elapsed).toBe(0);
    expect(result.events).toEqual([]);
  });
});
