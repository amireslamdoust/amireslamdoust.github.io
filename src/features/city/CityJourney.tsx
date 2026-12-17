import { useEffect, useRef, useState } from 'react';
import { getThemeFacade } from '@features/theme/create-theme-facade';
import { mountCity, type CityScene } from './create-city';
import {
  DRIVE_STOPS,
  KEYBOARD_PROGRESS_PER_SECOND,
  nearestStation,
  progressAlongSections,
} from './route';

function readScheme(): 'light' | 'dark' {
  return document.documentElement.dataset.colorScheme === 'light' ? 'light' : 'dark';
}

function sectionStarts(): number[] {
  return DRIVE_STOPS.map((stop) => document.getElementById(stop.anchor)?.offsetTop ?? 0);
}

export function CityJourney() {
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const carRef = useRef<HTMLSpanElement>(null);
  const driveRef = useRef(0);
  const velocityRef = useRef(0);
  const boostRef = useRef(false);
  const [stop, setStop] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [scheme, setScheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const host = hostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    let city: CityScene | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let frame = 0;
    let last = performance.now();
    let disposed = false;

    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const paint = (progress: number) => {
      const index = nearestStation(progress, DRIVE_STOPS.length);
      setStop((previous) => (previous === index ? previous : index));
      if (carRef.current) carRef.current.style.left = `${progress * 86}%`;
      document.querySelectorAll<HTMLElement>('[data-section-link]').forEach((link) => {
        link.setAttribute('aria-current', link.dataset.sectionLink === DRIVE_STOPS[index]?.id ? 'true' : 'false');
      });
    };

    const mount = () => {
      if (!desktopQuery.matches || city) return;
      canvas = document.createElement('canvas');
      canvas.className = 'city-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      host.append(canvas);
      city = mountCity(canvas);
      if (!city) {
        canvas.remove();
        canvas = null;
        return;
      }
      city.setScheme(readScheme());
      const width = host.clientWidth || stage.clientWidth;
      const height = host.clientHeight || stage.clientHeight;
      city.resize(width, height);
    };

    const unmount = () => {
      city?.dispose();
      city = null;
      canvas?.remove();
      canvas = null;
    };

    mount();
    setScheme(readScheme());

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const drive = driveRef.current;
      const cap = maxScroll();
      const target = drive * KEYBOARD_PROGRESS_PER_SECOND * (boostRef.current ? 1.45 : 1) * cap;
      const follow = drive === 0 ? 8 : 14;
      velocityRef.current += (target - velocityRef.current) * Math.min(1, dt * follow);
      if (Math.abs(velocityRef.current) < 0.4) velocityRef.current = 0;
      if (drive !== 0 || velocityRef.current !== 0) {
        const next = Math.min(cap, Math.max(0, window.scrollY + velocityRef.current * dt));
        window.scrollTo(0, next);
      }
      const progress = progressAlongSections(window.scrollY, sectionStarts(), cap);
      city?.update(progress, drive === 0 ? 0 : Math.sign(drive) * 0.45, boostRef.current, reduced ? 0 : dt);
      paint(progress);
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      if (!desktopQuery.matches) return;
      if (document.querySelector('.theme-menu__popover')) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      if (event.key === ' ' || event.key === 'Spacebar') {
        boostRef.current = true;
        event.preventDefault();
        return;
      }
      let next = 0;
      if (event.key === 'ArrowUp' || event.key === 'ArrowRight' || event.key === 'w' || event.key === 'W' || event.key === 'd' || event.key === 'D') {
        next = 1;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 's' || event.key === 'S' || event.key === 'a' || event.key === 'A') {
        next = -1;
      }
      if (next !== 0) {
        driveRef.current = next;
        event.preventDefault();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Spacebar') boostRef.current = false;
      if (/^(Arrow|w|W|a|A|s|S|d|D)/.test(event.key)) driveRef.current = 0;
    };
    const onFullscreen = () => setFullscreen(document.fullscreenElement === stage);
    const onMedia = () => {
      if (desktopQuery.matches) mount();
      else unmount();
    };
    const themeObserver = new MutationObserver(() => {
      const next = readScheme();
      setScheme(next);
      city?.setScheme(next);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-scheme'],
    });
    const resizeObserver = new ResizeObserver(() => {
      if (!city || !host) return;
      city.resize(host.clientWidth || 640, host.clientHeight || 480);
    });
    resizeObserver.observe(host);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('fullscreenchange', onFullscreen);
    desktopQuery.addEventListener('change', onMedia);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('fullscreenchange', onFullscreen);
      desktopQuery.removeEventListener('change', onMedia);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      unmount();
    };
  }, []);

  const goTo = (anchor: string) => {
    document.getElementById(anchor)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  const nudge = (direction: number) => {
    const index = Math.min(
      DRIVE_STOPS.length - 1,
      Math.max(0, nearestStation(progressAlongSections(window.scrollY, sectionStarts(), Math.max(1, document.documentElement.scrollHeight - window.innerHeight))) + direction),
    );
    const anchor = DRIVE_STOPS[index]?.anchor;
    if (anchor) goTo(anchor);
  };

  const toggleScheme = () => {
    setScheme(getThemeFacade().toggleColorScheme().colorScheme);
  };

  return (
    <>
      <div ref={stageRef} className="stage-shell">
        <div className="stage-top">
          <a href="/cv">CV</a>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleScheme}
            aria-label={scheme === 'light' ? 'Light theme, switch to dark' : 'Dark theme, switch to light'}
            title={scheme === 'light' ? 'Light theme, switch to dark' : 'Dark theme, switch to light'}
          >
            {scheme === 'light' ? '☀' : '☾'}
          </button>
          <a className="stage-top__cta" href="#contact">
            Get in touch →
          </a>
        </div>
        <div ref={hostRef} className="stage-view" />
        <div className="stage-bar">
          <button type="button" aria-label="Previous stop" onClick={() => nudge(-1)}>
            ←
          </button>
          {DRIVE_STOPS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-current={index === stop ? 'true' : 'false'}
              onClick={() => goTo(item.anchor)}
            >
              {item.pill}
            </button>
          ))}
          <button type="button" aria-label="Next stop" onClick={() => nudge(1)}>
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
      <div className="mobile-road" aria-label="Section progress">
        <span ref={carRef} className="mobile-road__car" aria-hidden="true" />
        {DRIVE_STOPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className="mobile-road__dot"
            aria-label={item.label}
            aria-current={index === stop ? 'true' : 'false'}
            onClick={() => goTo(item.anchor)}
          />
        ))}
      </div>
    </>
  );
}
