import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import GUI from 'lil-gui';

// This is deliberately independent of persian_cat.js. The lab's mannequin,
// grooming controls, and generated coat can be iterated without changing the
// production cat until a fur treatment is approved.

const status = (message) => { document.getElementById('status').textContent = message; };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6efdf);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.01, 10);
camera.position.set(0.82, 0.5, 1.3);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.32, 0.015);
controls.enableDamping = true;
controls.dampingFactor = 0.08;

scene.add(new THREE.HemisphereLight(0xfff8ee, 0xa69a89, 1.65));
const key = new THREE.DirectionalLight(0xffffff, 2.25);
key.position.set(-0.45, 1.0, 0.9);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffdfbd, 0.65);
fill.position.set(0.8, 0.35, -0.55);
scene.add(fill);
const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 64), new THREE.MeshStandardMaterial({ color: 0xe8ddce, roughness: 1 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0.002;
scene.add(floor);

const params = {
  furColour: '#f4efe8',
  undercoatColour: '#d8cfc4',
  macroLocks: true,
  mesoClumps: true,
  shellFur: true,
  microFuzz: true,
  macroAmount: 0.65,
  mesoAmount: 1.05,
  shellLayers: 6,
  shellAmount: 0.12,
  microAmount: 1,
  furLength: 1,
  chestLayers: 4,
  chestFlowSweep: 0.3,
  seed: 18,
  ...Object.fromEntries(['cheeks', 'neck', 'chest', 'body', 'belly', 'legs', 'feet', 'tail'].map((name) => [name, {
    density: name === 'chest' ? 1.15 : name === 'body' ? 0.8 : 0.72,
    length: name === 'chest' ? 1.15 : name === 'body' ? 0.72 : 0.78,
    clumpSize: name === 'chest' ? 1.2 : 1,
  }])),
};

const coatMaterial = () => new THREE.MeshStandardMaterial({ color: new THREE.Color(params.furColour), roughness: 0.92 });
let furMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, metalness: 0, side: THREE.DoubleSide });
let fuzzMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(params.furColour), roughness: 0.88, side: THREE.DoubleSide });
let activeCoatMaterial = null;
const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x594840, roughness: 0.72 });
const pinkMaterial = new THREE.MeshStandardMaterial({ color: 0xd7a0a5, roughness: 0.62 });
const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x9c805e, roughness: 0.32 });
const blackMaterial = new THREE.MeshStandardMaterial({ color: 0x302522, roughness: 0.4 });
const unitSphere = new THREE.SphereGeometry(1, 28, 20);

let catRoot;
let buildTimeMs = 0;

function seeded(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function addSphere(parent, name, center, radii, material, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(unitSphere, material);
  mesh.name = name;
  mesh.position.set(...center);
  mesh.scale.set(...radii);
  mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

function addLine(parent, name, points, material, radius = 0.0022) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 6, false), material);
  line.name = name;
  parent.add(line);
  return line;
}

