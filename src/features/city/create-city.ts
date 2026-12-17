import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Fog,
  Group,
  Shape,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import {
  frameAt as routeFrame,
  GANTRY_CLEARANCE,
  layoutObstacles,
  PILLAR_HALF_WIDTH,
  ROAD_HALF_WIDTH,
} from './clearance';

export interface CityScene {
  update: (progress: number, steer: number, boosting: boolean, dt: number) => void;
  resize: (width: number, height: number) => void;
  setScheme: (scheme: 'light' | 'dark') => void;
  dispose: () => void;
}

interface ConeState {
  mesh: Mesh;
  wobble: number;
}

interface Puff {
  mesh: Mesh;
  life: number;
  active: boolean;
}

function windowTexture(mode: 'day' | 'night'): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  if (!context) return texture;
  context.fillStyle = mode === 'day' ? '#f4efe4' : '#1c2433';
  context.fillRect(0, 0, 64, 96);
  for (let y = 6; y < 96; y += 12) {
    for (let x = 5; x < 64; x += 9) {
      const lit = ((x * 13 + y * 7) % 10) > 3;
      if (mode === 'day') context.fillStyle = lit ? '#fffaf2' : '#d9cbb8';
      else context.fillStyle = lit ? ((x + y) % 16 > 8 ? '#ffbf6b' : '#7ee0ff') : '#121820';
      context.fillRect(x, y, 5, 7);
    }
  }
  texture.needsUpdate = true;
  return texture;
}

function signTexture(label: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  if (!context) return texture;
  context.fillStyle = '#1b140f';
  context.fillRect(0, 0, 256, 96);
  context.fillStyle = '#f6efe4';
  context.font = '700 40px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, 128, 50);
  texture.needsUpdate = true;
  return texture;
}

function checkeredTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  if (!context) return texture;
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 10; x += 1) {
      context.fillStyle = (x + y) % 2 === 0 ? '#f4f4f4' : '#111111';
      context.fillRect(x * 25.6, y * 16, 25.6, 16);
    }
  }
  context.fillStyle = '#f4f4f4';
  context.font = '700 28px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('FINISH', 128, 72);
  texture.needsUpdate = true;
  return texture;
}

