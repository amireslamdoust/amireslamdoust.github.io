import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';

const track = new CatmullRomCurve3(
  [
    new Vector3(0, 0, 12),
    new Vector3(2, 0, -6),
    new Vector3(16, 0, -22),
    new Vector3(24, 0, -48),
    new Vector3(10, 0, -72),
    new Vector3(-12, 0, -90),
    new Vector3(-24, 0, -116),
    new Vector3(-8, 0, -142),
    new Vector3(14, 0, -160),
    new Vector3(20, 0, -186),
    new Vector3(4, 0, -208),
  ],
  false,
  'catmullrom',
  0.45,
);

function routeFrame(t: number): { x: number; z: number; tx: number; tz: number; rx: number; rz: number } {
  const clamped = Math.min(1, Math.max(0, t));
  const point = track.getPoint(clamped);
  const tangent = track.getTangent(clamped);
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
  const paint = new MeshStandardMaterial({ color: '#ef5d3a', roughness: 0.42 });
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

  const buildingGeo = new BoxGeometry(1, 1, 1);
  buildingGeo.translate(0, 0.5, 0);
  const buildings = new InstancedMesh(buildingGeo, facade, 56);
  buildings.receiveShadow = true;
  buildings.castShadow = true;
  const dummy = new Object3D();
  const palette = ['#e7b089', '#f3e2c8', '#d86b52', '#efd27a', '#8fbfa3', '#f0c2ae'];
  for (let index = 0; index < 56; index += 1) {
    const t = (index % 28) / 27;
    const side = index < 28 ? -1 : 1;
    const frame = routeFrame(t);
    const lateral = side * (7.2 + (index % 3) * 1.4);
    const height = 1.6 + ((index * 13) % 8) * 0.42;
    dummy.position.set(frame.x + frame.rx * lateral, 0, frame.z + frame.rz * lateral);
    dummy.scale.set(1.8 + (index % 3) * 0.35, height, 1.7 + (index % 2));
    dummy.rotation.y = Math.atan2(frame.tx, frame.tz);
    dummy.updateMatrix();
    buildings.setMatrixAt(index, dummy.matrix);
    buildings.setColorAt(index, new Color(palette[index % palette.length]));
  }
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  scene.add(buildings);

  for (let t = 0.04; t < 0.98; t += 0.09) {
    const frame = routeFrame(t);
    for (const side of [-1, 1]) {
      const pole = new Mesh(new CylinderGeometry(0.05, 0.07, 2.1, 6), rubber);
      pole.position.set(frame.x + frame.rx * side * 4.5, 1.05, frame.z + frame.rz * side * 4.5);
      pole.castShadow = true;
      const bulb = new Mesh(new SphereGeometry(0.14, 8, 8), lampMat);
      bulb.position.set(frame.x + frame.rx * side * 4.5, 2.15, frame.z + frame.rz * side * 4.5);
      scene.add(pole, bulb);
      const tree = new Group();
      const stem = new Mesh(new CylinderGeometry(0.1, 0.14, 0.55, 6), trunk);
      stem.position.y = 0.28;
      const top = new Mesh(new SphereGeometry(0.55, 8, 7), leaf);
      top.position.y = 0.95;
      tree.add(stem, top);
      tree.position.set(frame.x + frame.rx * side * 8.2, 0, frame.z + frame.rz * side * 8.2);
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

  const labels = ['START', 'KOLLEX', 'WORK', 'CAREER', 'SKILLS', 'CONTACT'];
  const pads: { mesh: Mesh; material: MeshStandardMaterial; x: number; z: number }[] = [];
  const beacons: MeshStandardMaterial[] = [];
  const wood = new MeshStandardMaterial({ color: '#f2d7b0', roughness: 0.7 });
  const stone = new MeshStandardMaterial({ color: '#d9d3c7', roughness: 0.72 });
  labels.forEach((label, index) => {
    const t = index / (labels.length - 1);
    const frame = routeFrame(t);
    const zone = new Group();
    const beacon = new MeshStandardMaterial({
      color: '#b9fbff',
      emissive: '#3ad7ff',
      emissiveIntensity: 0.25,
    });
    beacons.push(beacon);
    const board = new Mesh(
      new BoxGeometry(2.3, 0.58, 0.08),
      new MeshStandardMaterial({ map: signTexture(label), roughness: 0.55 }),
    );
    board.position.set(0, 2.15, 0.2);
    const lamp = new Mesh(new SphereGeometry(0.16, 10, 8), beacon);
    lamp.position.set(0, 2.85, 0);
    if (index === 0 || index === 5) {
      const left = new Mesh(new BoxGeometry(0.28, 2.8, 0.28), index === 5 ? kerbWhite : wood);
      const right = new Mesh(new BoxGeometry(0.28, 2.8, 0.28), index === 5 ? kerbRed : wood);
      left.position.set(-2.9, 1.4, 0);
      right.position.set(2.9, 1.4, 0);
      const beam = new Mesh(new BoxGeometry(6.1, 0.22, 0.3), wood);
      beam.position.y = 2.75;
      zone.add(left, right, beam);
      for (let cell = 0; cell < 8; cell += 1) {
        const flag = new Mesh(new BoxGeometry(0.7, 0.18, 0.04), cell % 2 ? kerbRed : kerbWhite);
        flag.position.set(-2.45 + cell * 0.7, 2.45, 0.22);
        zone.add(flag);
      }
    } else if (index === 1) {
      const archL = new Mesh(new BoxGeometry(0.32, 3.4, 0.32), stone);
      const archR = new Mesh(new BoxGeometry(0.32, 3.4, 0.32), stone);
      archL.position.set(-2.4, 1.7, 0);
      archR.position.set(2.4, 1.7, 0);
      const crown = new Mesh(new BoxGeometry(5.2, 0.28, 0.4), paint);
      crown.position.y = 3.35;
      const billboard = new Mesh(new BoxGeometry(3.4, 1.1, 0.12), beacon);
      billboard.position.set(0, 2.55, 0);
      zone.add(archL, archR, crown, billboard);
    } else if (index === 2) {
      const roof = new Mesh(new BoxGeometry(5.4, 0.16, 3.2), cream);
      roof.position.set(0, 2.2, -1.4);
      const glassPane = new Mesh(new BoxGeometry(4.6, 1.3, 0.08), glass);
      glassPane.position.set(0, 1.35, 0.1);
      zone.add(roof, glassPane);
    } else if (index === 3) {
      const towerA = new Mesh(new BoxGeometry(1.1, 4.2, 1.1), stone);
      const towerB = new Mesh(new BoxGeometry(0.9, 3.1, 0.9), paint);
      towerA.position.set(-3.6, 2.1, -0.4);
      towerB.position.set(3.4, 1.55, -0.2);
      zone.add(towerA, towerB);
    } else {
      const bay = new Mesh(
        new BoxGeometry(4.8, 1.8, 2.4),
        new MeshStandardMaterial({ color: '#243038', roughness: 0.55, metalness: 0.25 }),
      );
      bay.position.set(3.4, 0.9, -0.6);
      const door = new Mesh(
        new BoxGeometry(2.2, 1.2, 0.08),
        new MeshStandardMaterial({ color: '#14c8b8', emissive: '#0a6e66', emissiveIntensity: 0.35 }),
      );
      door.position.set(3.4, 0.7, 0.62);
      zone.add(bay, door);
    }
    zone.add(board, lamp);
    const roadside = index === 2 || index === 3 || index === 4;
    const side = index % 2 === 0 ? 1 : -1;
    const offset = roadside ? 5.6 : 0;
    zone.position.set(frame.x + frame.rx * side * offset, 0, frame.z + frame.rz * side * offset);
    zone.rotation.y = Math.atan2(frame.tx, frame.tz);
    zone.traverse((child) => {
      const mesh = child as Mesh;
      if (mesh.isMesh) mesh.castShadow = true;
    });
    scene.add(zone);

    const padMat = new MeshStandardMaterial({
      color: '#7ee0ff',
      emissive: '#49d0ff',
      emissiveIntensity: 0.2,
      roughness: 0.45,
    });
    const pad = new Mesh(new CircleGeometry(1.35, 20), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(frame.x, 0.075, frame.z);
    pad.receiveShadow = true;
    scene.add(pad);
    pads.push({ mesh: pad, material: padMat, x: frame.x, z: frame.z });
  });

  const cones: ConeState[] = [];
  for (let index = 0; index < 10; index += 1) {
    const frame = routeFrame(0.08 + index * 0.09);
    const side = index % 2 === 0 ? -1 : 1;
    const mesh = new Mesh(new ConeGeometry(0.2, 0.46, 7), coneMat);
    mesh.position.set(frame.x + frame.rx * side * 2.2, 0.23, frame.z + frame.rz * side * 2.2);
    mesh.castShadow = true;
    scene.add(mesh);
    cones.push({ mesh, wobble: side });
  }

  const puffs: Puff[] = [];
  const puffGeo = new SphereGeometry(0.08, 6, 5);
  const puffMat = new MeshStandardMaterial({ color: '#f7f1e8', transparent: true, opacity: 0.7 });
  for (let index = 0; index < 18; index += 1) {
    const mesh = new Mesh(puffGeo, puffMat);
    mesh.visible = false;
    scene.add(mesh);
    puffs.push({ mesh, life: 0, active: false });
  }

  const dust = new Float32Array(70 * 3);
  for (let index = 0; index < 70; index += 1) {
    dust[index * 3] = (index % 9) - 4;
    dust[index * 3 + 1] = 0.4 + (index % 5) * 0.35;
    dust[index * 3 + 2] = -index * 2.8;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(dust, 3));
  const moteMaterial = new PointsMaterial({ color: '#ffe7bf', size: 0.07, transparent: true, opacity: 0.55 });
  scene.add(new Points(dustGeo, moteMaterial));

  const car = new Group();
  const carbon = new MeshStandardMaterial({ color: '#1c2428', roughness: 0.45, metalness: 0.35 });
  const accent = new MeshStandardMaterial({ color: '#14c8b8', roughness: 0.35, emissive: '#0a6e66', emissiveIntensity: 0.25 });
  const add = (mesh: Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    car.add(mesh);
    return mesh;
  };
  add(new Mesh(new BoxGeometry(0.28, 0.12, 0.55), paint), 0, 0.28, -1.35);
  add(new Mesh(new BoxGeometry(1.35, 0.045, 0.28), carbon), 0, 0.2, -1.15);
  add(new Mesh(new BoxGeometry(0.06, 0.22, 0.22), carbon), -0.66, 0.28, -1.15);
  add(new Mesh(new BoxGeometry(0.06, 0.22, 0.22), carbon), 0.66, 0.28, -1.15);
  add(new Mesh(new BoxGeometry(0.62, 0.22, 1.35), paint), 0, 0.32, -0.35);
  add(new Mesh(new BoxGeometry(0.22, 0.16, 0.7), accent), -0.38, 0.3, 0.05);
  add(new Mesh(new BoxGeometry(0.22, 0.16, 0.7), accent), 0.38, 0.3, 0.05);
  add(new Mesh(new BoxGeometry(0.34, 0.16, 0.85), carbon), 0, 0.4, 0.55);
  add(new Mesh(new BoxGeometry(0.16, 0.22, 0.16), carbon), 0, 0.58, 0.15);
  add(new Mesh(new SphereGeometry(0.13, 10, 8), cream), 0, 0.5, -0.15);
  add(new Mesh(new BoxGeometry(0.42, 0.03, 0.42), carbon), 0, 0.56, -0.12);
  add(new Mesh(new BoxGeometry(0.95, 0.035, 0.42), carbon), 0, 0.72, 0.95);
  add(new Mesh(new BoxGeometry(0.04, 0.28, 0.42), carbon), -0.46, 0.58, 0.95);
  add(new Mesh(new BoxGeometry(0.04, 0.28, 0.42), carbon), 0.46, 0.58, 0.95);
  const wheelGeo = new CylinderGeometry(0.26, 0.26, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rearGeo = new CylinderGeometry(0.3, 0.3, 0.32, 12);
  rearGeo.rotateZ(Math.PI / 2);
  const rimMat = new MeshStandardMaterial({ color: '#d7dde6', metalness: 0.7, roughness: 0.25 });
  const wallMat = new MeshStandardMaterial({ color: '#f2efe6', roughness: 0.6 });
  const wheelSpots: { mesh: Mesh; front: boolean }[] = [];
  const placeWheel = (x: number, z: number, front: boolean) => {
    const tire = new Mesh(front ? wheelGeo : rearGeo, rubber);
    const rim = new Mesh(new CylinderGeometry(front ? 0.14 : 0.16, front ? 0.14 : 0.16, front ? 0.24 : 0.34, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    const wall = new Mesh(new CylinderGeometry(front ? 0.25 : 0.29, front ? 0.25 : 0.29, 0.05, 12), wallMat);
    wall.rotation.z = Math.PI / 2;
    tire.add(rim, wall);
    tire.position.set(x, front ? 0.26 : 0.3, z);
    tire.castShadow = true;
    car.add(tire);
    wheelSpots.push({ mesh: tire, front });
  };
  placeWheel(-0.72, -0.85, true);
  placeWheel(0.72, -0.85, true);
  placeWheel(-0.78, 0.78, false);
  placeWheel(0.78, 0.78, false);
  const brakeMat = new MeshStandardMaterial({ color: '#ff4d3a', emissive: '#ff2a22', emissiveIntensity: 0.8 });
  const rain = new Mesh(new BoxGeometry(0.08, 0.08, 0.06), brakeMat);
  rain.position.set(0, 0.62, 1.12);
  car.add(rain);
  const headGlow = new SpotLight('#fff4cc', 0, 14, Math.PI / 6, 0.45, 1);
  headGlow.position.set(0, 0.35, -1.2);
  headGlow.target.position.set(0, 0.15, -8);
  car.add(headGlow, headGlow.target);
  const tail = new PointLight('#ff3b30', 0.2, 3.5);
  tail.position.set(0, 0.45, 1.05);
  const underglow = new PointLight('#1ee0c8', 0, 2.2);
  underglow.position.set(0, 0.12, 0);
  car.add(tail, underglow);
  scene.add(car);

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
    roadMat.color.set(day ? '#8d93a0' : '#6a7384');
    paint.emissive.set(day ? '#000000' : '#6a140c');
    paint.emissiveIntensity = day ? 0 : 0.45;
    leaf.color.set(day ? '#3aaa55' : '#1c6b42');
    lampMat.emissiveIntensity = day ? 0.05 : 1.5;
    headGlow.intensity = day ? 0 : 4;
    tail.intensity = day ? 0.05 : 0.7;
    underglow.intensity = day ? 0 : 0.8;
    facade.map = day ? dayWindows : nightWindows;
    facade.needsUpdate = true;
    for (const pad of pads) {
      pad.material.color.set(day ? '#ffb46b' : '#49d6ff');
      pad.material.emissive.set(day ? '#ff8a3d' : '#39c8ff');
    }
  };

  const update = (progress: number, steer: number, boosting: boolean, dt: number) => {
    const previous = shown;
    shown += (Math.min(1, Math.max(0, progress)) - shown) * Math.min(1, dt * 6);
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
    brakeMat.emissiveIntensity = delta < -0.0004 ? 2.2 : scheme === 'dark' ? 0.45 : 0.15;
    tail.intensity = delta < -0.0004 ? 1.4 : scheme === 'dark' ? 0.4 : 0.05;

    const camGoal = new Vector3(
      frame.x - frame.tx * 6.4 + frame.rx * 7.4,
      4.8,
      frame.z - frame.tz * 6.4 + frame.rz * 7.4,
    );
    camera.position.lerp(camGoal, Math.min(1, dt * 2.4));
    camera.lookAt(frame.x + frame.tx * 1.4, 0.45, frame.z + frame.tz * 1.4);

    sun.position.set(frame.x + (scheme === 'light' ? 12 : 4), scheme === 'light' ? 18 : 10, frame.z + 8);
    sun.target.position.set(frame.x, 0, frame.z);
    sunOrb.position.set(frame.x + 16, 12, frame.z - 18);

    for (const cone of cones) {
      const dx = cone.mesh.position.x - car.position.x;
      const dz = cone.mesh.position.z - car.position.z;
      const close = dx * dx + dz * dz < 2.4;
      cone.mesh.rotation.z = close ? Math.sin(clock * 14) * 0.55 * cone.wobble : 0;
    }

    pads.forEach((pad, index) => {
      const dx = pad.x - car.position.x;
      const dz = pad.z - car.position.z;
      const near = dx * dx + dz * dz < 18;
      const pulse = 0.85 + Math.sin(clock * 5.5) * 0.35;
      pad.material.emissiveIntensity = near ? (scheme === 'light' ? 0.55 : 1.6) * pulse : scheme === 'light' ? 0.08 : 0.22;
      const beacon = beacons[index];
      if (beacon) beacon.emissiveIntensity = near ? 1.15 * pulse : 0.18;
    });

    if (speed > 0.15) {
      const puff = puffs.find((item) => !item.active);
      if (puff) {
        puff.active = true;
        puff.life = 0.45;
        puff.mesh.visible = true;
        puff.mesh.position.set(car.position.x, 0.2, car.position.z + 0.9);
        puff.mesh.scale.setScalar(0.4);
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