function ellipseRegion(name, center, radii, flow, options = {}) {
  const rotation = new THREE.Euler(...(options.rotation || [0, 0, 0]));
  const q = new THREE.Quaternion().setFromEuler(rotation);
  const inverseQ = q.clone().invert();
  const baseRadii = new THREE.Vector3(...radii);
  const coatInflation = options.coatInflation ?? 0.004;
  const r = baseRadii.clone().addScalar(coatInflation);
  return {
    name, center: new THREE.Vector3(...center), radii: r, baseRadii, coatInflation, flow: new THREE.Vector3(...flow),
    rotation, q, inverseQ, macroBase: options.macroBase ?? 5, mesoBase: options.mesoBase ?? 20,
    microBase: options.microBase ?? 170, bellyOnly: options.bellyOnly || false,
    sample(random) {
      let n;
      for (let tries = 0; tries < 20; tries++) {
        const y = random() * 2 - 1;
        const a = random() * Math.PI * 2;
        const radial = Math.sqrt(1 - y * y);
        n = new THREE.Vector3(radial * Math.cos(a), y, radial * Math.sin(a));
        if (!this.bellyOnly || n.y < -0.32) break;
      }
      const localPoint = new THREE.Vector3(n.x * r.x, n.y * r.y, n.z * r.z).applyQuaternion(q);
      const localNormal = new THREE.Vector3(n.x / r.x, n.y / r.y, n.z / r.z).normalize().applyQuaternion(q).normalize();
      return { point: this.center.clone().add(localPoint), normal: localNormal, unit: n, flow: this.flow.clone() };
    },
    walk(sample, distance, lateralDistance = 0) {
      const n0 = sample.unit.clone();
      const sphereFlow = sample.flow.clone().applyQuaternion(this.inverseQ).divide(r);
      sphereFlow.addScaledVector(n0, -sphereFlow.dot(n0));
      if (sphereFlow.lengthSq() < 1e-8) sphereFlow.set(0, 0, -1).addScaledVector(n0, n0.z);
      sphereFlow.normalize();
      const sphereSide = new THREE.Vector3().crossVectors(n0, sphereFlow).normalize();
      const meanRadius = (r.x + r.y + r.z) / 3;
      const angle = distance / meanRadius;
      let unit = n0.clone().multiplyScalar(Math.cos(angle)).addScaledVector(sphereFlow, Math.sin(angle)).normalize();
      if (lateralDistance) {
        const lateralAngle = lateralDistance / meanRadius;
        unit = unit.multiplyScalar(Math.cos(lateralAngle)).addScaledVector(sphereSide, Math.sin(lateralAngle)).normalize();
      }
      const localPointOnSurface = new THREE.Vector3(unit.x * r.x, unit.y * r.y, unit.z * r.z);
      const point = this.center.clone().add(localPointOnSurface.applyQuaternion(this.q));
      const normal = new THREE.Vector3(unit.x / r.x, unit.y / r.y, unit.z / r.z).normalize().applyQuaternion(this.q).normalize();
      const localTangent = n0.clone().multiplyScalar(-Math.sin(angle)).addScaledVector(sphereFlow, Math.cos(angle));
      const tangent = new THREE.Vector3(localTangent.x * r.x, localTangent.y * r.y, localTangent.z * r.z).applyQuaternion(this.q).normalize();
      return { point, normal, tangent };
    },
  };
}

