import { useEffect } from 'react';
import { mountCity, type CityScene } from './create-city';
import {
  DISTRICTS,
  districtFromHash,
  nearestStation,
  progressFromScroll,
  stationProgress,
} from './route';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CityJourney() {
  useEffect(() => {
    const root = document.documentElement;
    const host = document.getElementById('city-host');
    const panels = [...document.querySelectorAll<HTMLElement>('[data-district]')];
    const stars = document.querySelector<HTMLElement>('[data-stars]');
    const toggle = document.querySelector<HTMLButtonElement>('[data-journey-toggle]');
    if (!host || panels.length === 0) return;

    const reduced = prefersReducedMotion();
    let mode: 'city' | 'reader' = reduced ? 'reader' : 'city';
    let city: CityScene | null = null;
    let frame = 0;
    let last = performance.now();
    let drive = 0;
    let steerTarget = 0;
    let steer = 0;
    let boost = false;
    let disposed = false;

    const canvas = document.createElement('canvas');
    canvas.className = 'city-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);

    const maxScroll = () =>
      Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const paintMode = (next: 'city' | 'reader') => {
      mode = next;
      root.dataset.journey = next;
      if (toggle) toggle.textContent = next === 'city' ? 'Reader view' : 'City view';
    };

    const scrollToIndex = (index: number) => {
      const top = stationProgress(index, panels.length) * maxScroll();
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    };

    const scrollToDistrict = (id: string) => {
      const index = panels.findIndex((panel) => panel.dataset.district === id);
      if (index >= 0) scrollToIndex(index);
    };

    if (mode === 'city') {
      city = mountCity(canvas);
      if (!city) mode = 'reader';
    }
    paintMode(mode);

    const resize = () => {
      if (!city) return;
      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || window.innerHeight;
      city.resize(width, height);
    };
    resize();

    const setActive = (progress: number) => {
      const index = nearestStation(progress, panels.length);
      panels.forEach((panel, panelIndex) => {
        panel.classList.toggle('is-active', panelIndex === index);
      });
      document.querySelectorAll<HTMLButtonElement>('[data-goto]').forEach((button) => {
        const on = button.dataset.goto === panels[index]?.dataset.district;
        button.setAttribute('aria-current', on ? 'true' : 'false');
      });
    };

    const loop = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (mode === 'city' && drive !== 0) {
        const speed = (boost ? 980 : 460) * drive;
        const next = Math.min(maxScroll(), Math.max(0, window.scrollY + speed * dt));
        window.scrollTo(0, next);
      }
      steer += (steerTarget - steer) * Math.min(1, dt * 8);
      if (city && mode === 'city') {
        const progress = progressFromScroll(window.scrollY, maxScroll());
        city.update(progress, steer, boost, dt);
        setActive(progress);
        if (stars) stars.textContent = String(city.stars());
      }
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);

    const onResize = () => resize();
    const onKeyDown = (event: KeyboardEvent) => {
      if (mode !== 'city') return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      if (event.key === ' ' || event.code === 'Space') {
        boost = true;
        event.preventDefault();
        return;
      }
      if (event.repeat) return;
      if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') drive = 1;
      if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') drive = -1;
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        drive = 1;
        steerTarget = 1;
      }
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        drive = -1;
        steerTarget = -1;
      }
      if (drive !== 0) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.code === 'Space') boost = false;
      if (
        event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'w' ||
        event.key === 'W' ||
        event.key === 'a' ||
        event.key === 'A' ||
        event.key === 's' ||
        event.key === 'S' ||
        event.key === 'd' ||
        event.key === 'D'
      ) {
        drive = 0;
        steerTarget = 0;
      }
    };

    const onClick = (event: MouseEvent) => {
      const element = event.target instanceof Element ? event.target : null;
      const goto = element?.closest<HTMLElement>('[data-goto]');
      if (goto?.dataset.goto) {
        event.preventDefault();
        if (mode === 'city') scrollToDistrict(goto.dataset.goto);
        else document.getElementById(goto.dataset.goto)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        return;
      }
      const toggleButton = element?.closest<HTMLElement>('[data-journey-toggle]');
      if (toggleButton) {
        if (mode === 'reader') {
          city ??= mountCity(canvas);
          if (!city) return;
          resize();
          paintMode('city');
          window.scrollTo(0, 0);
        } else {
          paintMode('reader');
          window.scrollTo(0, 0);
        }
        return;
      }
      const anchor = element?.closest('a');
      if (!anchor || mode !== 'city') return;
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
      const district = districtFromHash(url.hash);
      if (!district) return;
      event.preventDefault();
      scrollToDistrict(district);
    };

    const hold = (direction: number) => (event: PointerEvent) => {
      drive = direction;
      boost = direction !== 0;
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    };
    const release = () => {
      drive = 0;
      boost = false;
    };

    document.querySelectorAll<HTMLButtonElement>('[data-nudge]').forEach((button) => {
      const direction = Number(button.dataset.nudge);
      button.addEventListener('pointerdown', hold(direction));
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
    });
    const driveButton = document.querySelector<HTMLButtonElement>('[data-boost]');
    driveButton?.addEventListener('pointerdown', hold(1));
    driveButton?.addEventListener('pointerup', release);
    driveButton?.addEventListener('pointercancel', release);

    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('click', onClick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('click', onClick);
      city?.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <p className="visually-hidden">
      Drive the city with scroll, arrow keys, or WASD. Districts: {DISTRICTS.map((item) => item.label).join(', ')}.
    </p>
  );
}
