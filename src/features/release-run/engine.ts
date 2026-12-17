export type ItemKind = 'release' | 'incident';
export type RunPhase = 'idle' | 'running' | 'paused' | 'over';

export interface Actor {
  readonly id: number;
  readonly kind: ItemKind;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly vy: number;
}

export interface ShipState {
  readonly phase: RunPhase;
  readonly score: number;
  readonly combo: number;
  readonly best: number;
  readonly lives: number;
  readonly shipX: number;
  readonly shipY: number;
  readonly shipW: number;
  readonly shipH: number;
  readonly width: number;
  readonly height: number;
  readonly items: readonly Actor[];
  readonly elapsed: number;
  readonly spawnIn: number;
  readonly nextId: number;
}

export interface TickInput {
  readonly dt: number;
  readonly move: -1 | 0 | 1;
  readonly pointerX: number | null;
}

export interface TickEvent {
  readonly type: 'catch' | 'hit' | 'miss';
  readonly x: number;
  readonly y: number;
  readonly kind: ItemKind;
}

const SHIP_SPEED = 460;

export function createShip(width: number, height: number, best = 0): ShipState {
  return {
    phase: 'idle',
    score: 0,
    combo: 0,
    best,
    lives: 3,
    shipX: width / 2,
    shipY: height - 42,
    shipW: 84,
    shipH: 16,
    width,
    height,
    items: [],
    elapsed: 0,
    spawnIn: 0.45,
    nextId: 1,
  };
}

export function startRun(state: ShipState): ShipState {
  if (state.phase === 'over') return startRun(resetRun(state));
  if (state.phase === 'running') return state;
  return { ...state, phase: 'running' };
}

export function togglePause(state: ShipState): ShipState {
  if (state.phase === 'running') return { ...state, phase: 'paused' };
  if (state.phase === 'paused') return { ...state, phase: 'running' };
  return state;
}

export function resetRun(state: ShipState): ShipState {
  return createShip(state.width, state.height, state.best);
}

export function resizeRun(state: ShipState, width: number, height: number): ShipState {
  const shipX = clamp(state.shipX, state.shipW / 2, width - state.shipW / 2);
  return {
    ...state,
    width,
    height,
    shipX,
    shipY: height - 42,
  };
}

export function step(
  state: ShipState,
  input: TickInput,
  rand: () => number,
): { readonly state: ShipState; readonly events: readonly TickEvent[] } {
  if (state.phase !== 'running') return { state, events: [] };

  const dt = Math.min(0.05, Math.max(0, input.dt));
  const events: TickEvent[] = [];
  let shipX = state.shipX;
  if (input.pointerX !== null) {
    shipX = input.pointerX;
  } else if (input.move !== 0) {
    shipX += input.move * SHIP_SPEED * dt;
  }
  shipX = clamp(shipX, state.shipW / 2, state.width - state.shipW / 2);

  const elapsed = state.elapsed + dt;
  let spawnIn = state.spawnIn - dt;
  let nextId = state.nextId;
  const items: Actor[] = [];

  for (const item of state.items) {
    const moved: Actor = { ...item, y: item.y + item.vy * dt };
    if (hitsShip(moved, { ...state, shipX })) {
      if (moved.kind === 'release') {
        events.push({ type: 'catch', x: moved.x, y: moved.y, kind: moved.kind });
      } else {
        events.push({ type: 'hit', x: moved.x, y: moved.y, kind: moved.kind });
      }
      continue;
    }
    if (moved.y - moved.radius > state.height) {
      if (moved.kind === 'release') {
        events.push({ type: 'miss', x: moved.x, y: state.height - 8, kind: 'release' });
      }
      continue;
    }
    items.push(moved);
  }

  while (spawnIn <= 0) {
    const incidentChance = Math.min(0.58, 0.22 + elapsed / 48);
    const kind: ItemKind = rand() < incidentChance ? 'incident' : 'release';
    const radius = kind === 'incident' ? 11 : 9;
    const x = radius + rand() * (state.width - radius * 2);
    const vy = 120 + elapsed * 7 + rand() * 40;
    items.push({ id: nextId, kind, x, y: -radius, radius, vy });
    nextId += 1;
    spawnIn += Math.max(0.32, 0.95 - elapsed * 0.012);
  }

  let score = state.score;
  let combo = state.combo;
  let lives = state.lives;
  for (const event of events) {
    if (event.type === 'catch') {
      score += 10 * (combo + 1);
      combo += 1;
    } else if (event.type === 'hit') {
      combo = 0;
      lives -= 1;
    } else {
      combo = 0;
    }
  }

  const over = lives <= 0;
  return {
    state: {
      ...state,
      phase: over ? 'over' : 'running',
      score,
      combo,
      best: over ? Math.max(state.best, score) : state.best,
      lives: Math.max(0, lives),
      shipX,
      items,
      elapsed,
      spawnIn,
      nextId,
    },
    events,
  };
}

function hitsShip(item: Actor, state: ShipState): boolean {
  const left = state.shipX - state.shipW / 2;
  const right = left + state.shipW;
  const top = state.shipY - state.shipH / 2;
  const bottom = top + state.shipH;
  const nearestX = clamp(item.x, left, right);
  const nearestY = clamp(item.y, top, bottom);
  const dx = item.x - nearestX;
  const dy = item.y - nearestY;
  return dx * dx + dy * dy <= item.radius * item.radius;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