export function mountCity(canvas: HTMLCanvasElement): CityScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) {
    renderer.dispose();
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  scene.fog = new Fog('#0c1220', 16, 70);
  scene.background = new Color('#0c1220');
  const camera = new PerspectiveCamera(32, 1, 0.1, 160);

  const hemi = new HemisphereLight('#d7e6ff', '#2a2118', 0.7);
  scene.add(hemi);
  const sun = new DirectionalLight('#ffe6b0', 1.4);
  sun.position.set(16, 24, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  const dayWindows = windowTexture('day');
  const nightWindows = windowTexture('night');
  const facade = new MeshStandardMaterial({ map: nightWindows, color: '#ffffff', roughness: 0.78 });
  const groundMat = new MeshStandardMaterial({ color: '#1a1e28', roughness: 1 });
  const roadMat = new MeshStandardMaterial({ color: '#2a303a', roughness: 0.92 });
  const paint = new MeshStandardMaterial({ color: '#dc0000', roughness: 0.38, metalness: 0.18 });
  const glass = new MeshStandardMaterial({ color: '#d7f3ff', roughness: 0.15, metalness: 0.05 });
  const rubber = new MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.7 });
  const cream = new MeshStandardMaterial({ color: '#f4efe6', roughness: 0.55 });
  const leaf = new MeshStandardMaterial({ color: '#2f9d57', roughness: 0.85 });
  const trunk = new MeshStandardMaterial({ color: '#8a5a32', roughness: 0.9 });
  const lampMat = new MeshStandardMaterial({ color: '#ffe1a8', emissive: '#ffc56a', emissiveIntensity: 1.4 });
  const coneMat = new MeshStandardMaterial({ color: '#ff7a2f', roughness: 0.5 });
  const dash = new MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.45 });

  const ground = new Mesh(new PlaneGeometry(220, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -100);
  ground.receiveShadow = true;
  scene.add(ground);

  const kerbRed = new MeshStandardMaterial({ color: '#e10600', roughness: 0.48 });
  const kerbWhite = new MeshStandardMaterial({ color: '#f7f7f7', roughness: 0.4 });

  const roadSegments = 180;
  const roadPositions: number[] = [];
  const roadIndices: number[] = [];
  for (let index = 0; index <= roadSegments; index += 1) {
    const frame = routeFrame(index / roadSegments);
    roadPositions.push(
      frame.x - frame.rx * 3.15, 0.04, frame.z - frame.rz * 3.15,
      frame.x + frame.rx * 3.15, 0.04, frame.z + frame.rz * 3.15,
    );
  }
  for (let index = 0; index < roadSegments; index += 1) {
    const start = index * 2;
    roadIndices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
  }
  const roadGeometry = new BufferGeometry();
  roadGeometry.setAttribute('position', new Float32BufferAttribute(roadPositions, 3));
  roadGeometry.setIndex(roadIndices);
  roadGeometry.computeVertexNormals();
  const road = new Mesh(roadGeometry, roadMat);
  road.receiveShadow = true;
  scene.add(road);

  for (let index = 0; index < 72; index += 1) {
    const frame = routeFrame((index + 0.5) / 72);
    const mark = new Mesh(new BoxGeometry(0.16, 0.02, 1.05), dash);
    mark.position.set(frame.x, 0.08, frame.z);
    mark.rotation.y = Math.atan2(frame.tx, frame.tz);
    mark.receiveShadow = true;
    scene.add(mark);
  }

  for (let index = 0; index < 150; index += 1) {
    const t = index / 150;
    const frame = routeFrame(t);
    const next = routeFrame(Math.min(1, t + 0.014));
    let turn = Math.atan2(next.tx, next.tz) - Math.atan2(frame.tx, frame.tz);
    if (turn > Math.PI) turn -= Math.PI * 2;
    if (turn < -Math.PI) turn += Math.PI * 2;
    if (Math.abs(turn) < 0.018) continue;
    const material = index % 2 === 0 ? kerbRed : kerbWhite;
    for (const side of [-1, 1]) {
      const kerb = new Mesh(new BoxGeometry(0.42, 0.05, 0.7), material);
      kerb.position.set(frame.x + frame.rx * side * 3.32, 0.075, frame.z + frame.rz * side * 3.32);
      kerb.rotation.y = Math.atan2(frame.tx, frame.tz);
      kerb.receiveShadow = true;
      scene.add(kerb);
    }
  }

  const course = layoutObstacles();
  const buildingProps = course.filter((item) => item.kind === 'building');
  const buildingGeo = new BoxGeometry(1, 1, 1);
  buildingGeo.translate(0, 0.5, 0);
  const buildings = new InstancedMesh(buildingGeo, facade, buildingProps.length);
  buildings.receiveShadow = true;
  buildings.castShadow = true;
  const dummy = new Object3D();
  const palette = ['#e7b089', '#f3e2c8', '#d86b52', '#efd27a', '#8fbfa3', '#f0c2ae'];
  buildingProps.forEach((prop, index) => {
    dummy.position.set(prop.x, 0, prop.z);
    dummy.scale.set(prop.sx, prop.height, prop.sz);
    dummy.rotation.y = prop.yaw;
    dummy.updateMatrix();
    buildings.setMatrixAt(index, dummy.matrix);
    buildings.setColorAt(index, new Color(palette[index % palette.length]));
  });
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  scene.add(buildings);

  for (const prop of course) {
    if (prop.kind === 'lamp') {
      const pole = new Mesh(new CylinderGeometry(0.05, 0.07, 2.1, 6), rubber);
      pole.position.set(prop.x, 1.05, prop.z);
      pole.castShadow = true;
      const bulb = new Mesh(new SphereGeometry(0.14, 8, 8), lampMat);
      bulb.position.set(prop.x, 2.15, prop.z);
      scene.add(pole, bulb);
    }
    if (prop.kind === 'tree') {
      const tree = new Group();
      const stem = new Mesh(new CylinderGeometry(0.1, 0.14, 0.55, 6), trunk);
      stem.position.y = 0.28;
      const top = new Mesh(new SphereGeometry(0.55, 8, 7), leaf);
      top.position.y = 0.95;
      tree.add(stem, top);
      tree.position.set(prop.x, 0, prop.z);
      tree.traverse((child) => {
        const mesh = child as Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      scene.add(tree);
    }
  }

  const labels = ['START', 'KOLLEX', 'WORK', 'CAREER', 'SKILLS', 'FINISH'];
  const gantryMetal = new MeshStandardMaterial({ color: '#2a3140', metalness: 0.72, roughness: 0.32 });
  const ledMat = new MeshStandardMaterial({ color: '#d7fbff', emissive: '#7ef0ff', emissiveIntensity: 0.45 });
  const stops: { x: number; z: number; beacon: MeshStandardMaterial }[] = [];
  const pillarReach = GANTRY_CLEARANCE + PILLAR_HALF_WIDTH;
  labels.forEach((label, index) => {
    const frame = routeFrame(index / (labels.length - 1));
    const gate = new Group();
    const beacon = new MeshStandardMaterial({ color: '#d7fbff', emissive: '#8ef6ff', emissiveIntensity: 0.35 });
    const left = new Mesh(new BoxGeometry(PILLAR_HALF_WIDTH * 2, 3.15, 0.28), gantryMetal);
    const right = new Mesh(new BoxGeometry(PILLAR_HALF_WIDTH * 2, 3.15, 0.28), gantryMetal);
    left.position.set(-pillarReach, 1.58, 0);
    right.position.set(pillarReach, 1.58, 0);
    const beam = new Mesh(new BoxGeometry(pillarReach * 2 + 0.2, 0.16, 0.32), gantryMetal);
    beam.position.y = 3.15;
    const led = new Mesh(new BoxGeometry(pillarReach * 2, 0.045, 0.08), ledMat);
    led.position.y = 3.02;
    const board = new Mesh(
      new BoxGeometry(2.5, 0.62, 0.08),
      new MeshStandardMaterial({
        map: index === labels.length - 1 ? checkeredTexture() : signTexture(label),
        roughness: 0.4,
      }),
    );
    board.position.set(0, 2.55, 0.12);
    const bulb = new Mesh(new SphereGeometry(0.1, 12, 10), beacon);
    bulb.position.set(0, 3.38, 0);
    gate.add(left, right, beam, led, board, bulb);
    gate.position.set(frame.x, 0, frame.z);
    gate.rotation.y = Math.atan2(frame.tx, frame.tz);
    gate.traverse((child) => {
      const mesh = child as Mesh;
      if (mesh.isMesh) mesh.castShadow = true;
    });
    scene.add(gate);
    stops.push({ x: frame.x, z: frame.z, beacon });
  });

  const finish = routeFrame(1);
  for (let cell = -7; cell <= 7; cell += 1) {
    const stripe = new Mesh(new BoxGeometry(0.38, 0.015, 1.15), cell % 2 === 0 ? kerbWhite : gantryMetal);
    stripe.position.set(finish.x + finish.rx * cell * 0.38, 0.09, finish.z + finish.rz * cell * 0.38);
    stripe.rotation.y = Math.atan2(finish.tx, finish.tz);
    stripe.receiveShadow = true;
    scene.add(stripe);
  }
  const endCap = routeFrame(1);
  const overrun = new Mesh(new BoxGeometry(ROAD_HALF_WIDTH * 2, 0.04, 7), roadMat);
  overrun.position.set(endCap.x + endCap.tx * 3.5, 0.045, endCap.z + endCap.tz * 3.5);
  overrun.rotation.y = Math.atan2(endCap.tx, endCap.tz);
  overrun.receiveShadow = true;
  scene.add(overrun);

  for (const prop of course.filter((item) => item.kind === 'landmark')) {
    const zone = new Group();
    if (prop.landmark === 'billboard') {
      const postL = new Mesh(new BoxGeometry(0.16, 2.8, 0.16), gantryMetal);
      const postR = new Mesh(new BoxGeometry(0.16, 2.8, 0.16), gantryMetal);
      postL.position.set(-1.5, 1.4, 0);
      postR.position.set(1.5, 1.4, 0);
      const face = new Mesh(new BoxGeometry(3.3, 1.15, 0.1), ledMat);
      face.position.y = 2.35;
      zone.add(postL, postR, face);
    } else if (prop.landmark === 'pavilion') {
      const roof = new Mesh(new BoxGeometry(4.8, 0.14, 2.8), cream);
      roof.position.y = 2.15;
      const glassPane = new Mesh(new BoxGeometry(4.2, 1.2, 0.08), glass);
      glassPane.position.y = 1.35;
      zone.add(roof, glassPane);
    } else if (prop.landmark === 'towers') {
      const towerA = new Mesh(new BoxGeometry(1.05, 4.1, 1.05), gantryMetal);
      const towerB = new Mesh(new BoxGeometry(0.85, 3.1, 0.85), paint);
      towerA.position.set(-1.15, 2.05, 0);
      towerB.position.set(1.15, 1.55, 0);
      zone.add(towerA, towerB);
    } else {
      const bay = new Mesh(
        new BoxGeometry(4.4, 1.7, 2.2),
        new MeshStandardMaterial({ color: '#1c2430', roughness: 0.5, metalness: 0.35 }),
      );
      bay.position.y = 0.85;
      const door = new Mesh(new BoxGeometry(2.1, 1.15, 0.06), ledMat);
      door.position.set(0, 0.7, 1.1);
      zone.add(bay, door);
    }
    zone.position.set(prop.x, 0, prop.z);
    zone.rotation.y = prop.yaw;
    zone.traverse((child) => {
      const mesh = child as Mesh;
      if (mesh.isMesh) mesh.castShadow = true;
    });
    scene.add(zone);
  }

  const cones: ConeState[] = [];
  for (const prop of course.filter((item) => item.kind === 'cone')) {
    const mesh = new Mesh(new ConeGeometry(0.2, 0.46, 8), coneMat);
    mesh.position.set(prop.x, 0.23, prop.z);
    mesh.castShadow = true;
    scene.add(mesh);
    cones.push({ mesh, wobble: prop.x > 0 ? 1 : -1 });
  }

  const puffs: Puff[] = [];
  const puffGeo = new SphereGeometry(0.08, 6, 5);
  const puffMat = new MeshStandardMaterial({ color: '#d5e2ee', transparent: true, opacity: 0.28, depthWrite: false });
  for (let index = 0; index < 18; index += 1) {
    const mesh = new Mesh(puffGeo, puffMat);
    mesh.visible = false;
    scene.add(mesh);
    puffs.push({ mesh, life: 0, active: false });
  }

  const car = new Group();
  const carbon = new MeshStandardMaterial({ color: '#14181c', roughness: 0.55, metalness: 0.42 });
  const gold = new MeshStandardMaterial({ color: '#c6a15b', roughness: 0.38, metalness: 0.62 });
  const add = (mesh: Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    car.add(mesh);
    return mesh;
  };
  const noseShape = new Shape();
  noseShape.moveTo(0, 0.02);
  noseShape.lineTo(0.2, 0.07);
  noseShape.lineTo(0.16, 0.2);
  noseShape.lineTo(0, 0.24);
  noseShape.lineTo(-0.16, 0.2);
  noseShape.lineTo(-0.2, 0.07);
  const nose = new Mesh(
    new ExtrudeGeometry(noseShape, { depth: 0.78, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 }),
    paint,
  );
  nose.rotation.y = Math.PI;
  nose.position.set(0, 0.16, -0.55);
  nose.castShadow = true;
  car.add(nose);
  add(new Mesh(new BoxGeometry(1.55, 0.035, 0.22), carbon), 0, 0.18, -1.28);
  add(new Mesh(new BoxGeometry(0.045, 0.16, 0.22), carbon), -0.76, 0.24, -1.28);
  add(new Mesh(new BoxGeometry(0.045, 0.16, 0.22), carbon), 0.76, 0.24, -1.28);
  const sidepodL = add(new Mesh(new BoxGeometry(0.28, 0.16, 0.72), paint), -0.4, 0.28, 0.05);
  const sidepodR = add(new Mesh(new BoxGeometry(0.28, 0.16, 0.72), paint), 0.4, 0.28, 0.05);
  sidepodL.rotation.z = 0.22;
  sidepodR.rotation.z = -0.22;
  add(new Mesh(new BoxGeometry(0.46, 0.18, 1.15), paint), 0, 0.3, -0.15);
  add(new Mesh(new BoxGeometry(0.045, 0.02, 1.55), gold), 0, 0.4, -0.2);
  add(new Mesh(new BoxGeometry(0.02, 0.012, 1.35), new MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.35 })), 0, 0.415, -0.15);
  add(new Mesh(new BoxGeometry(0.28, 0.14, 0.7), carbon), 0, 0.38, 0.55);
  add(new Mesh(new CylinderGeometry(0.018, 0.018, 0.32, 8), carbon), -0.14, 0.58, -0.12);
  add(new Mesh(new CylinderGeometry(0.018, 0.018, 0.32, 8), carbon), 0.14, 0.58, -0.12);
  const halo = add(new Mesh(new CylinderGeometry(0.02, 0.02, 0.34, 10), carbon), 0, 0.74, -0.12);
  halo.rotation.z = Math.PI / 2;
  add(new Mesh(new SphereGeometry(0.13, 16, 12), cream), 0, 0.5, -0.12);
  add(new Mesh(new BoxGeometry(0.16, 0.05, 0.04), carbon), 0, 0.52, -0.24);
  add(new Mesh(new BoxGeometry(1.05, 0.03, 0.36), carbon), 0, 0.78, 0.98);
  add(new Mesh(new BoxGeometry(0.035, 0.28, 0.36), carbon), -0.5, 0.64, 0.98);
  add(new Mesh(new BoxGeometry(0.035, 0.28, 0.36), carbon), 0.5, 0.64, 0.98);
  const wheelGeo = new CylinderGeometry(0.26, 0.26, 0.18, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rearGeo = new CylinderGeometry(0.32, 0.32, 0.28, 20);
  rearGeo.rotateZ(Math.PI / 2);
  const rimMat = new MeshStandardMaterial({ color: '#d5dbe4', metalness: 0.85, roughness: 0.22 });
  const redRingMat = new MeshStandardMaterial({ color: '#e10600', roughness: 0.45 });
  const whiteRingMat = new MeshStandardMaterial({ color: '#f7f7f7', roughness: 0.4 });
  const wheelSpots: { mesh: Mesh; front: boolean }[] = [];
  const placeWheel = (x: number, z: number, front: boolean) => {
    const tire = new Mesh(front ? wheelGeo : rearGeo, rubber);
    const radius = front ? 0.15 : 0.18;
    const width = front ? 0.2 : 0.3;
    const hub = new Mesh(new CylinderGeometry(radius, radius, width, 20), rimMat);
    hub.rotation.z = Math.PI / 2;
    const redRing = new Mesh(new CylinderGeometry(front ? 0.255 : 0.315, front ? 0.255 : 0.315, 0.035, 20), redRingMat);
    redRing.rotation.z = Math.PI / 2;
    redRing.position.x = front ? 0.06 : 0.08;
    const whiteRing = new Mesh(new CylinderGeometry(front ? 0.255 : 0.315, front ? 0.255 : 0.315, 0.028, 20), whiteRingMat);
    whiteRing.rotation.z = Math.PI / 2;
    whiteRing.position.x = front ? -0.05 : -0.07;
    tire.add(hub, redRing, whiteRing);
    tire.position.set(x, front ? 0.26 : 0.32, z);
    tire.castShadow = true;
    car.add(tire);
    wheelSpots.push({ mesh: tire, front });
  };
  placeWheel(-0.78, -0.82, true);
  placeWheel(0.78, -0.82, true);
  placeWheel(-0.84, 0.78, false);
  placeWheel(0.84, 0.78, false);
  const contactShadow = new Mesh(
    new CircleGeometry(0.95, 24),
    new MeshBasicMaterial({ color: '#05070b', transparent: true, opacity: 0.38, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.03;
  car.add(contactShadow);
  const brakeMat = new MeshStandardMaterial({ color: '#ff2a1a', emissive: '#ff1a10', emissiveIntensity: 2.2 });
  const rain = new Mesh(new BoxGeometry(0.16, 0.08, 0.05), brakeMat);
  rain.position.set(0, 0.48, 1.16);
  car.add(rain);
  const headGlow = new SpotLight('#fff4cc', 0, 14, Math.PI / 6, 0.45, 1);
  headGlow.position.set(0, 0.32, -1.15);
  headGlow.target.position.set(0, 0.12, -8);
  car.add(headGlow, headGlow.target);
  const tail = new PointLight('#ff3b30', 0.35, 2.4);
  tail.position.set(0, 0.48, 1.2);
  car.add(tail);
  scene.add(car);

  const rainCount = 180;
  const rainMat = new MeshBasicMaterial({ color: '#e7f2ff', transparent: true, opacity: 0.55, depthWrite: false });
  const rainDrops = new InstancedMesh(new BoxGeometry(0.02, 0.85, 0.02), rainMat, rainCount);
  rainDrops.frustumCulled = false;
  const rainDummy = new Object3D();
  const rainField = Array.from({ length: rainCount }, () => ({
    x: (Math.random() - 0.5) * 26,
    y: Math.random() * 14,
    z: (Math.random() - 0.5) * 26,
    speed: 9 + Math.random() * 7,
  }));
  scene.add(rainDrops);

  const sunOrb = new Mesh(
    new SphereGeometry(1.8, 18, 14),
    new MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb703', emissiveIntensity: 1.5 }),
  );
  sunOrb.position.set(18, 14, -28);
  scene.add(sunOrb);

  let shown = 0;
  let clock = 0;
  let pitch = 0;
  let scheme: 'light' | 'dark' = 'dark';

  const resize = (width: number, height: number) => {
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const setScheme = (next: 'light' | 'dark') => {
    scheme = next;
    const day = next === 'light';
    const sky = day ? '#f6d7a8' : '#0b1020';
    scene.background = new Color(day ? '#9ed4f2' : sky);
    scene.fog = new Fog(day ? '#f3e0bf' : '#10182a', day ? 22 : 18, day ? 90 : 86);
    renderer.setClearColor(day ? '#9ed4f2' : '#10182a', 1);
    renderer.toneMappingExposure = day ? 1.18 : 1.12;
    hemi.color.set(day ? '#fff1d0' : '#c5d4ee');
    hemi.groundColor.set(day ? '#c4a574' : '#2a241c');
    hemi.intensity = day ? 1.25 : 0.95;
    sun.color.set(day ? '#ffe0a3' : '#d5e2f5');
    sun.intensity = day ? 2.8 : 1.15;
    sunOrb.visible = day;
    groundMat.color.set(day ? '#e7c99a' : '#1a2433');
    roadMat.color.set(day ? '#8d93a0' : '#5c6878');
    roadMat.roughness = day ? 0.9 : 0.08;
    roadMat.metalness = day ? 0.02 : 0.62;
    rainDrops.visible = !day;
    paint.emissive.set(day ? '#000000' : '#6a140c');
    paint.emissiveIntensity = day ? 0 : 0.45;
    leaf.color.set(day ? '#3aaa55' : '#1c6b42');
    lampMat.emissiveIntensity = day ? 0.05 : 1.5;
    headGlow.intensity = day ? 0 : 4;
    tail.intensity = day ? 0.08 : 0.85;
    facade.map = day ? dayWindows : nightWindows;
    facade.needsUpdate = true;
  };

  const update = (progress: number, steer: number, boosting: boolean, dt: number) => {
    const previous = shown;
    const target = Math.min(1, Math.max(0, progress));
    const follow = 1 - Math.exp(-Math.max(dt, 0) * 5.5);
    shown += (target - shown) * (dt === 0 ? 1 : follow);
    if (Math.abs(target - shown) < 0.0003) shown = target;
    const frame = routeFrame(shown);
    const ahead = routeFrame(Math.min(1, shown + 0.02));
    let curve = Math.atan2(ahead.tx, ahead.tz) - Math.atan2(frame.tx, frame.tz);
    if (curve > Math.PI) curve -= Math.PI * 2;
    if (curve < -Math.PI) curve += Math.PI * 2;
    const delta = shown - previous;
    const speed = Math.abs(delta) / Math.max(dt, 0.001);
    clock += dt;
    const bounce = Math.sin(clock * (boosting ? 16 : 10)) * (0.015 + Math.min(0.04, speed * 0.3));
    car.position.set(frame.x + frame.rx * steer * 0.7, bounce, frame.z + frame.rz * steer * 0.7);
    car.rotation.y = Math.atan2(-frame.tx, -frame.tz);
    car.rotation.z = Math.max(-0.12, Math.min(0.12, -curve * 1.5));
    const targetPitch = Math.max(-0.04, Math.min(0.04, -delta * 4));
    pitch += (targetPitch - pitch) * Math.min(1, dt * 3.5);
    car.rotation.x = pitch;
    const spin = delta * 90;
    const wheelSteer = Math.max(-0.42, Math.min(0.42, curve * 2.2 + steer * 0.25));
    for (const wheel of wheelSpots) {
      wheel.mesh.rotation.x -= spin;
      if (wheel.front) wheel.mesh.rotation.y = -wheelSteer;
    }
    const rainPulse = scheme === 'dark' ? 1.5 + Math.sin(clock * 9) * 0.45 : 0.15;
    brakeMat.emissiveIntensity = delta < -0.0004 ? 2.6 : rainPulse;
    tail.intensity = delta < -0.0004 ? 1.6 : scheme === 'dark' ? 0.85 : 0.05;

    const finishBlend = Math.min(1, Math.max(0, (shown - 0.9) / 0.1));
    const camGoal = new Vector3(
      frame.x - frame.tx * (6.2 + finishBlend * 0.2) + frame.rx * (6.8 - finishBlend * 3.4),
      4.6 - finishBlend * 1.45,
      frame.z - frame.tz * (6.2 + finishBlend * 0.2) + frame.rz * (6.8 - finishBlend * 3.4),
    );
    camera.position.lerp(camGoal, Math.min(1, dt === 0 ? 1 : dt * 2.6));
    camera.lookAt(frame.x + frame.tx * 0.2, 0.5 + finishBlend * 0.35, frame.z + frame.tz * 0.2);

    sun.position.set(frame.x + (scheme === 'light' ? 12 : 4), scheme === 'light' ? 18 : 10, frame.z + 8);
    sun.target.position.set(frame.x, 0, frame.z);
    sunOrb.position.set(frame.x + 16, 12, frame.z - 18);

    for (const cone of cones) {
      const dx = cone.mesh.position.x - car.position.x;
      const dz = cone.mesh.position.z - car.position.z;
      const close = dx * dx + dz * dz < 2.4;
      cone.mesh.rotation.z = close ? Math.sin(clock * 14) * 0.55 * cone.wobble : 0;
    }

    for (const stop of stops) {
      const dx = stop.x - car.position.x;
      const dz = stop.z - car.position.z;
      const near = dx * dx + dz * dz < 28;
      const pulse = 0.8 + Math.sin(clock * 5.5) * 0.35;
      stop.beacon.emissiveIntensity = near ? 1.35 * pulse : 0.22;
    }

    const rainy = scheme === 'dark' && dt > 0;
    rainDrops.visible = rainy;
    if (rainy) {
      for (let index = 0; index < rainField.length; index += 1) {
        const drop = rainField[index];
        if (!drop) continue;
        drop.y -= drop.speed * dt;
        if (drop.y < 0) drop.y = 14;
        rainDummy.position.set(camera.position.x + drop.x, drop.y, camera.position.z + drop.z);
        rainDummy.rotation.set(0.15, 0, 0);
        rainDummy.updateMatrix();
        rainDrops.setMatrixAt(index, rainDummy.matrix);
      }
      rainDrops.instanceMatrix.needsUpdate = true;
    }
    if (rainy && speed > 0.12) {
      const puff = puffs.find((item) => !item.active);
      if (puff) {
        const side = Math.random() > 0.5 ? 1 : -1;
        puff.active = true;
        puff.life = 0.38;
        puff.mesh.visible = true;
        puff.mesh.position.set(
          car.position.x - frame.tx * 0.85 + frame.rx * side * 0.72,
          0.18,
          car.position.z - frame.tz * 0.85 + frame.rz * side * 0.72,
        );
        puff.mesh.scale.setScalar(0.25);
      }
    }
    for (const puff of puffs) {
      if (!puff.active) continue;
      puff.life -= dt;
      puff.mesh.position.y += dt * 0.6;
      puff.mesh.scale.setScalar(0.4 + (0.45 - puff.life));
      if (puff.life <= 0) {
        puff.active = false;
        puff.mesh.visible = false;
      }
    }

    renderer.render(scene, camera);
  };

  const dispose = () => {
    renderer.dispose();
    scene.traverse((object: Object3D) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const material = mesh.material as Material | Material[] | undefined;
      if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
      else material?.dispose();
    });
    dayWindows.dispose();
    nightWindows.dispose();
  };

  setScheme('dark');
  update(0, 0, false, 0.016);

  return { update, resize, setScheme, dispose };
}