function tailRegion() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.19, -0.24),
    new THREE.Vector3(-0.01, 0.25, -0.36),
    new THREE.Vector3(0.04, 0.4, -0.41),
    new THREE.Vector3(0.08, 0.48, -0.33),
    new THREE.Vector3(0.06, 0.46, -0.23),
  ]);
  const curveLength = curve.getLength();
  return {
    name: 'tail', curve, macroBase: 7, mesoBase: 36, microBase: 300,
    sample(random) {
      const t = 0.04 + random() * 0.92;
      const tangent = curve.getTangentAt(t).normalize();
      const ref = Math.abs(tangent.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(tangent, ref).normalize();
      const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
      const a = random() * Math.PI * 2;
      const radius = 0.034 + 0.026 * Math.sin(Math.PI * t);
      const normal = side.multiplyScalar(Math.cos(a)).add(up.multiplyScalar(Math.sin(a))).normalize();
      return { point: curve.getPointAt(t).addScaledVector(normal, radius), normal, tangent, t, theta: a, flow: tangent.clone() };
    },
    walk(sample, distance, lateralDistance = 0) {
      const t = THREE.MathUtils.clamp(sample.t + distance / curveLength, 0.02, 0.98);
      const tangent = curve.getTangentAt(t).normalize();
      const ref = Math.abs(tangent.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(tangent, ref).normalize();
      const up = new THREE.Vector3().crossVectors(side, tangent).normalize();
      const radius = 0.034 + 0.026 * Math.sin(Math.PI * t);
      const theta = sample.theta + lateralDistance / radius;
      const normal = side.multiplyScalar(Math.cos(theta)).add(up.multiplyScalar(Math.sin(theta))).normalize();
      return { point: curve.getPointAt(t).addScaledVector(normal, radius), normal, tangent };
    },
  };
}

function makeRegions(root) {
  const coat = activeCoatMaterial;
  const body = ellipseRegion('body', [0, 0.205, -0.04], [0.165, 0.155, 0.265], [0, -0.2, -1], { macroBase: 5, mesoBase: 74, microBase: 550 });
  const regions = [
    ellipseRegion('cheeks', [-0.095, 0.425, 0.205], [0.108, 0.092, 0.086], [-0.65, -0.8, 0.1], { coatInflation: 0.005, macroBase: 3, mesoBase: 18, microBase: 180 }),
    ellipseRegion('cheeks', [0.095, 0.425, 0.205], [0.108, 0.092, 0.086], [0.65, -0.8, 0.1], { coatInflation: 0.005, macroBase: 3, mesoBase: 18, microBase: 180 }),
    ellipseRegion('neck', [0, 0.354, 0.11], [0.135, 0.15, 0.125], [0, -1, 0.06], { coatInflation: 0.01, macroBase: 4, mesoBase: 32, microBase: 260 }),
    ellipseRegion('chest', [0, 0.285, 0.1], [0.2, 0.205, 0.2], [0, -1, 0.1], { coatInflation: 0.016, macroBase: 9, mesoBase: 76, microBase: 900 }),
    body,
    ellipseRegion('belly', [0, 0.205, -0.04], [0.168, 0.158, 0.268], [0, -1, -0.5], { coatInflation: 0.005, macroBase: 2, mesoBase: 30, microBase: 240, bellyOnly: true }),
  ];

  // Separate coat regions follow the existing leg/paw placements. They exist
  // only in this disposable mannequin and do not touch the approved cat mesh.
  for (const side of [-1, 1]) {
    const x = side * 0.105;
    const frontLeg = ellipseRegion('legs', [x, 0.135, 0.145], [0.049, 0.105, 0.052], [0, -1, 0.08], { coatInflation: 0.004, rotation: [0, 0, -side * 0.08], macroBase: 2, mesoBase: 12, microBase: 100 });
    const hindLeg = ellipseRegion('legs', [x * 0.95, 0.13, -0.205], [0.058, 0.095, 0.07], [0, -1, -0.08], { coatInflation: 0.004, rotation: [0, 0, side * 0.13], macroBase: 2, mesoBase: 12, microBase: 100 });
    const frontFoot = ellipseRegion('feet', [x, 0.052, 0.18], [0.064, 0.048, 0.075], [0, -0.5, 0.3], { coatInflation: 0.003, macroBase: 1, mesoBase: 12, microBase: 120 });
    const hindFoot = ellipseRegion('feet', [x * 0.95, 0.05, -0.23], [0.067, 0.047, 0.077], [0, -0.5, -0.3], { coatInflation: 0.003, macroBase: 1, mesoBase: 12, microBase: 120 });
    regions.push(frontLeg, hindLeg, frontFoot, hindFoot);
  }
  const tail = tailRegion();
  regions.push(tail);

  // Base anatomy is a continuous-looking set of overlapping plush forms.
  addSphere(root, 'Torso_Core', [0, 0.205, -0.04], [0.165, 0.155, 0.265], coat);
  addSphere(root, 'Chest_Core', [0, 0.285, 0.1], [0.2, 0.205, 0.2], coat);
  addSphere(root, 'Neck_Core', [0, 0.354, 0.11], [0.135, 0.15, 0.125], coat);
  addSphere(root, 'Head_Core', [0, 0.485, 0.105], [0.174, 0.16, 0.15], coat);
  addSphere(root, 'Cheek_Core_L', [-0.095, 0.425, 0.205], [0.108, 0.092, 0.086], coat);
  addSphere(root, 'Cheek_Core_R', [0.095, 0.425, 0.205], [0.108, 0.092, 0.086], coat);
  for (const side of [-1, 1]) {
    const x = side * 0.105;
    addSphere(root, `Foreleg_Core_${side}`, [x, 0.135, 0.145], [0.049, 0.105, 0.052], coat, [0, 0, -side * 0.08]);
    addSphere(root, `Hindleg_Core_${side}`, [x * 0.95, 0.13, -0.205], [0.058, 0.095, 0.07], coat, [0, 0, side * 0.13]);
    addSphere(root, `FrontPaw_Core_${side}`, [x, 0.052, 0.18], [0.064, 0.048, 0.075], coat);
    addSphere(root, `HindPaw_Core_${side}`, [x * 0.95, 0.05, -0.23], [0.067, 0.047, 0.077], coat);
  }
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tail.curve, 48, 0.047, 12, false), coat);
  tailMesh.name = 'Tail_Core';
  root.add(tailMesh);
  addSphere(root, 'Tail_EndCap', tail.curve.getPointAt(0.995).toArray(), [0.051, 0.051, 0.051], coat);

  // Minimal face landmarks keep this visibly cat-shaped while fur remains the
  // focus of the lab.
  addSphere(root, 'Ear_Core_L', [-0.116, 0.61, 0.095], [0.057, 0.085, 0.045], coat, [0, 0, -0.35]);
  addSphere(root, 'Ear_Core_R', [0.116, 0.61, 0.095], [0.057, 0.085, 0.045], coat, [0, 0, 0.35]);
  addSphere(root, 'Ear_Inner_L', [-0.116, 0.615, 0.132], [0.033, 0.052, 0.009], pinkMaterial, [0, 0, -0.35]);
  addSphere(root, 'Ear_Inner_R', [0.116, 0.615, 0.132], [0.033, 0.052, 0.009], pinkMaterial, [0, 0, 0.35]);
  addSphere(root, 'Eye_L', [-0.061, 0.493, 0.245], [0.032, 0.037, 0.014], eyeMaterial);
  addSphere(root, 'Eye_R', [0.061, 0.493, 0.245], [0.032, 0.037, 0.014], eyeMaterial);
  addSphere(root, 'Pupil_L', [-0.061, 0.493, 0.258], [0.008, 0.025, 0.005], blackMaterial);
  addSphere(root, 'Pupil_R', [0.061, 0.493, 0.258], [0.008, 0.025, 0.005], blackMaterial);
  addSphere(root, 'Nose', [0, 0.438, 0.29], [0.024, 0.016, 0.012], pinkMaterial);
  addLine(root, 'Mouth', [[0, 0.426, 0.292], [0, 0.408, 0.291], [-0.018, 0.402, 0.282]], trimMaterial, 0.0018);
  addLine(root, 'Mouth_R', [[0, 0.408, 0.291], [0.018, 0.402, 0.282]], trimMaterial, 0.0018);
  return regions;
}

