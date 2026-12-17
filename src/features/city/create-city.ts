import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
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
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';

const PATH_LENGTH = 220;

export interface CityScene {
  update: (progress: number, steer: number, boosting: boolean, dt: number) => void;
  resize: (width: number, height: number) => void;
  setScheme: (scheme: 'light' | 'dark') => void;
  stars: () => number;
  dispose: () => void;
}

interface ConeState {
  mesh: Mesh;
  knocked: boolean;
  spin: number;
}

interface StarState {
  mesh: Mesh;
  taken: boolean;
  baseY: number;
}

function routePoint(t: number): { x: number; z: number } {
  const clamped = Math.min(1, Math.max(0, t));
  return {
    x: Math.sin(clamped * Math.PI * 2) * 7,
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
  context.fillStyle = mode === 'day' ? '#d7e7f4' : '#243044';
  context.fillRect(0, 0, 64, 96);
  for (let y = 6; y < 96; y += 12) {
    for (let x = 5; x < 64; x += 9) {
      const lit = ((x * 13 + y * 7) % 10) > 3;
      if (mode === 'day') {
        context.fillStyle = lit ? '#f4fbff' : '#b7c9d8';
      } else {
        context.fillStyle = lit ? ((x + y) % 16 > 8 ? '#ffd7a1' : '#9ad7ff') : '#1a2433';
      }
      context.fillRect(x, y, 5, 7);
    }
  }
  texture.needsUpdate = true;
  return texture;
}

function labelTexture(label: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  if (!context) return texture;
  context.fillStyle = '#101820';
  context.fillRect(0, 0, 256, 96);
  context.strokeStyle = '#7ddef2';
  context.lineWidth = 8;
  context.strokeRect(6, 6, 244, 84);
  context.fillStyle = '#f4f1ea';
  context.font = '700 42px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, 128, 50);
  texture.needsUpdate = true;
  return texture;
}

export function mountCity(canvas: HTMLCanvasElement): CityScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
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
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(new Color('#07101c'), 1);

  const scene = new Scene();
  scene.fog = new Fog('#07101c', 18, 78);
  scene.background = new Color('#07101c');

  const camera = new PerspectiveCamera(48, 1, 0.1, 180);

  const hemi = new HemisphereLight('#b9d4ff', '#1a120c', 0.85);
  scene.add(hemi);
  const sun = new DirectionalLight('#fff1d6', 1.15);
  sun.position.set(18, 26, 8);
  scene.add(sun);
  const sunBody = new Mesh(
    new SphereGeometry(2.4, 20, 14),
    new MeshStandardMaterial({ color: '#ffe7a3', emissive: '#ffd56a', emissiveIntensity: 1.3 }),
  );
  sunBody.position.set(22, 16, -36);
  scene.add(sunBody);

  const dayWindows = windowTexture('day');
  const nightWindows = windowTexture('night');
  const facade = new MeshStandardMaterial({ map: nightWindows, color: '#ffffff', roughness: 0.72 });
  const roadMat = new MeshStandardMaterial({ color: '#1a2333', roughness: 0.9 });
  const groundMat = new MeshStandardMaterial({ color: '#121a28', roughness: 1 });
  const paint = new MeshStandardMaterial({ color: '#3c7dff', roughness: 0.38, metalness: 0.08 });
  const glass = new MeshStandardMaterial({ color: '#8ec9e6', roughness: 0.18, metalness: 0.15 });
  const dark = new MeshStandardMaterial({ color: '#14181f', roughness: 0.5 });
  const leaf = new MeshStandardMaterial({ color: '#2f8f5b', roughness: 0.8 });
  const trunk = new MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.9 });
  const emissive = new MeshStandardMaterial({ color: '#9be7ff', emissive: '#7ddef2', emissiveIntensity: 1.4, roughness: 0.4 });
  const lamp = new MeshStandardMaterial({ color: '#ffe1a8', emissive: '#ffd27a', emissiveIntensity: 1.6 });
  const starMat = new MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffbf47', emissiveIntensity: 0.8, roughness: 0.35 });
  const coneMat = new MeshStandardMaterial({ color: '#ff7a3c', roughness: 0.55 });

  const ground = new Mesh(new PlaneGeometry(160, 320), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -PATH_LENGTH / 2);
  scene.add(ground);

  const road = new Mesh(new BoxGeometry(8.2, 0.08, PATH_LENGTH + 24), roadMat);
  road.position.set(0, 0.04, -PATH_LENGTH / 2 + 6);
  scene.add(road);

  const dash = new MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 });
  for (let z = 8; z > -PATH_LENGTH; z -= 4.2) {
    const x = Math.sin((-z / PATH_LENGTH) * Math.PI * 2) * 7;
    const mark = new Mesh(new BoxGeometry(0.16, 0.02, 1.3), dash);
    mark.position.set(x, 0.09, z);
    scene.add(mark);
  }

  const buildingGeo = new BoxGeometry(1, 1, 1);
  buildingGeo.translate(0, 0.5, 0);
  const buildings = new InstancedMesh(buildingGeo, facade, 70);
  const dummy = new Object3D();
  let instance = 0;
  for (let index = 0; index < 70; index += 1) {
    const t = (index % 35) / 34;
    const side = index < 35 ? -1 : 1;
    const point = routePoint(t);
    const height = 2.2 + ((index * 17) % 9) * 0.55;
    const depth = 2.4 + (index % 3);
    dummy.position.set(point.x + side * (7.5 + (index % 4)), 0, point.z);
    dummy.scale.set(2.2 + (index % 3) * 0.4, height, depth);
    dummy.rotation.y = side * 0.04;
    dummy.updateMatrix();
    buildings.setMatrixAt(instance, dummy.matrix);
    if (index % 5 === 0) buildings.setColorAt(instance, new Color('#c47a58'));
    else if (index % 4 === 0) buildings.setColorAt(instance, new Color('#6ea8b0'));
    else buildings.setColorAt(instance, new Color('#d5deea'));
    instance += 1;
  }
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  scene.add(buildings);

  for (let t = 0.02; t < 1; t += 0.08) {
    const point = routePoint(t);
    for (const side of [-1, 1]) {
      const pole = new Mesh(new CylinderGeometry(0.06, 0.08, 2.4, 6), dark);
      pole.position.set(point.x + side * 4.4, 1.2, point.z);
      const bulb = new Mesh(new BoxGeometry(0.28, 0.16, 0.28), lamp);
      bulb.position.set(point.x + side * 4.4, 2.45, point.z);
      scene.add(pole, bulb);
      if (side === 1 && t < 0.2) {
        const treeTop = new Mesh(new ConeGeometry(0.7, 1.5, 6), leaf);
        treeTop.position.set(point.x + side * 6.2, 1.7, point.z + 2);
        const treeTrunk = new Mesh(new CylinderGeometry(0.12, 0.16, 0.7, 6), trunk);
        treeTrunk.position.set(point.x + side * 6.2, 0.35, point.z + 2);
        scene.add(treeTop, treeTrunk);
      }
    }
  }

  const labels = ['KOLLEX', 'LENDIS', 'BOOKING', 'PARAND', 'EUROPE'];
  labels.forEach((label, index) => {
    const t = index / (labels.length - 1);
    const point = routePoint(t);
    const arch = new Group();
    const pillarGeo = new BoxGeometry(0.28, 2.6, 0.28);
    const left = new Mesh(pillarGeo, emissive);
    const right = new Mesh(pillarGeo, emissive);
    left.position.set(-3.1, 1.3, 0);
    right.position.set(3.1, 1.3, 0);
    const beam = new Mesh(new BoxGeometry(6.6, 0.28, 0.28), emissive);
    beam.position.y = 2.6;
    const sign = new Mesh(
      new BoxGeometry(2.4, 0.7, 0.08),
      new MeshStandardMaterial({ map: labelTexture(label), roughness: 0.6 }),
    );
    sign.position.y = 2.15;
    arch.add(left, right, beam, sign);
    arch.position.set(point.x, 0, point.z - 9);
    scene.add(arch);

    for (let stripe = -1.2; stripe <= 1.2; stripe += 0.4) {
      const band = new Mesh(new BoxGeometry(0.22, 0.02, 1.5), dash);
      band.position.set(point.x + stripe, 0.1, point.z + 3.2);
      scene.add(band);
    }
  });

  const cones: ConeState[] = [];
  for (let index = 0; index < 14; index += 1) {
    const t = 0.06 + index * 0.065;
    const point = routePoint(t);
    const side = index % 2 === 0 ? -1 : 1;
    const mesh = new Mesh(new ConeGeometry(0.22, 0.48, 7), coneMat);
    mesh.position.set(point.x + side * 2.15, 0.24, point.z);
    scene.add(mesh);
    cones.push({ mesh, knocked: false, spin: side });
  }

  const stars: StarState[] = [];
  for (let index = 0; index < 8; index += 1) {
    const t = 0.1 + index * 0.1;
    const point = routePoint(t);
    const mesh = new Mesh(new BoxGeometry(0.28, 0.28, 0.28), starMat);
    mesh.position.set(point.x + (index % 2 === 0 ? 1.1 : -1.1), 0.9, point.z);
    scene.add(mesh);
    stars.push({ mesh, taken: false, baseY: 0.9 });
  }

  const dust = new Float32Array(90 * 3);
  for (let index = 0; index < 90; index += 1) {
    dust[index * 3] = (index % 10) - 5;
    dust[index * 3 + 1] = (index % 7) * 0.4 + 0.4;
    dust[index * 3 + 2] = -index * 2.4;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(dust, 3));
  const moteMaterial = new PointsMaterial({ color: '#d7f4ff', size: 0.08, transparent: true, opacity: 0.7 });
  const motes = new Points(dustGeo, moteMaterial);
  scene.add(motes);

  const car = new Group();
  const body = new Mesh(new BoxGeometry(1.25, 0.42, 2.15), paint);
  body.position.y = 0.5;
    const cabin = new Mesh(new BoxGeometry(0.96, 0.34, 0.95), glass);
  cabin.position.set(0, 0.86, -0.08);
  const wheelGeo = new CylinderGeometry(0.24, 0.24, 0.2, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [-1, 1].flatMap((x) =>
    [-0.72, 0.72].map((z) => {
      const wheel = new Mesh(wheelGeo, dark);
      wheel.position.set(x * 0.62, 0.24, z);
      return wheel;
    }),
  );
  const headMat = new MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff1c9', emissiveIntensity: 2 });
  const brakeMat = new MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff2d2d', emissiveIntensity: 0.35 });
  const headlights = [-0.38, 0.38].map((x) => {
    const light = new Mesh(new BoxGeometry(0.18, 0.12, 0.08), headMat);
    light.position.set(x, 0.52, -1.1);
    return light;
  });
  const brakes = [-0.4, 0.4].map((x) => {
    const light = new Mesh(new BoxGeometry(0.16, 0.12, 0.06), brakeMat);
    light.position.set(x, 0.5, 1.08);
    return light;
  });
  const steerWheel = new Mesh(new CylinderGeometry(0.12, 0.12, 0.04, 8), dark);
  steerWheel.rotation.x = Math.PI / 2.4;
  steerWheel.position.set(0.28, 0.78, -0.15);
  const headGlow = new PointLight('#fff4cc', 0.55, 6);
  headGlow.position.set(0, 0.5, -1.3);
  car.add(body, cabin, steerWheel, headGlow, ...wheels, ...headlights, ...brakes);
  scene.add(car);

  const look = new Vector3();
  let shown = 0;
  let collected = 0;
  let clock = 0;

  const resize = (width: number, height: number) => {
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const update = (progress: number, steer: number, boosting: boolean, dt: number) => {
    const previous = shown;
    shown += (Math.min(1, Math.max(0, progress)) - shown) * Math.min(1, dt * 5);
    const point = routePoint(shown);
    const next = routePoint(Math.min(1, shown + 0.01));
    const yaw = Math.atan2(next.x - point.x, next.z - point.z);
    const speed = Math.abs(shown - previous) / Math.max(dt, 0.001);
    clock += dt;
    car.position.set(point.x + steer * 1.35, 0.04 + Math.sin(clock * 9) * 0.025 * (0.35 + Math.min(1, speed * 4)), point.z);
    car.rotation.y = yaw + steer * 0.35;
    car.rotation.z = -steer * 0.08;
    const spin = (shown - previous) * PATH_LENGTH;
    for (const wheel of wheels) wheel.rotation.x -= spin * 1.6;
    steerWheel.rotation.z = -steer * 0.6;
    brakeMat.emissiveIntensity = shown < previous ? 1.8 : 0.3;
    headGlow.intensity = boosting ? 2.4 : 1.3;

    const cam = routePoint(Math.max(0, shown - 0.035));
    camera.position.lerp(new Vector3(cam.x * 0.55 + steer * 0.35, boosting ? 3.8 : 4.6, cam.z + 13), 1 - Math.pow(0.001, dt));
    look.set(point.x, 1.1, point.z - 6);
    camera.lookAt(look);

    for (const cone of cones) {
      const dx = cone.mesh.position.x - car.position.x;
      const dz = cone.mesh.position.z - car.position.z;
      if (!cone.knocked && dx * dx + dz * dz < 1.7) {
        cone.knocked = true;
      }
      if (cone.knocked && cone.mesh.rotation.z < 1.2) {
        cone.mesh.rotation.z += dt * 3 * cone.spin;
        cone.mesh.position.x += cone.spin * dt * 0.8;
      }
    }

    for (const star of stars) {
      if (star.taken) continue;
      star.mesh.rotation.y += dt * 1.4;
      star.mesh.position.y = star.baseY + Math.sin(clock * 2 + star.mesh.position.z) * 0.08;
      const dx = star.mesh.position.x - car.position.x;
      const dz = star.mesh.position.z - car.position.z;
      if (dx * dx + dz * dz < 1.8) {
        star.taken = true;
        star.mesh.visible = false;
        collected += 1;
      }
    }

    const positions = dustGeo.getAttribute('position');
    for (let index = 0; index < 90; index += 1) {
      let z = positions.getZ(index) + dt * (boosting ? 8 : 1.5);
      if (z > 6) z = -PATH_LENGTH;
      positions.setZ(index, z);
    }
    positions.needsUpdate = true;

    moteMaterial.opacity = boosting ? 0.95 : 0.7;
    moteMaterial.size = boosting ? 0.12 : 0.08;

    renderer.render(scene, camera);
  };

  const dispose = () => {
    renderer.dispose();
    scene.traverse((object: Object3D) => {
      const mesh = object as Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material as Material | Material[] | undefined;
      if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
      else material?.dispose();
    });
  };

  const setScheme = (scheme: 'light' | 'dark') => {
    const day = scheme === 'light';
    const sky = day ? '#8ec8f5' : '#07101c';
    scene.background = new Color(sky);
    scene.fog = new Fog(day ? '#c5e4fb' : '#07101c', day ? 26 : 18, day ? 120 : 78);
    renderer.setClearColor(sky, 1);
    renderer.toneMappingExposure = day ? 1.22 : 1.05;
    hemi.color.set(day ? '#fff4d8' : '#9eb6d8');
    hemi.groundColor.set(day ? '#8eaa62' : '#1a120c');
    hemi.intensity = day ? 1.45 : 0.72;
    sun.color.set(day ? '#fff6c9' : '#c9d7ea');
    sun.intensity = day ? 2.6 : 0.55;
    sunBody.visible = day;
    groundMat.color.set(day ? '#7eae62' : '#121a28');
    roadMat.color.set(day ? '#6a7380' : '#1a2333');
    dash.color.set(day ? '#f7f4ee' : '#d5d0c6');
    leaf.color.set(day ? '#3cb564' : '#1f6a45');
    lamp.emissiveIntensity = day ? 0.02 : 1.6;
    emissive.emissiveIntensity = day ? 0.2 : 1.4;
    headGlow.intensity = day ? 0.02 : 0.7;
    facade.map = day ? dayWindows : nightWindows;
    facade.needsUpdate = true;
  };

  setScheme('dark');
  update(0, 0, false, 0.016);

  return {
    update,
    resize,
    setScheme,
    stars: () => collected,
    dispose,
  };
}
