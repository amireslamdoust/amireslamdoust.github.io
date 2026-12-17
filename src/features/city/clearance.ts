import { CatmullRomCurve3, Vector3 } from 'three';

export const ROAD_HALF_WIDTH = 3.15;
export const KERB_WIDTH = 0.45;
export const ROAD_MARGIN = 2.5;
export const GANTRY_CLEARANCE = ROAD_HALF_WIDTH + KERB_WIDTH + 0.8;
export const TRACK_SAMPLES = 240;
export const PILLAR_HALF_WIDTH = 0.18;

const CONTROL: ReadonlyArray<readonly [number, number]> = [
  [0, 12],
  [2, -6],
  [16, -22],
  [24, -48],
  [10, -72],
  [-12, -90],
  [-24, -116],
  [-8, -142],
  [14, -160],
  [20, -186],
  [4, -208],
];

export interface Frame {
  x: number;
  z: number;
  tx: number;
  tz: number;
  rx: number;
  rz: number;
}

export interface Obstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

let curve: CatmullRomCurve3 | null = null;

function trackCurve(): CatmullRomCurve3 {
  if (!curve) {
    curve = new CatmullRomCurve3(
      CONTROL.map(([x, z]) => new Vector3(x, 0, z)),
      false,
      'catmullrom',
      0.45,
    );
  }
  return curve;
}

export function frameAt(t: number): Frame {
  const clamped = Math.min(1, Math.max(0, t));
  const point = trackCurve().getPoint(clamped);
  const tangent = trackCurve().getTangent(clamped);
  tangent.y = 0;
  if (tangent.lengthSq() < 1e-6) tangent.set(0, 0, -1);
  tangent.normalize();
  return {
    x: point.x,
    z: point.z,
    tx: tangent.x,
    tz: tangent.z,
    rx: -tangent.z,
    rz: tangent.x,
  };
}

export function sampleTrack(count = TRACK_SAMPLES): Frame[] {
  const samples: Frame[] = [];
  const steps = Math.max(2, count);
  for (let index = 0; index <= steps; index += 1) samples.push(frameAt(index / steps));
  return samples;
}

export function nearestSample(x: number, z: number, samples: readonly Frame[]): { distance: number; sample: Frame } {
  let best = Number.POSITIVE_INFINITY;
  let sample = samples[0] ?? frameAt(0);
  for (const candidate of samples) {
    const distance = Math.hypot(x - candidate.x, z - candidate.z);
    if (distance < best) {
      best = distance;
      sample = candidate;
    }
  }
  return { distance: best, sample };
}

export function requiredClearance(radius: number): number {
  return ROAD_HALF_WIDTH + radius + ROAD_MARGIN;
}

export function pushClear(x: number, z: number, radius: number, samples: readonly Frame[]): { x: number; z: number } {
  let px = x;
  let pz = z;
  const need = requiredClearance(radius);
  for (let step = 0; step < 10; step += 1) {
    const { distance, sample } = nearestSample(px, pz, samples);
    if (distance >= need) return { x: px, z: pz };
    let dx = px - sample.x;
    let dz = pz - sample.z;
    const length = Math.hypot(dx, dz);
    if (length < 1e-3) {
      dx = sample.rx;
      dz = sample.rz;
    } else {
      dx /= length;
      dz /= length;
    }
    px = sample.x + dx * (need + 0.08);
    pz = sample.z + dz * (need + 0.08);
  }
  return { x: px, z: pz };
}

export interface CourseProp extends Obstacle {
  kind: 'building' | 'tree' | 'lamp' | 'cone' | 'landmark';
  yaw: number;
  sx: number;
  sz: number;
  height: number;
  landmark: 'billboard' | 'pavilion' | 'towers' | 'garage' | '';
}

function placeBeside(_id: string, t: number, side: number, radius: number, samples: readonly Frame[], extra = 0.6): { x: number; z: number; yaw: number } {
  const frame = frameAt(t);
  const lateral = side * (requiredClearance(radius) + extra);
  const pushed = pushClear(frame.x + frame.rx * lateral, frame.z + frame.rz * lateral, radius, samples);
  return { ...pushed, yaw: Math.atan2(frame.tx, frame.tz) };
}