function randomOnRegion(region, random) {
  const sample = region.sample(random);
  if (region.curve) sample.flow = sample.tangent.clone();
  else sample.flow = region.flow.clone();
  return sample;
}

function buildClumps(region, count, length, width, color, seed, { layerOffset = 0, sweep = 0, thickness = 0.62, curvature = 0.12 } = {}) {
  const random = seeded(seed);
  const positions = [];
  const colors = [];
  const indices = [];
  const rings = 6;
  const sides = 6;
  const baseColor = new THREE.Color(color);
  for (let clump = 0; clump < count; clump++) {
    const sampleRoot = randomOnRegion(region, random);
    const { point, normal } = sampleRoot;
    const variation = 0.58 + random() * 0.9;
    const clumpLength = length * variation;
    const clumpWidth = width * (0.68 + random() * 0.68);
    const bend = (random() * 2 - 1) * curvature;
    const curl = (random() * 2 - 1) * curvature * 0.34;
    const vertexStart = positions.length / 3;
    for (let ring = 0; ring <= rings; ring++) {
      const t = ring / rings;
      const widthShape = (0.13 + 1.12 * Math.pow(Math.sin(Math.PI * t), 0.9)) * Math.pow(1 - t, 0.52);
      const lateral = clumpLength * (sweep * Math.sin(Math.PI * t) + bend * t * t);
      const surface = region.walk(sampleRoot, clumpLength * t, lateral);
      const normalAt = surface.normal;
      const sideAt = new THREE.Vector3().crossVectors(normalAt, surface.tangent).normalize();
      const center = surface.point.clone()
        .addScaledVector(normalAt, layerOffset + clumpWidth * thickness * Math.sin(Math.PI * t) + clumpLength * curl * t * t);
      for (let sideIndex = 0; sideIndex < sides; sideIndex++) {
        const angle = sideIndex / sides * Math.PI * 2;
        const pos = center.clone()
          .addScaledVector(normalAt, Math.cos(angle) * clumpWidth * thickness * widthShape)
          .addScaledVector(sideAt, Math.sin(angle) * clumpWidth * widthShape);
        positions.push(pos.x, pos.y, pos.z);
        const shade = 0.91 + 0.08 * t + random() * 0.035;
        const c = baseColor.clone().multiplyScalar(shade);
        colors.push(c.r, c.g, c.b);
      }
    }
    for (let ring = 0; ring < rings; ring++) {
      for (let s = 0; s < sides; s++) {
        const a = vertexStart + ring * sides + s;
        const b = vertexStart + ring * sides + (s + 1) % sides;
        const c = vertexStart + (ring + 1) * sides + s;
        const d = vertexStart + (ring + 1) * sides + (s + 1) % sides;
        indices.push(a, d, b, a, c, d);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, furMaterial);
  mesh.name = `${region.name}_${count}_locks`;
  mesh.userData.layerOffset = layerOffset;
  return mesh;
}

function buildMicroFuzz(region, count, seed) {
  const random = seeded(seed);
  const positions = [];
  const up = new THREE.Vector3(0, 1, 0);
  const bladeVertices = [
    [-0.5, 0, 0], [0.5, 0, 0], [0, 1, 0],
    [0, 0, -0.24], [0, 1, 0], [0, 0, 0.24],
  ];
  for (let i = 0; i < count; i++) {
    const { point, normal, flow } = randomOnRegion(region, random);
    const axis = normal.clone().multiplyScalar(0.44).addScaledVector(flow, 0.56).normalize();
    const length = 0.0032 + random() * 0.0033;
    const width = 0.00048 + random() * 0.00046;
    const rotation = new THREE.Quaternion().setFromUnitVectors(up, axis)
      .multiply(new THREE.Quaternion().setFromAxisAngle(up, random() * Math.PI * 2));
    const root = point.clone().addScaledVector(normal, 0.0004);
    for (const [x, y, z] of bladeVertices) {
      const vertex = new THREE.Vector3(x * width, y * length, z * width * 0.52)
        .applyQuaternion(rotation).add(root);
      positions.push(vertex.x, vertex.y, vertex.z);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, fuzzMaterial);
  mesh.name = `${region.name}_MicroFuzz`;
  return mesh;
}

function buildShellLayer(regions, layer, layerCount, furColor, undercoat, coatBase = false) {
  const sphere = new THREE.SphereGeometry(1, 28, 18);
  const positions = [];
  const colors = [];
  const indices = [];
  const appendSurface = (sourcePositions, sourceIndices, writeVertex) => {
    const start = positions.length / 3;
    for (let i = 0; i < sourcePositions.count; i++) writeVertex(i, sourcePositions.getX(i), sourcePositions.getY(i), sourcePositions.getZ(i));
    for (let i = 0; i < sourceIndices.length; i++) indices.push(start + sourceIndices[i]);
  };
  const shellT = coatBase ? 1 : (layer + 1) / layerCount;
  const tone = furColor.clone().lerp(undercoat, coatBase ? 0.15 : 0.12 + 0.12 * (1 - shellT));

  for (let regionIndex = 0; regionIndex < regions.length; regionIndex++) {
    const region = regions[regionIndex];
    if (!region.baseRadii || region.bellyOnly) continue;
    const sphereIndices = Array.from(sphere.index.array);
    const positionAttribute = sphere.attributes.position;
    appendSurface(positionAttribute, sphereIndices, (i, x, y, z) => {
      const unit = new THREE.Vector3(x, y, z).normalize();
      const noise = Math.sin(unit.x * 26 + regionIndex * 2.1 + params.seed) * Math.sin(unit.y * 21 - unit.z * 15 + layer * 0.85);
      const layerOffset = coatBase ? region.coatInflation : region.coatInflation + 0.001 + shellT * 0.0015;
      const bump = noise * (coatBase ? 0.00045 : 0.0016);
      const p = new THREE.Vector3(
        unit.x * (region.baseRadii.x + layerOffset + bump),
        unit.y * (region.baseRadii.y + layerOffset + bump),
        unit.z * (region.baseRadii.z + layerOffset + bump),
      ).applyQuaternion(region.q).add(region.center);
      positions.push(p.x, p.y, p.z);
      const shade = 0.97 + 0.035 * Math.sin(unit.x * 23 + unit.y * 18 + layer);
      const c = tone.clone().multiplyScalar(shade);
      colors.push(c.r, c.g, c.b);
    });
  }

  const tail = regions.find((region) => region.curve);
  if (tail) {
    const tailRadius = 0.047 + 0.006 + (coatBase ? 0 : 0.001 + shellT * 0.0015);
    const tube = new THREE.TubeGeometry(tail.curve, 28, tailRadius, 8, false);
    const tubePositions = tube.attributes.position;
    const tubeIndices = Array.from(tube.index.array);
    appendSurface(tubePositions, tubeIndices, (i, x, y, z) => {
      positions.push(x, y, z);
      const c = furColor.clone().lerp(undercoat, 0.14).multiplyScalar(0.98 + 0.025 * Math.sin(i * 0.13 + layer));
      colors.push(c.r, c.g, c.b);
    });
    tube.dispose();
  }
  sphere.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, metalness: 0, transparent: !coatBase,
    opacity: coatBase ? 1 : params.shellAmount, depthWrite: coatBase, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = coatBase ? 'Coat_Underlayer_Volume' : `Micro_Fur_Shell_${layer + 1}`;
  mesh.renderOrder = coatBase ? -1 : 10 + layer;
  return mesh;
}

function addGroom(root, regions) {
  const started = performance.now();
  const furColor = new THREE.Color(params.furColour);
  const undercoat = new THREE.Color(params.undercoatColour);
  const regionColors = new Map();
  const regionLength = (name) => params[name].length * params.furLength;
  // A continuous outer coat volume supports the locks and hides joins between
  // the mannequin's anatomical forms. The extra shell passes remain optional.
  root.add(buildShellLayer(regions, 0, 1, furColor, undercoat, true));
  if (params.shellFur && params.shellLayers > 0 && params.shellAmount > 0) {
    const layerCount = Math.round(params.shellLayers);
    for (let layer = 0; layer < layerCount; layer++) root.add(buildShellLayer(regions, layer, layerCount, furColor, undercoat, false));
  }
  for (let regionIndex = 0; regionIndex < regions.length; regionIndex++) {
    const region = regions[regionIndex];
    const cfg = params[region.name];
    if (!cfg || cfg.density <= 0) continue;
    const id = region.name === 'chest' ? 3 : regionIndex + 1;
    const random = seeded(params.seed + id * 997);
    const baseTone = furColor.clone().lerp(undercoat, region.name === 'chest' ? 0.16 : 0.11);
    regionColors.set(region.name, baseTone);
    const layers = region.name === 'chest' ? Math.round(params.chestLayers) : 1;
    const layerSweep = region.name === 'chest' ? params.chestFlowSweep : 0;
    const regionScale = cfg.density * (0.85 + random() * 0.3);

    if (params.macroLocks && params.macroAmount > 0) {
      const perLayer = Math.max(0, Math.round(region.macroBase * regionScale * params.macroAmount));
      for (let layer = 0; layer < layers; layer++) {
        const offset = region.name === 'chest' ? 0.0007 + layer * 0.0009 : 0.0006;
        const length = (region.name === 'chest' ? 0.082 : 0.048) * regionLength(region.name);
        const width = (region.name === 'chest' ? 0.012 : 0.007) * cfg.clumpSize;
        const locks = buildClumps(region, perLayer, length, width, baseTone, params.seed + id * 31 + layer * 67, {
          layerOffset: offset, sweep: layerSweep, thickness: region.name === 'chest' ? 0.44 : 0.42, curvature: region.name === 'chest' ? 0.19 : 0.14,
        });
        locks.name = `${region.name}_Macro_Layer_${layer + 1}`;
        root.add(locks);
      }
    }

    if (params.mesoClumps && params.mesoAmount > 0) {
      const perLayer = Math.max(0, Math.round(region.mesoBase * regionScale * params.mesoAmount));
      for (let layer = 0; layer < layers; layer++) {
        const offset = region.name === 'chest' ? 0.0004 + layer * 0.0008 : 0.0004;
        const length = (region.name === 'chest' ? 0.032 : 0.023) * regionLength(region.name);
        const width = (region.name === 'chest' ? 0.006 : 0.0035) * cfg.clumpSize;
        const locks = buildClumps(region, perLayer, length, width, baseTone, params.seed + id * 53 + layer * 79, {
          layerOffset: offset, sweep: layerSweep * 0.64, thickness: 0.46, curvature: 0.1,
        });
        locks.name = `${region.name}_Meso_Layer_${layer + 1}`;
        root.add(locks);
      }
    }

    if (params.microFuzz && params.microAmount > 0) {
      const count = Math.max(0, Math.round(region.microBase * regionScale * params.microAmount));
      if (count > 0) root.add(buildMicroFuzz(region, count, params.seed + id * 101));
    }
  }
  return performance.now() - started;
}

function disposeTree(object) {
  const materials = new Set();
  object.traverse((part) => {
    if (part.geometry && part.geometry !== unitSphere) part.geometry.dispose();
    if (part.material && !Array.isArray(part.material)) materials.add(part.material);
  });
  for (const material of materials) material.dispose();
}

function rebuild() {
  const start = performance.now();
  if (catRoot) {
    scene.remove(catRoot);
    disposeTree(catRoot);
  }
  else {
    furMaterial.dispose();
    fuzzMaterial.dispose();
  }
  activeCoatMaterial = coatMaterial();
  furMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, metalness: 0, side: THREE.DoubleSide });
  fuzzMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(params.furColour), roughness: 0.88, side: THREE.DoubleSide });
  catRoot = new THREE.Group();
  catRoot.name = 'CADS_Fur_Lab_Cat';
  const regions = makeRegions(catRoot);
  const groomMs = addGroom(catRoot, regions);
  scene.add(catRoot);
  buildTimeMs = performance.now() - start;
  let tris = 0;
  catRoot.traverse((part) => {
    if (part.isMesh) tris += (part.geometry.index ? part.geometry.index.count : part.geometry.attributes.position.count) / 3 * (part.isInstancedMesh ? part.count : 1);
  });
  status(`${Math.round(tris).toLocaleString()} coat/anatomy triangles · groom ${Math.round(groomMs)} ms · total ${Math.round(buildTimeMs)} ms`);
}

