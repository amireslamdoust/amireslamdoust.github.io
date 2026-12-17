import { useEffect, useRef, useState } from 'react';
import { mountCity, type CityScene } from './create-city';
import {
  DRIVE_STOPS,
  KEYBOARD_PROGRESS_PER_SECOND,
  clamp01,
  nearestStation,
  stationProgress,
} from './route';

function readScheme(): 'light' | 'dark' {
  return document.documentElement.dataset.colorScheme === 'light' ? 'light' : 'dark';
}

export function CityJourney() {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const velocityRef = useRef(0);
  const driveRef = useRef(0);
  const boostRef = useRef(false);
  const steerRef = useRef(0);
  const [stop, setStop] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const current = DRIVE_STOPS[stop] ?? DRIVE_STOPS[0];

  useEffect(() => {
    const host = hostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'city-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);

    const city: CityScene | null = mountCity(canvas);
    if (!city) {
      host.replaceChildren();
      return;
    }
    city.setScheme(readScheme());

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = performance.now();
    let disposed = false;
    let pointer: { y: number; progress: number } | null = null;

    const resize = () => {
      const width = host.clientWidth || 640;
      const height = host.clientHeight || 420;
      city.resize(width, height);
    };
    resize();

    const jumpTo = (index: number) => {
      progressRef.current = stationProgress(index, DRIVE_STOPS.length);
      velocityRef.current = 0;
      setStop(index);
    };

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const drive = driveRef.current;
      const target = drive * (boostRef.current ? KEYBOARD_PROGRESS_PER_SECOND * 1.45 : KEYBOARD_PROGRESS_PER_SECOND);
      const follow = drive === 0 ? 7 : 12;
      velocityRef.current += (target - velocityRef.current) * Math.min(1, dt * follow);
      if (Math.abs(velocityRef.current) < 0.0001) velocityRef.current = 0;
      progressRef.current = clamp01(progressRef.current + velocityRef.current * dt);
      steerRef.current += ((drive === 0 ? 0 : Math.sign(drive) * 0.35) - steerRef.current) * Math.min(1, dt * 6);
      city.update(progressRef.current, steerRef.current, boostRef.current, reduced ? 0 : dt);
      const index = nearestStation(progressRef.current, DRIVE_STOPS.length);
      setStop((previous) => (previous === index ? previous : index));
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      progressRef.current = clamp01(progressRef.current + event.deltaY * 0.00042);
      velocityRef.current = 0;
    };
    const onPointerDown = (event: PointerEvent) => {
      stage.focus();
      pointer = { y: event.clientY, progress: progressRef.current };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pointer) return;
      progressRef.current = clamp01(pointer.progress - (event.clientY - pointer.y) * 0.0014);
      velocityRef.current = 0;
    };
    const onPointerUp = () => {
      pointer = null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.activeElement !== stage) return;
      const key = event.key;
      if (key === ' ' || key === 'Spacebar') {
        boostRef.current = true;
        event.preventDefault();
        return;
      }
      let next = 0;
      if (key === 'ArrowUp' || key === 'ArrowRight' || key === 'w' || key === 'W' || key === 'd' || key === 'D') next = 1;
      if (key === 'ArrowDown' || key === 'ArrowLeft' || key === 's' || key === 'S' || key === 'a' || key === 'A') next = -1;
      if (next !== 0) {
        driveRef.current = next;
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Spacebar') boostRef.current = false;
      const key = event.key;
      if (
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === 'w' ||
        key === 'W' ||
        key === 'a' ||
        key === 'A' ||
        key === 's' ||
        key === 'S' ||
        key === 'd' ||
        key === 'D'
      ) {
        driveRef.current = 0;
      }
    };
    const onFullscreen = () => setFullscreen(document.fullscreenElement === stage);
    const observer = new MutationObserver(() => city.setScheme(readScheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-scheme'] });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    host.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('fullscreenchange', onFullscreen);

    const buttons = stage.querySelectorAll<HTMLButtonElement>('[data-stop]');
    const onStop = (event: Event) => {
      const button = event.currentTarget as HTMLButtonElement;
      const index = DRIVE_STOPS.findIndex((item) => item.id === button.dataset.stop);
      if (index >= 0) jumpTo(index);
    };
    buttons.forEach((button) => button.addEventListener('click', onStop));

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('fullscreenchange', onFullscreen);
      buttons.forEach((button) => button.removeEventListener('click', onStop));
      city.dispose();
      canvas.remove();
    };
  }, []);

  const nudge = (direction: number) => {
    const index = Math.min(DRIVE_STOPS.length - 1, Math.max(0, nearestStation(progressRef.current) + direction));
    progressRef.current = stationProgress(index);
    velocityRef.current = 0;
    setStop(index);
    stageRef.current?.focus();
  };

  return (
    <section id="drive" className="section drive" aria-labelledby="drive-title">
      <div className="container">
        <p className="section__eyebrow">Interactive</p>
        <h2 id="drive-title" className="section__title">3D city drive</h2>
        <p className="section__lead">
          A low-poly drive past a few stops. Scroll or drag inside the frame. Arrow keys and WASD work when the frame is focused.
        </p>
        <div
          ref={stageRef}
          className="drive-stage"
          tabIndex={0}
          aria-label="3D city drive"
        >
          <div ref={hostRef} className="drive-stage__view" />
          <div className="drive-card">
            <p className="section__eyebrow">{current.place}</p>
            <h3>{current.label}</h3>
            <p>{current.detail}</p>
          </div>
          <div className="drive-toolbar">
            <button type="button" className="drive-arrow" aria-label="Previous stop" onClick={() => nudge(-1)}>
              ←
            </button>
            {DRIVE_STOPS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                data-stop={item.id}
                aria-current={index === stop ? 'true' : 'false'}
              >
                {item.label}
              </button>
            ))}
            <button type="button" className="drive-arrow" aria-label="Next stop" onClick={() => nudge(1)}>
              →
            </button>
            <button
              type="button"
              onClick={() => {
                const stage = stageRef.current;
                if (!stage) return;
                if (document.fullscreenElement === stage) void document.exitFullscreen();
                else void stage.requestFullscreen();
              }}
            >
              {fullscreen ? 'Exit' : 'Fullscreen'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
