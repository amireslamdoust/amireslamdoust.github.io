import { useEffect, useRef, useState } from 'react';
import { RELEASE_RUN_BEST_KEY } from '@shared/lib/paths';
import {
  createShip,
  resetRun,
  resizeRun,
  startRun,
  step,
  togglePause,
  type RunPhase,
  type ShipState,
  type TickEvent,
} from './engine';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const RELEASE = '#7ddef2';
const INCIDENT = '#ff7a59';

function readBest(): number {
  try {
    const raw = localStorage.getItem(RELEASE_RUN_BEST_KEY);
    const value = raw ? Number(raw) : 0;
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function writeBest(score: number): void {
  try {
    localStorage.setItem(RELEASE_RUN_BEST_KEY, String(score));
  } catch {
    // Private mode can reject storage. The in-memory best still shows.
  }
}

export function ReleaseRun() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<ShipState>(createShip(640, 380, 0));
  const particlesRef = useRef<Particle[]>([]);
  const keysRef = useRef({ left: false, right: false });
  const pointerRef = useRef<number | null>(null);
  const phaseRef = useRef<RunPhase>('idle');
  const scoreRef = useRef<HTMLSpanElement>(null);
  const comboRef = useRef<HTMLSpanElement>(null);
  const livesRef = useRef<HTMLSpanElement>(null);
  const bestRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<RunPhase>('idle');

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stateRef.current = createShip(640, 380, readBest());

    let frame = 0;
    let last = performance.now();
    let running = true;

    const fit = () => {
      const width = Math.max(280, stage.clientWidth);
      const height = width < 640 ? 300 : 380;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current = resizeRun(stateRef.current, width, height);
    };

    const paintHud = (state: ShipState) => {
      if (scoreRef.current) scoreRef.current.textContent = `Score ${state.score}`;
      if (comboRef.current) comboRef.current.textContent = `Combo ×${state.combo}`;
      if (livesRef.current) livesRef.current.textContent = `Lives ${state.lives}`;
      if (bestRef.current) bestRef.current.textContent = `Best ${state.best}`;
    };

    const burst = (event: TickEvent) => {
      if (reduceMotion || event.type === 'miss') return;
      const color = event.kind === 'release' ? RELEASE : INCIDENT;
      const count = event.type === 'catch' ? 14 : 10;
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count;
        const speed = 40 + Math.random() * 90;
        particlesRef.current.push({
          x: event.x,
          y: event.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45,
          color,
        });
      }
    };

    const draw = (state: ShipState) => {
      const { width, height } = state;
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#10131b';
      context.fillRect(0, 0, width, height);
      context.strokeStyle = 'rgba(125, 222, 242, 0.08)';
      context.lineWidth = 1;
      for (let x = 0; x < width; x += 32) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, height);
        context.stroke();
      }

      for (const item of state.items) {
        context.beginPath();
        context.fillStyle = item.kind === 'release' ? RELEASE : INCIDENT;
        context.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        context.fill();
      }

      context.fillStyle = '#f4f1ea';
      context.beginPath();
      context.roundRect(
        state.shipX - state.shipW / 2,
        state.shipY - state.shipH / 2,
        state.shipW,
        state.shipH,
        8,
      );
      context.fill();

      for (const particle of particlesRef.current) {
        context.globalAlpha = Math.max(0, particle.life / 0.45);
        context.fillStyle = particle.color;
        context.fillRect(particle.x, particle.y, 3, 3);
      }
      context.globalAlpha = 1;

      if (state.phase !== 'running') {
        context.fillStyle = 'rgba(16, 19, 27, 0.45)';
        context.fillRect(0, 0, width, height);
        context.fillStyle = '#f4f1ea';
        context.font = '600 22px "Space Grotesk", sans-serif';
        context.textAlign = 'center';
        const label =
          state.phase === 'over'
            ? 'Release failed'
            : state.phase === 'paused'
              ? 'Paused'
              : 'Ship the release';
        context.fillText(label, width / 2, height / 2);
      }
    };

    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const move = keysRef.current.left === keysRef.current.right
        ? 0
        : keysRef.current.left
          ? -1
          : 1;
      const result = step(stateRef.current, { dt, move, pointerX: pointerRef.current }, Math.random);
      stateRef.current = result.state;
      for (const event of result.events) burst(event);
      particlesRef.current = particlesRef.current
        .map((particle) => ({
          ...particle,
          x: particle.x + particle.vx * dt,
          y: particle.y + particle.vy * dt,
          life: particle.life - dt,
        }))
        .filter((particle) => particle.life > 0);
      if (phaseRef.current !== result.state.phase) {
        phaseRef.current = result.state.phase;
        setPhase(result.state.phase);
        if (result.state.phase === 'over') writeBest(result.state.best);
      }
      paintHud(result.state);
      draw(result.state);
      frame = window.requestAnimationFrame(loop);
    };

    const onKey = (event: KeyboardEvent) => {
      if (document.activeElement !== stage) return;
      if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
        keysRef.current.left = event.type === 'keydown';
        event.preventDefault();
      }
      if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
        keysRef.current.right = event.type === 'keydown';
        event.preventDefault();
      }
      if (event.type === 'keydown' && (event.key === ' ' || event.key === 'Spacebar')) {
        event.preventDefault();
        const next = stateRef.current.phase === 'idle' || stateRef.current.phase === 'over'
          ? startRun(stateRef.current)
          : togglePause(stateRef.current);
        stateRef.current = next;
      }
    };

    const pointX = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return ((event.clientX - rect.left) / rect.width) * stateRef.current.width;
    };

    const onPointer = (event: PointerEvent) => {
      pointerRef.current = pointX(event);
    };
    const onPointerLeave = () => {
      pointerRef.current = null;
    };
    const onPointerDown = (event: PointerEvent) => {
      stage.focus();
      onPointer(event);
    };

    fit();
    paintHud(stateRef.current);
    draw(stateRef.current);
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    canvas.addEventListener('pointermove', onPointer);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);
    frame = window.requestAnimationFrame(loop);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      canvas.removeEventListener('pointermove', onPointer);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  const apply = (next: ShipState) => {
    stateRef.current = next;
    phaseRef.current = next.phase;
    setPhase(next.phase);
    if (scoreRef.current) scoreRef.current.textContent = `Score ${next.score}`;
    if (comboRef.current) comboRef.current.textContent = `Combo ×${next.combo}`;
    if (livesRef.current) livesRef.current.textContent = `Lives ${next.lives}`;
    if (bestRef.current) bestRef.current.textContent = `Best ${next.best}`;
  };

  const primaryLabel =
    phase === 'running' ? 'Pause' : phase === 'paused' ? 'Resume' : phase === 'over' ? 'Play again' : 'Play';

  return (
    <section id="play" className="section arcade no-print">
      <div className="container">
        <p className="section__eyebrow">Interactive craft</p>
        <h2 className="section__title" id="arcade-title">
          Ship the release
        </h2>
        <p className="section__lead">
          Catch releases, dodge incidents, and keep the combo. A small arcade built on canvas — keyboard, pointer, and touch.
        </p>
        <div className="arcade__panel">
          <div
            ref={stageRef}
            className="arcade__stage"
            tabIndex={0}
            aria-describedby="arcade-help"
          >
            <canvas ref={canvasRef} aria-hidden="true" />
          </div>
          <p id="arcade-help" className="visually-hidden">
            Arrow keys or A and D move the ship. Space pauses. Pointer and touch steer directly. Catch releases and avoid incidents.
          </p>
          <div className="arcade__hud" aria-live="polite">
            <span ref={scoreRef}>Score 0</span>
            <span ref={comboRef}>Combo ×0</span>
            <span ref={livesRef}>Lives 3</span>
            <span ref={bestRef}>Best 0</span>
          </div>
          <div className="cluster">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                stageRef.current?.focus();
                const current = stateRef.current;
                apply(
                  current.phase === 'running' || current.phase === 'paused'
                    ? togglePause(current)
                    : startRun(current),
                );
              }}
            >
              {primaryLabel}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => apply(resetRun(stateRef.current))}
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