const gui = new GUI({ title: 'Grooming Controls' });
const layersFolder = gui.addFolder('Rendering layers');
for (const keyName of ['macroLocks', 'mesoClumps', 'shellFur', 'microFuzz']) {
  const label = { macroLocks: 'Macro sculpted locks', mesoClumps: 'Meso clumps', shellFur: 'Micro shell layers', microFuzz: 'Fine surface fuzz' }[keyName];
  layersFolder.add(params, keyName).name(label).onFinishChange(rebuild);
}
layersFolder.add(params, 'macroAmount', 0, 1.8, 0.05).name('Macro amount').onFinishChange(rebuild);
layersFolder.add(params, 'mesoAmount', 0, 1.8, 0.05).name('Meso amount').onFinishChange(rebuild);
layersFolder.add(params, 'shellLayers', 0, 12, 1).name('Shell passes').onFinishChange(rebuild);
layersFolder.add(params, 'shellAmount', 0, 0.28, 0.01).name('Shell opacity').onFinishChange(rebuild);
layersFolder.add(params, 'microAmount', 0, 1.8, 0.05).name('Micro amount').onFinishChange(rebuild);
layersFolder.add(params, 'furLength', 0.2, 2.2, 0.05).name('Overall length').onFinishChange(rebuild);
const chestFolder = gui.addFolder('Chest mantle layers');
chestFolder.add(params, 'chestLayers', 1, 8, 1).name('Overlapping layers').onFinishChange(rebuild);
chestFolder.add(params, 'chestFlowSweep', -0.8, 0.8, 0.025).name('Flame sweep').onFinishChange(rebuild);
chestFolder.addColor(params, 'furColour').name('Fur colour').onFinishChange(rebuild);
chestFolder.addColor(params, 'undercoatColour').name('Undercoat tone').onFinishChange(rebuild);
const regionsFolder = gui.addFolder('Anatomical grooming regions');
for (const name of ['cheeks', 'neck', 'chest', 'body', 'belly', 'legs', 'feet', 'tail']) {
  const folder = regionsFolder.addFolder(name[0].toUpperCase() + name.slice(1));
  folder.add(params[name], 'density', 0, 2.5, 0.05).name('Density').onFinishChange(rebuild);
  folder.add(params[name], 'length', 0.2, 2.4, 0.05).name('Length').onFinishChange(rebuild);
  folder.add(params[name], 'clumpSize', 0.35, 2.5, 0.05).name('Clump size').onFinishChange(rebuild);
}
const debugFolder = gui.addFolder('Deterministic pattern');
debugFolder.add(params, 'seed', 0, 999, 1).name('Seed').onFinishChange(rebuild);

document.getElementById('viewFront').addEventListener('click', () => {
  camera.position.set(0, 0.36, 1.55); controls.target.set(0, 0.32, 0.015); controls.update();
});
document.getElementById('viewThreeQuarter').addEventListener('click', () => {
  camera.position.set(0.82, 0.5, 1.3); controls.target.set(0, 0.32, 0.015); controls.update();
});
document.getElementById('viewSide').addEventListener('click', () => {
  camera.position.set(1.55, 0.36, 0); controls.target.set(0, 0.32, 0.015); controls.update();
});
document.getElementById('save').addEventListener('click', () => {
  status('Exporting separate fur lab prototype…');
  new GLTFExporter().parse(catRoot, async (data) => {
    try {
      const response = await fetch('/save/persian_fur_lab_prototype.glb', { method: 'POST', headers: { 'Content-Type': 'model/gltf-binary' }, body: data });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      status(`Saved ${await response.text()} · fur lab remains separate from the production Persian`);
    } catch (error) { status(`Save failed: ${error.message}`); }
  }, (error) => status(`Export failed: ${error.message}`), { binary: true, trs: true });
});

rebuild();
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