export function layoutObstacles(samples = sampleTrack()): CourseProp[] {
  const props: CourseProp[] = [];
  for (let index = 0; index < 56; index += 1) {
    const t = ((index % 28) + 0.5) / 28;
    if (t > 0.9) continue;
    const side = index < 28 ? -1 : 1;
    const sx = 1.8 + (index % 3) * 0.35;
    const sz = 1.7 + (index % 2);
    const radius = 0.5 * Math.hypot(sx, sz);
    const placed = placeBeside(`building-${index}`, t, side, radius, samples, 0.8 + (index % 3) * 0.7);
    props.push({
      id: `building-${index}`,
      kind: 'building',
      radius,
      yaw: placed.yaw,
      sx,
      sz,
      height: 1.6 + ((index * 13) % 8) * 0.42,
      landmark: '',
      x: placed.x,
      z: placed.z,
    });
  }

  let treeIndex = 0;
  for (let t = 0.05; t < 0.9; t += 0.09) {
    for (const side of [-1, 1]) {
      const radius = 0.7;
      const placed = placeBeside(`tree-${treeIndex}`, t, side, radius, samples, 1.4);
      props.push({
        id: `tree-${treeIndex}`,
        kind: 'tree',
        radius,
        yaw: placed.yaw,
        sx: 1,
        sz: 1,
        height: 1.4,
        landmark: '',
        x: placed.x,
        z: placed.z,
      });
      const lampRadius = 0.2;
      const lamp = placeBeside(`lamp-${treeIndex}`, t, side, lampRadius, samples, 0.4);
      props.push({
        id: `lamp-${treeIndex}`,
        kind: 'lamp',
        radius: lampRadius,
        yaw: lamp.yaw,
        sx: 0.2,
        sz: 0.2,
        height: 2.2,
        landmark: '',
        x: lamp.x,
        z: lamp.z,
      });
      treeIndex += 1;
    }
  }

  for (let index = 0; index < 10; index += 1) {
    const radius = 0.28;
    const placed = placeBeside(`cone-${index}`, 0.08 + index * 0.09, index % 2 === 0 ? -1 : 1, radius, samples, 0.2);
    props.push({
      id: `cone-${index}`,
      kind: 'cone',
      radius,
      yaw: placed.yaw,
      sx: 0.4,
      sz: 0.4,
      height: 0.46,
      landmark: '',
      x: placed.x,
      z: placed.z,
    });
  }

  const landmarks: Array<{ id: string; t: number; side: number; radius: number; landmark: CourseProp['landmark']; sx: number; sz: number; height: number }> = [
    { id: 'kollex-hub', t: 0.2, side: 1, radius: 2.4, landmark: 'billboard', sx: 3.6, sz: 0.4, height: 3.4 },
    { id: 'work-pavilion', t: 0.4, side: -1, radius: 3.1, landmark: 'pavilion', sx: 5.4, sz: 3.2, height: 2.3 },
    { id: 'career-towers', t: 0.6, side: 1, radius: 2.6, landmark: 'towers', sx: 4.8, sz: 1.4, height: 4.2 },
    { id: 'skills-garage', t: 0.8, side: -1, radius: 3.2, landmark: 'garage', sx: 5.2, sz: 2.6, height: 1.9 },
  ];
  for (const landmark of landmarks) {
    const placed = placeBeside(landmark.id, landmark.t, landmark.side, landmark.radius, samples, 1.2);
    props.push({ ...landmark, kind: 'landmark', yaw: placed.yaw, x: placed.x, z: placed.z });
  }
  return props;
}

export interface GantryPillar {
  id: string;
  t: number;
  x: number;
  z: number;
  half: number;
}

export function layoutGantryPillars(): GantryPillar[] {
  const labels = ['start', 'kollex', 'work', 'career', 'skills', 'finish'];
  const pillars: GantryPillar[] = [];
  labels.forEach((label, index) => {
    const t = index / (labels.length - 1);
    const frame = frameAt(t);
    const offset = GANTRY_CLEARANCE + PILLAR_HALF_WIDTH;
    for (const side of [-1, 1]) {
      pillars.push({
        id: `${label}-${side < 0 ? 'l' : 'r'}`,
        t,
        x: frame.x + frame.rx * side * offset,
        z: frame.z + frame.rz * side * offset,
        half: PILLAR_HALF_WIDTH,
      });
    }
  });
  return pillars;
}

export function corridorIntrusions(obstacles: readonly Obstacle[], samples = sampleTrack()): Obstacle[] {
  return obstacles.filter((obstacle) => nearestSample(obstacle.x, obstacle.z, samples).distance < requiredClearance(obstacle.radius));
}

export function pillarsInsideGantryLine(pillars: readonly GantryPillar[], samples = sampleTrack()): GantryPillar[] {
  return pillars.filter((pillar) => nearestSample(pillar.x, pillar.z, samples).distance - pillar.half < GANTRY_CLEARANCE - 0.02);
}
