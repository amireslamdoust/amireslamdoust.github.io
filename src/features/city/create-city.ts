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

const PATH_LENGTH = 210;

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

function routePoint(t: number): { x: number; z: number } {
  const clamped = Math.min(1, Math.max(0, t));
  return {
    x: Math.sin(clamped * Math.PI * 1.5) * 5.5,
    z: -clamped * PATH_LENGTH,
  };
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

  const ground = new Mesh(new PlaneGeometry(180, 300), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -PATH_LENGTH / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  const road = new Mesh(new BoxGeometry(7.4, 0.06, PATH_LENGTH + 20), roadMat);
  road.position.set(0, 0.03, -PATH_LENGTH / 2 + 4);
  road.receiveShadow = true;
  scene.add(road);

  for (let z = 6; z > -PATH_LENGTH; z -= 3.6) {
    const x = Math.sin((-z / PATH_LENGTH) * Math.PI * 1.5) * 5.5;
    const mark = new Mesh(new BoxGeometry(0.14, 0.02, 1.05), dash);
    mark.position.set(x, 0.07, z);
    mark.receiveShadow = true;
    scene.add(mark);
    if (Math.round(z) % 11 === 0) {
      const bump = new Mesh(new BoxGeometry(6.2, 0.05, 0.28), cream);
      bump.position.set(x, 0.08, z + 1.4);
      bump.receiveShadow = true;
      scene.add(bump);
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
    const point = routePoint(t);
    const height = 1.6 + ((index * 13) % 8) * 0.42;
    dummy.position.set(point.x + side * (6.2 + (index % 3) * 1.3), 0, point.z + ((index % 5) - 2));
    dummy.scale.set(1.8 + (index % 3) * 0.35, height, 1.7 + (index % 2));
    dummy.rotation.y = side * 0.08;
    dummy.updateMatrix();
    buildings.setMatrixAt(index, dummy.matrix);
    buildings.setColorAt(index, new Color(palette[index % palette.length]));
  }
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  scene.add(buildings);

  for (let t = 0.04; t < 0.98; t += 0.09) {
    const point = routePoint(t);
    for (const side of [-1, 1]) {
      const pole = new Mesh(new CylinderGeometry(0.05, 0.07, 2.1, 6), rubber);
      pole.position.set(point.x + side * 4.1, 1.05, point.z);
      pole.castShadow = true;
      const bulb = new Mesh(new SphereGeometry(0.14, 8, 8), lampMat);
      bulb.position.set(point.x + side * 4.1, 2.15, point.z);
      scene.add(pole, bulb);
      const tree = new Group();
      const stem = new Mesh(new CylinderGeometry(0.1, 0.14, 0.55, 6), trunk);
      stem.position.y = 0.28;
      const top = new Mesh(new SphereGeometry(0.55, 8, 7), leaf);
      top.position.y = 0.95;
      tree.add(stem, top);
      tree.position.set(point.x + side * 6.4, 0, point.z + 1.6);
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
  labels.forEach((label, index) => {
    const t = index / (labels.length - 1);
    const point = routePoint(t);
    const arch = new Group();
    const pillar = new BoxGeometry(0.22, 2.3, 0.22);
    const wood = new MeshStandardMaterial({ color: '#f2d7b0', roughness: 0.7 });
    const left = new Mesh(pillar, wood);
    const right = new Mesh(pillar, wood);
    left.position.set(-2.6, 1.15, 0);
    right.position.set(2.6, 1.15, 0);
    const beam = new Mesh(new BoxGeometry(5.6, 0.22, 0.22), wood);
    beam.position.y = 2.3;
    const board = new Mesh(
      new BoxGeometry(2.2, 0.62, 0.08),
      new MeshStandardMaterial({ map: signTexture(label), roughness: 0.6 }),
    );
    board.position.y = 1.85;
    arch.add(left, right, beam, board);
    arch.position.set(point.x, 0, point.z - 6);
    arch.traverse((child) => {
      const mesh = child as Mesh;
      if (mesh.isMesh) mesh.castShadow = true;
    });
    scene.add(arch);

    const padMat = new MeshStandardMaterial({
      color: '#7ee0ff',
      emissive: '#49d0ff',
      emissiveIntensity: 0.2,
      roughness: 0.45,
    });
    const pad = new Mesh(new CircleGeometry(1.35, 20), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(point.x, 0.075, point.z);
    pad.receiveShadow = true;
    scene.add(pad);
    pads.push({ mesh: pad, material: padMat, x: point.x, z: point.z });

    for (let stripe = -1.1; stripe <= 1.1; stripe += 0.38) {
      const band = new Mesh(new BoxGeometry(0.18, 0.02, 1.2), dash);
      band.position.set(point.x + stripe, 0.08, point.z + 2.4);
      scene.add(band);
    }
  });

  const cones: ConeState[] = [];
  for (let index = 0; index < 10; index += 1) {
    const point = routePoint(0.08 + index * 0.09);
    const side = index % 2 === 0 ? -1 : 1;
    const mesh = new Mesh(new ConeGeometry(0.2, 0.46, 7), coneMat);
    mesh.position.set(point.x + side * 2.05, 0.23, point.z);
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
  const body = new Mesh(new BoxGeometry(1.15, 0.38, 2.05), paint);
  body.position.y = 0.48;
  body.castShadow = true;
  const cabin = new Mesh(new BoxGeometry(0.92, 0.36, 0.95), glass);
  cabin.position.set(0, 0.8, -0.05);
  cabin.castShadow = true;
  const wheelGeo = new CylinderGeometry(0.22, 0.22, 0.16, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelSpots: { mesh: Mesh; front: boolean }[] = [];
  for (const x of [-0.52, 0.52]) {
    for (const z of [-0.68, 0.68]) {
      const wheel = new Mesh(wheelGeo, rubber);
      wheel.position.set(x, 0.22, z);
      wheel.castShadow = true;
      car.add(wheel);
      wheelSpots.push({ mesh: wheel, front: z < 0 });
    }
  }
  const brakeMat = new MeshStandardMaterial({ color: '#ff4d3a', emissive: '#ff2a22', emissiveIntensity: 0.25 });
  for (const x of [-0.38, 0.38]) {
    const brake = new Mesh(new BoxGeometry(0.16, 0.1, 0.06), brakeMat);
    brake.position.set(x, 0.48, 1.02);
    car.add(brake);
    const head = new Mesh(
      new BoxGeometry(0.16, 0.1, 0.06),
      new MeshStandardMaterial({ color: '#fff6d2', emissive: '#fff1c2', emissiveIntensity: 1.5 }),
    );
    head.position.set(x, 0.5, -1.02);
    car.add(head);
  }
  const headGlow = new SpotLight('#fff4cc', 0, 14, Math.PI / 6, 0.45, 1);
  headGlow.position.set(0, 0.55, -1.05);
  headGlow.target.position.set(0, 0.2, -8);
  car.add(headGlow, headGlow.target);
  const tail = new PointLight('#ff3b30', 0.2, 3.5);
  tail.position.set(0, 0.5, 1.1);
  car.add(body, cabin, tail);
  scene.add(car);

  const sunOrb = new Mesh(
    new SphereGeometry(1.8, 18, 14),
    new MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb703', emissiveIntensity: 1.5 }),
  );
  sunOrb.position.set(18, 14, -28);
  scene.add(sunOrb);

  let shown = 0;
  let clock = 0;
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
    scene.fog = new Fog(day ? '#f3e0bf' : '#0b1020', day ? 22 : 14, day ? 90 : 62);
    renderer.setClearColor(day ? '#9ed4f2' : '#0b1020', 1);
    renderer.toneMappingExposure = day ? 1.18 : 1.02;
    hemi.color.set(day ? '#fff1d0' : '#8ea4c8');
    hemi.groundColor.set(day ? '#c4a574' : '#141018');
    hemi.intensity = day ? 1.25 : 0.45;
    sun.color.set(day ? '#ffe0a3' : '#9eb0c8');
    sun.intensity = day ? 2.8 : 0.35;
    sunOrb.visible = day;
    groundMat.color.set(day ? '#e7c99a' : '#141820');
    roadMat.color.set(day ? '#8d93a0' : '#242833');
    leaf.color.set(day ? '#3aaa55' : '#1c6b42');
    lampMat.emissiveIntensity = day ? 0.05 : 1.5;
    headGlow.intensity = day ? 0 : 6;
    tail.intensity = day ? 0.05 : 0.45;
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
    const point = routePoint(shown);
    const ahead = routePoint(Math.min(1, shown + 0.012));
    const yaw = Math.atan2(ahead.x - point.x, ahead.z - point.z);
    const delta = shown - previous;
    const speed = Math.abs(delta) / Math.max(dt, 0.001);
    clock += dt;
    const bounce = Math.sin(clock * (boosting ? 16 : 10)) * (0.02 + Math.min(0.05, speed * 0.4));
    car.position.set(point.x + steer * 0.8, 0.02 + bounce, point.z);
    car.rotation.y = yaw + steer * 0.45;
    car.rotation.z = -steer * 0.12;
    car.rotation.x = -Math.max(-0.12, Math.min(0.12, delta * 40));
    const spin = delta * PATH_LENGTH * 1.7;
    for (const wheel of wheelSpots) {
      wheel.mesh.rotation.x -= spin;
      if (wheel.front) wheel.mesh.rotation.y = -steer * 0.35;
    }
    brakeMat.emissiveIntensity = delta < -0.0004 ? 2.2 : scheme === 'dark' ? 0.45 : 0.15;
    tail.intensity = delta < -0.0004 ? 1.4 : scheme === 'dark' ? 0.4 : 0.05;

    const camGoal = new Vector3(point.x + 7.2, 6.6, point.z + 8.4);
    camera.position.lerp(camGoal, 1 - Math.pow(0.02, dt));
    camera.lookAt(point.x, 0.7, point.z - 3.5);

    sun.position.set(point.x + (scheme === 'light' ? 12 : 4), scheme === 'light' ? 18 : 10, point.z + 8);
    sun.target.position.set(point.x, 0, point.z);
    sunOrb.position.set(point.x + 16, 12, point.z - 18);

    for (const cone of cones) {
      const dx = cone.mesh.position.x - car.position.x;
      const dz = cone.mesh.position.z - car.position.z;
      const close = dx * dx + dz * dz < 2.4;
      cone.mesh.rotation.z = close ? Math.sin(clock * 14) * 0.55 * cone.wobble : 0;
    }

    for (const pad of pads) {
      const dx = pad.x - car.position.x;
      const dz = pad.z - car.position.z;
      const near = dx * dx + dz * dz < 10;
      pad.material.emissiveIntensity = near ? (scheme === 'light' ? 0.7 : 1.8) : scheme === 'light' ? 0.08 : 0.25;
    }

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
