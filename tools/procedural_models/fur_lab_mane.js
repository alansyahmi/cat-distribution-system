import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildPersianCat, DEFAULTS } from './persian_cat_fur_study.js';
import { addPersianManeG, disposePersianManeGTextures, isolateGBaseCoat } from './persian_cat_mane_g.js';

const canvas = document.querySelector('#view');
window.addEventListener('error', (event) => {
  const description = document.querySelector('#techDescription');
  if (description) description.textContent = `Preview error: ${event.message}`;
});
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf6efdf);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 20);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.19, -0.04);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
const hemi = new THREE.HemisphereLight(0xfff8ee, 0xb9ad9c, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(0.6, 1.2, 0.9);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffdfbd, 0.45);
fill.position.set(-0.8, 0.45, -0.6);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffead7, 0);
rim.position.set(-0.7, 0.55, -0.85);
scene.add(rim);

const state = {
  technique: 'F', cats: 1, dpr: 1, lockCount: 20, lockScale: 0.8,
  cheekPanelAmount: 1.1, neckPanelAmount: 1, bodyPanelAmount: 1.5, tailPanelAmount: 1,
  chestLayerCount: 8, chestChunkSize: 2.5, furStreakLength: 1.65, furChunkSize: 1,
  chestFlowSpread: 0.275, chestOverlap: 0.675, chestVDepth: 1.15, coatVolume: 1.25, wisps: 0.25,
  furStreakAmount: 2, furContrast: 0.65, streakShading: 1.5,
  coatDetailScale: 1.35,
  maneSideWrap: 73, maneSideTuck: 2.5, maneSideRise: 5.25,
  maneOuterRootReach: 92, maneSideBlendStart: 48,
  maneDrop: 1, maneCenterVDepth: 1.25, maneTipCount: 14, maneTipTaper: 1,
  maneTipWidth: 1.15, maneTipSharpness: 0.72, maneTipNaturalness: 0.65, maneRootHeight: 0, manePuff: 0.05,
  manePaintContrast: 0.05, furTipSketchInk: 0.65,
  manePalette: 'persian', maneLockColor: '#c6b9aa', maneShadowColor: '#786d65', maneHighlightColor: '#fbf5ec',
  maneUpperRow: true, maneUpperRowSize: 0.55, maneRowOverlap: 0.35, maneUpperRowPuff: 0.05,
  jStrokeDensity: 1.1, jStrokeLength: 1.05, jShadeContrast: 1.15, jInkStrength: 1.2, jLighting: 0.9,
  silhouetteProfiles: {
    H: { volume: 1.55, density: 1.05, length: 0.85, width: 1.25, cheek: 1.25, neckChest: 1.3, bodyLeg: 1.2, tail: 1.2 },
    I: { volume: 0.85, density: 0.55, length: 1.05, width: 0.85, cheek: 0.9, neckChest: 1.15, bodyLeg: 0.75, tail: 0.9 },
  },
  // Defaults retained for the earlier A–E geometry experiments.
  chestPanelCount: 8, legPanelCount: 1, panelLength: 1, panelWidth: 1,
  panelCurvature: 0.65, panelThickness: 1, edgeIrregularity: 0.65,
  panelOverlap: 0.8, tipSharpness: 0.7,
  celShading: true,
  compare: false, view: 'threeQuarter',
};
let catGroup;
let buildMs = 0;
let cpuFrameMs = 0;
let frameSamples = 0;
let warmupFrames = 30;
let strokeMap;
let normalMap;
let toonRampTexture;
let jToonRampTexture;
let jCoatTexture;
const techniqueInfo = {
  baseline: ['Baseline', 'The saved Persian fur study, unchanged.'],
  A: ['A · Sculpted locks', 'Large, soft volumetric locks define coat silhouette and overlap.'],
  B: ['B · Painted fur', 'Directional strokes live on a transparent CanvasTexture over chest and legs.'],
  C: ['C · Geometry + paint', 'Macro locks shape the outline; the CanvasTexture adds internal strokes.'],
  D: ['D · Geometry + normal', 'Sculpted locks with lighting responsive stroke relief from a normal map.'],
  E: ['E · Lightweight hybrid', 'Sparse silhouette locks, painted strokes, and subtle normal relief.'],
  F: ['F · Persian coat flow', 'Region-aware fur layers and directional streaks across cheeks, ruff, body, legs, and tail.'],
  G: ['G · Sculpted ZZZ-style chest mane', 'A short first row overlaps the larger second row; both use broad baked painterly locks.'],
  H: ['H · Korin plush silhouette', 'A fuller, rounder pale coat with short soft edge clumps across cheeks, ruff, body, legs, and tail.'],
  I: ['I · Sandy close coat', 'A closer-fitting pale coat with restrained, region-focused silhouette clumps.'],
  J: ['J · Cel-shaded painted coat', 'Smooth Persian base meshes use painted fur strokes, cel lighting, and one merged render-only ink contour.'],
};
const manePalettes = {
  persian: { lock: '#c6b9aa', shadow: '#786d65', highlight: '#fbf5ec' },
  maineCoon: { lock: '#9a7049', shadow: '#45342a', highlight: '#e1c29a' },
  blueSmoke: { lock: '#81848a', shadow: '#43474d', highlight: '#e8e7e2' },
};

function createStrokeMaps() {
  const size = 256;
  const paint = document.createElement('canvas');
  paint.width = paint.height = size;
  const ctx = paint.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  let seed = 701;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 82; i++) {
    const x = random() * size;
    const y = random() * size;
    const len = 22 + random() * 86;
    const w = 1.2 + random() * 5.2;
    const sway = (random() - 0.5) * 24;
    const tone = Math.round(190 + random() * 44);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + sway, y + len * 0.28, x - sway * 0.45, y + len * 0.72, x + sway * 0.2, y + len);
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(${tone - 25},${tone - 32},${tone - 40},${0.28 + random() * 0.28})`;
    ctx.stroke();
  }
  strokeMap = new THREE.CanvasTexture(paint);
  strokeMap.colorSpace = THREE.SRGBColorSpace;
  strokeMap.wrapS = strokeMap.wrapT = THREE.RepeatWrapping;
  strokeMap.repeat.set(2, 2);
  strokeMap.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const relief = document.createElement('canvas');
  relief.width = relief.height = size;
  const rctx = relief.getContext('2d');
  const image = rctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const wave = Math.sin(x * 0.24 + Math.sin(y * 0.045) * 1.5);
      const envelope = 0.5 + 0.5 * Math.sin(y * 0.035);
      const nx = Math.round(128 - wave * envelope * 20);
      image.data[i] = nx;
      image.data[i + 1] = Math.round(128 + Math.cos(y * 0.045) * 5);
      image.data[i + 2] = 252;
      image.data[i + 3] = 255;
    }
  }
  rctx.putImageData(image, 0, 0);
  normalMap = new THREE.CanvasTexture(relief);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2, 2);
}

function eligibleMeshes(root) {
  const found = [];
  root.traverse((object) => {
    if (!object.isMesh || !object.geometry.attributes.position) return;
    if (object.name === 'Body' || /^Leg_(FL|FR|BL|BR)$/.test(object.name)) found.push(object);
  });
  return found;
}

function isTarget(mesh, p) {
  if (mesh.name === 'Body') return p.z > 0.075 && p.y < 0.31 && p.y > 0.11;
  return p.y > 0.018 && p.y < 0.245;
}

function patchGeometry(mesh) {
  const source = mesh.geometry;
  const pos = source.getAttribute('position');
  const normal = source.getAttribute('normal');
  const bounds = new THREE.Box3().setFromBufferAttribute(pos);
  const span = bounds.getSize(new THREE.Vector3());
  const index = source.index;
  const positions = [], uvs = [], indices = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), center = new THREE.Vector3();
  const ia = (t) => index ? index.getX(t) : t;
  const count = index ? index.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const ids = [ia(i), ia(i + 1), ia(i + 2)];
    a.fromBufferAttribute(pos, ids[0]); b.fromBufferAttribute(pos, ids[1]); c.fromBufferAttribute(pos, ids[2]);
    center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    if (!isTarget(mesh, center)) continue;
    const base = positions.length / 3;
    for (const id of ids) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, id);
      if (normal) v.addScaledVector(new THREE.Vector3().fromBufferAttribute(normal, id), 0.0012);
      positions.push(v.x, v.y, v.z);
      // The production body is deliberately UV-free after its vertex edits.
      // Planar coordinates keep the lab's paint independent of that topology.
      uvs.push(
        (pos.getX(id) - bounds.min.x) / Math.max(1e-5, span.x),
        (pos.getY(id) - bounds.min.y) / Math.max(1e-5, span.y),
      );
    }
    indices.push(base, base + 1, base + 2);
  }
  if (!positions.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeLocks(mesh, count, scale, seedOffset) {
  const source = mesh.geometry;
  const pos = source.getAttribute('position');
  const normals = source.getAttribute('normal');
  const index = source.index;
  const tri = [];
  const av = new THREE.Vector3(), bv = new THREE.Vector3(), cv = new THREE.Vector3(), mid = new THREE.Vector3();
  const getIndex = (i) => index ? index.getX(i) : i;
  for (let i = 0, n = index ? index.count : pos.count; i < n; i += 3) {
    const ids = [getIndex(i), getIndex(i + 1), getIndex(i + 2)];
    av.fromBufferAttribute(pos, ids[0]); bv.fromBufferAttribute(pos, ids[1]); cv.fromBufferAttribute(pos, ids[2]);
    mid.copy(av).add(bv).add(cv).multiplyScalar(1 / 3);
    if (isTarget(mesh, mid)) tri.push(ids);
  }
  if (!tri.length) return null;
  let seed = (92821 + seedOffset) >>> 0;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const positions = [], indices = [], colors = [];
  const ringCount = 6, sides = 5;
  const ids = [0, 0, 0];
  const root = new THREE.Vector3(), nrm = new THREE.Vector3(), flow = new THREE.Vector3(), tangent = new THREE.Vector3();
  for (let k = 0; k < count; k++) {
    const chosen = tri[Math.floor(random() * tri.length)];
    const r1 = Math.sqrt(random()), r2 = random();
    const w0 = 1 - r1, w1 = r1 * (1 - r2), w2 = r1 * r2;
    ids[0] = chosen[0]; ids[1] = chosen[1]; ids[2] = chosen[2];
    root.set(0, 0, 0); nrm.set(0, 0, 0);
    for (let q = 0; q < 3; q++) {
      const w = q === 0 ? w0 : q === 1 ? w1 : w2;
      root.addScaledVector(new THREE.Vector3().fromBufferAttribute(pos, ids[q]), w);
      if (normals) nrm.addScaledVector(new THREE.Vector3().fromBufferAttribute(normals, ids[q]), w);
    }
    nrm.normalize();
    flow.set(0, -1, mesh.name === 'Body' ? 0.12 : 0);
    flow.addScaledVector(nrm, -flow.dot(nrm)).normalize();
    if (flow.lengthSq() < 0.001) flow.set(0, -1, 0);
    tangent.crossVectors(nrm, flow).normalize();
    const length = (mesh.name === 'Body' ? 0.034 : 0.026) * scale * (0.68 + random() * 0.65);
    const width = (mesh.name === 'Body' ? 0.012 : 0.008) * scale * (0.72 + random() * 0.6);
    const start = positions.length / 3;
    for (let ring = 0; ring <= ringCount; ring++) {
      const t = ring / ringCount;
      const profile = (0.18 + Math.sin(Math.PI * t) * 0.9) * (1 - t * 0.96);
      const center = root.clone().addScaledVector(flow, length * t)
        .addScaledVector(nrm, 0.00065 + width * 0.24 * Math.sin(Math.PI * t));
      for (let s = 0; s < sides; s++) {
        const angle = (s / sides) * Math.PI * 2;
        const vertex = center.clone().addScaledVector(tangent, Math.cos(angle) * width * profile)
          .addScaledVector(nrm, Math.sin(angle) * width * 0.32 * profile);
        positions.push(vertex.x, vertex.y, vertex.z);
        const shade = 0.94 + 0.05 * t;
        colors.push(shade, shade * 0.985, shade * 0.96);
      }
    }
    for (let ring = 0; ring < ringCount; ring++) {
      for (let s = 0; s < sides; s++) {
        const a = start + ring * sides + s;
        const b = start + ring * sides + (s + 1) % sides;
        const c = start + (ring + 1) * sides + s;
        const d = start + (ring + 1) * sides + (s + 1) % sides;
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xf6f0e9, roughness: 0.96, side: THREE.DoubleSide });
  const locks = new THREE.Mesh(geometry, material);
  locks.name = `${mesh.name}_${count}_SculptedLabLocks`;
  locks.userData.furTechnique = 'sculpted surface locks';
  return locks;
}

function addPaintAndNormalPatches(root, meshes, technique) {
  if (!['B', 'C', 'D', 'E'].includes(technique)) return;
  if (!strokeMap) createStrokeMaps();
  const useNormal = ['D', 'E'].includes(technique);
  for (const source of meshes) {
    const geometry = patchGeometry(source);
    if (!geometry) continue;
    const material = new THREE.MeshStandardMaterial({
      name: `FurLab_${technique}_Strokes`, map: strokeMap,
      ...(useNormal ? { normalMap, normalScale: new THREE.Vector2(0.24, 0.34) } : {}),
      color: 0xffffff, roughness: 0.97, transparent: true, opacity: technique === 'E' ? 0.64 : 0.9,
      alphaTest: 0.025, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1,
    });
    const paint = new THREE.Mesh(geometry, material);
    paint.name = `${source.name}_${technique}_PaintedFur`;
    paint.renderOrder = 2;
    paint.userData.furTechnique = useNormal ? 'painted texture and normal relief' : 'painted CanvasTexture';
    root.add(paint);
  }
}

function addGeometryLocks(root, meshes, technique) {
  if (!['A', 'C', 'D', 'E'].includes(technique)) return;
  const multiplier = technique === 'E' ? 0.52 : technique === 'D' ? 0.78 : 1;
  for (let i = 0; i < meshes.length; i++) {
    const source = meshes[i];
    const isBody = source.name === 'Body';
    const count = Math.max(4, Math.round(state.lockCount * multiplier * (isBody ? 1.4 : 0.36)));
    const locks = makeLocks(source, count, state.lockScale * (isBody ? 1.0 : 0.68), i * 311);
    if (locks) root.add(locks);
  }
}

function toonGradient() {
  const data = new Uint8Array([178,178,178,255, 208,208,208,255, 234,234,234,255, 255,255,255,255]);
  const gradient = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

function toonGradientJ() {
  const data = new Uint8Array([
    122,108,109,255, 157,143,141,255, 190,178,169,255,
    223,213,201,255, 255,250,241,255,
  ]);
  const gradient = new THREE.DataTexture(data, 5, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

function celMaterial(material) {
  if (!state.celShading || material.isMeshBasicMaterial || material.isMeshToonMaterial) return material;
  const gradientMap = state.technique === 'J'
    ? (jToonRampTexture ||= toonGradientJ())
    : (toonRampTexture ||= toonGradient());
  return new THREE.MeshToonMaterial({
    name: material.name,
    color: material.color,
    map: material.map,
    vertexColors: material.vertexColors,
    gradientMap,
    alphaMap: material.alphaMap,
    alphaTest: material.alphaTest,
    transparent: material.transparent,
    opacity: material.opacity,
    side: material.side,
    depthWrite: material.depthWrite,
    depthTest: material.depthTest,
    normalMap: material.normalMap,
    normalScale: material.normalScale,
    aoMap: material.aoMap,
    aoMapIntensity: material.aoMapIntensity,
    lightMap: material.lightMap,
    lightMapIntensity: material.lightMapIntensity,
    emissive: material.emissive,
    emissiveMap: material.emissiveMap,
    emissiveIntensity: material.emissiveIntensity,
    toneMapped: material.toneMapped,
    fog: material.fog,
  });
}

function applyCelShading(root) {
  if (!state.celShading) return;
  root.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    object.material = Array.isArray(object.material)
      ? object.material.map(celMaterial)
      : celMaterial(object.material);
  });
}

function createJCoatTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffaf2';
  ctx.fillRect(0, 0, size, size);

  const contrast = THREE.MathUtils.clamp(state.jShadeContrast, 0, 1.5);
  let seed = 7241;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const strokeCount = Math.round(250 * state.jStrokeDensity);
  for (let i = 0; i < strokeCount; i++) {
    const x = random() * size;
    const y = random() * size;
    const length = (12 + random() * 46) * state.jStrokeLength;
    const width = 0.8 + random() * 2.4;
    const sway = (random() - 0.5) * 14;
    const shadeAlpha = (0.05 + random() * 0.085) * contrast;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(
      x + sway * 0.45, y + length * 0.28,
      x - sway * 0.35, y + length * 0.72,
      x + sway * 0.12, y + length,
    );
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(113,96,99,${shadeAlpha})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + width * 0.75, y + 1);
    ctx.bezierCurveTo(
      x + sway * 0.45 + width * 0.75, y + length * 0.28,
      x - sway * 0.35 + width * 0.75, y + length * 0.72,
      x + sway * 0.12 + width * 0.75, y + length,
    );
    ctx.lineWidth = Math.max(0.6, width * 0.42);
    ctx.strokeStyle = `rgba(255,253,247,${0.08 + 0.12 * contrast})`;
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}

function jSurfaceProjection(name, point) {
  if (name === 'Body') return [point.x + point.z * 0.42, point.y + point.z * 0.34];
  if (name === 'Tail') return [point.x + point.z * 0.42, point.y + point.x * 0.28 + point.z * 0.16];
  if (/^Leg_|^Paw_/.test(name)) return [point.x + point.z * 0.28, point.y];
  return [point.x, point.y + Math.abs(point.x) * 0.16];
}

function applyJPaintedCoat(root) {
  if (!jCoatTexture) jCoatTexture = createJCoatTexture();
  const coatSurfaces = /^(?:Body|Head|Neck|Chin|ChinFill|Cheek_[LR]|Tail|Leg_(?:FL|FR|BL|BR)|Paw_.*)$/;
  const material = new THREE.MeshStandardMaterial({
    name: 'J_ToonLit_Painted_Coat',
    color: 0xffffff,
    map: jCoatTexture,
    roughness: 1,
    metalness: 0,
  });
  root.traverse((object) => {
    if (!object.isMesh || !coatSurfaces.test(object.name)) return;
    const source = object.geometry;
    const geometry = source.clone();
    const position = geometry.getAttribute('position');
    if (!position) return;
    const projected = [];
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < position.count; i++) {
      const point = new THREE.Vector3().fromBufferAttribute(position, i);
      const [u, v] = jSurfaceProjection(object.name, point);
      projected.push(u, v);
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      uv[i * 2] = (projected[i * 2] - minU) / Math.max(1e-5, maxU - minU);
      uv[i * 2 + 1] = (projected[i * 2 + 1] - minV) / Math.max(1e-5, maxV - minV);
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    object.geometry = geometry;
    object.material = material;
    object.userData.coatPaintTreatment = 'J non-geometric painted fur shading';
  });
}

function addJInkOutline(root) {
  const coatSurfaces = /^(?:Body|Head|Neck|Chin|ChinFill|Cheek_[LR]|Leg_(?:FL|FR|BL|BR)|Paw_.*)$/;
  const ink = THREE.MathUtils.clamp(state.jInkStrength / 1.8, 0, 1);
  if (ink <= 0.001) return null;
  const outlinePieces = [];
  root.updateWorldMatrix(true, true);
  const inverseRoot = root.matrixWorld.clone().invert();
  root.traverse((object) => {
    if (!object.isMesh || !coatSurfaces.test(object.name)) return;
    const transformed = object.geometry.clone();
    transformed.applyMatrix4(inverseRoot.clone().multiply(object.matrixWorld));
    if (!transformed.getAttribute('normal')) transformed.computeVertexNormals();
    for (const attribute of Object.keys(transformed.attributes)) {
      if (attribute !== 'position' && attribute !== 'normal') transformed.deleteAttribute(attribute);
    }
    transformed.clearGroups();
    const piece = transformed.index ? transformed.toNonIndexed() : transformed;
    if (piece !== transformed) transformed.dispose();
    outlinePieces.push(piece);
  });
  if (!outlinePieces.length) return null;

  const geometry = mergeGeometries(outlinePieces, false);
  for (const piece of outlinePieces) piece.dispose();
  if (!geometry) throw new Error('Could not merge the J coat outline surfaces.');
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const shellWidth = 0.001 + ink * 0.0022;
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(
      i,
      position.getX(i) + normal.getX(i) * shellWidth,
      position.getY(i) + normal.getY(i) * shellWidth,
      position.getZ(i) + normal.getZ(i) * shellWidth,
    );
  }
  position.needsUpdate = true;
  geometry.computeBoundingSphere();

  const material = new THREE.MeshBasicMaterial({
    name: 'J_Ink_Contour_Material', color: 0x493e41,
    side: THREE.BackSide, transparent: true, opacity: ink * 0.82,
    depthTest: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  });
  const outline = new THREE.Mesh(geometry, material);
  outline.name = 'J_InkContour_Shell';
  outline.userData.coatOutlineTechnique = 'J merged inverted-hull ink contour';
  outline.userData.outlineTriangles = geometry.attributes.position.count / 3;
  outline.renderOrder = 1;
  root.add(outline);
  return outline;
}

function addSculpturalPanels(root, meshes) {
  const positions = [], colors = [], indices = [];
  const panelRows = 11, panelColumns = 11;
  const raycaster = new THREE.Raycaster();
  const inward = new THREE.Vector3();
  const parentLocal = new THREE.Vector3();
  const rng = (seedValue) => {
    let seed = seedValue >>> 0;
    return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  };
  const collect = (mesh) => {
    const geometry = mesh.geometry, pos = geometry.getAttribute('position'), index = geometry.index;
    const triangles = [];
    const triIndex = (i) => index ? index.getX(i) : i;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), center = new THREE.Vector3();
    for (let i = 0, n = index ? index.count : pos.count; i < n; i += 3) {
      const ids = [triIndex(i), triIndex(i + 1), triIndex(i + 2)];
      a.fromBufferAttribute(pos, ids[0]); b.fromBufferAttribute(pos, ids[1]); c.fromBufferAttribute(pos, ids[2]);
      center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
      if (isTarget(mesh, center)) triangles.push({ ids, center: center.clone() });
    }
    return { pos, normal: geometry.getAttribute('normal'), triangles };
  };
  const sources = meshes.map((mesh) => ({ mesh, ...collect(mesh) }));
  let panelIndex = 0;
  const emitPanel = (source, targetX, targetY, sizeScale, seedValue) => {
    const { mesh, pos, normal, triangles } = source;
    if (!triangles.length) return;
    mesh.updateWorldMatrix(true, false);
    const parent = mesh.parent || root;
    const tri = triangles.reduce((best, candidate) => {
      const dx = (candidate.center.x - targetX) / (mesh.name === 'Body' ? 0.12 : 0.035);
      const dy = (candidate.center.y - targetY) / (mesh.name === 'Body' ? 0.14 : 0.09);
      const score = dx * dx + dy * dy - Math.max(0, candidate.center.z) * 0.25;
      return !best || score < best.score ? { ...candidate, score } : best;
    }, null);
    const random = rng(seedValue);
    const w0 = 0.55 + random() * 0.2, w1 = 0.16 + random() * 0.18, w2 = 1 - w0 - w1;
    const point = new THREE.Vector3(), nrm = new THREE.Vector3();
    const weights = [w0, w1, w2];
    for (let i = 0; i < 3; i++) {
      point.addScaledVector(new THREE.Vector3().fromBufferAttribute(pos, tri.ids[i]), weights[i]);
      if (normal) nrm.addScaledVector(new THREE.Vector3().fromBufferAttribute(normal, tri.ids[i]), weights[i]);
    }
    if (nrm.lengthSq() < 1e-6) nrm.set(0, 0, 1);
    nrm.normalize();
    const down = new THREE.Vector3(0, -1, mesh.name === 'Body' ? 0.13 : 0);
    down.addScaledVector(nrm, -down.dot(nrm)).normalize();
    if (down.lengthSq() < 1e-5) down.set(0, -1, 0);
    const across = new THREE.Vector3().crossVectors(nrm, down).normalize();
    const isChest = mesh.name === 'Body';
    const baseLength = (isChest ? 0.112 : 0.052) * state.panelLength;
    const baseWidth = (isChest ? 0.13 : 0.028) * state.panelWidth * sizeScale;
    const ridge = 0.006 * state.panelThickness;
    const first = positions.length / 3;
    const waveFrequency = 0.75 + random() * 0.75;
    const wavePhase = random() * Math.PI * 2;
    const tipCenter = (random() - 0.5) * 0.4;
    const variation = Array.from({ length: panelColumns + 1 }, (_, col) => {
      const a = col / panelColumns * 2 - 1;
      const wave = Math.sin((a + 1) * Math.PI * waveFrequency + wavePhase);
      const tipPeak = Math.exp(-(((a - tipCenter) / 0.24) ** 2));
      return { a, tip: 1 + 0.075 * state.edgeIrregularity * wave + 0.09 * state.tipSharpness * tipPeak };
    });
    const panelOffset = panelIndex++ * state.panelOverlap * 0.0035;
    for (let row = 0; row <= panelRows; row++) {
      const t = row / panelRows;
      for (const { a, tip } of variation) {
        const widthProfile = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.75));
        const lateral = a * baseWidth * widthProfile * 0.5;
        const along = baseLength * t * (t > 0.78 ? 1 + (tip - 1) * THREE.MathUtils.smoothstep(t, 0.78, 1) : 1);
        const bend = baseLength * state.panelCurvature * 0.16 * Math.sin(Math.PI * t) * (isChest ? Math.sign(targetX || 1) : 1);
        const crown = ridge * (0.24 + 0.76 * Math.sin(Math.PI * t)) * (1 - a * a * 0.7);
        const candidate = point.clone().addScaledVector(down, along).addScaledVector(across, lateral + bend);
        const worldNormal = nrm.clone().transformDirection(mesh.matrixWorld).normalize();
        const worldCandidate = mesh.localToWorld(candidate.clone());
        raycaster.set(worldCandidate.clone().addScaledVector(worldNormal, 0.1), inward.copy(worldNormal).negate());
        raycaster.near = 0;
        raycaster.far = 0.28;
        const hit = raycaster.intersectObject(mesh, false)[0];
        let vertex;
        if (hit) {
          const surface = parent.worldToLocal(hit.point.clone());
          const surfaceNormal = (hit.face?.normal || nrm).clone().transformDirection(mesh.matrixWorld);
          parentLocal.copy(surface).addScaledVector(surfaceNormal, 0.0012 + panelOffset + crown);
          vertex = parentLocal.clone();
        } else {
          vertex = candidate.addScaledVector(nrm, 0.0012 + panelOffset + crown);
        }
        positions.push(vertex.x, vertex.y, vertex.z);
        const brush = Math.pow(Math.max(0, Math.cos(a * 5.4 + 0.16 * Math.sin(t * 5 + seedValue))), 16);
        const tone = 0.93 + 0.055 * t + 0.018 * Math.cos(a * Math.PI) - 0.045 * brush;
        colors.push(tone, tone * 0.99, tone * 0.965);
      }
    }
    for (let row = 0; row < panelRows; row++) {
      for (let col = 0; col < panelColumns; col++) {
        const a = first + row * (panelColumns + 1) + col;
        const b = a + 1, c = a + panelColumns + 1, d = c + 1;
        // Across × down points inward on this Y-up, +Z-facing cat; reverse the
        // winding so the panel's sculpted normals face outward by default.
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  const body = sources.find((source) => source.mesh.name === 'Body');
  if (body) {
    const count = Math.round(THREE.MathUtils.clamp(state.chestPanelCount, 3, 5));
    const layerStep = THREE.MathUtils.lerp(0.045, 0.014, THREE.MathUtils.clamp(state.panelOverlap / 1.5, 0, 1));
    for (let i = 0; i < count; i++) {
      const stagger = (i % 2 ? -1 : 1) * (0.006 + 0.004 * (i % 3));
      emitPanel(body, stagger, 0.294 - i * layerStep, 0.9 + 0.1 * rng(i + 19)(), 91 + i * 17);
    }
  }
  const legs = sources.filter((source) => /^Leg_/.test(source.mesh.name));
  const perLeg = Math.round(THREE.MathUtils.clamp(state.legPanelCount, 1, 3));
  for (const leg of legs) {
    const x = leg.mesh.geometry.getAttribute('position');
    const bounds = new THREE.Box3().setFromBufferAttribute(x);
    for (let i = 0; i < perLeg; i++) {
      const layerStep = THREE.MathUtils.lerp(0.075, 0.028, THREE.MathUtils.clamp(state.panelOverlap / 1.5, 0, 1));
      emitPanel(leg, (bounds.min.x + bounds.max.x) * 0.5, bounds.max.y * 0.82 - i * layerStep, 0.78 + 0.1 * i, 271 + panelIndex * 19);
    }
  }
  if (!positions.length) return 0;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  toonRampTexture ||= toonGradient();
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, color: 0xf4efe8, gradientMap: toonRampTexture, side: THREE.DoubleSide });
  const panels = new THREE.Mesh(geometry, mat);
  panels.name = 'F_Layered_Sculptural_Fur_Panels';
  panels.userData.furTechnique = 'opaque batched layered sculptural panels';
  panels.userData.panelCount = panelIndex;
  panels.userData.triangles = indices.length / 3;
  root.add(panels);
  return indices.length / 3;
}

function setTargetRegionsVisible(root, visible) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    if (object.name === 'BodyBib_LayeredClumps' || /^LegFur_(FL|FR|BL|BR)$/.test(object.name)) object.visible = visible;
  });
}


function furVariantDefaults() {
  return {
    ...DEFAULTS,
    fluff: state.coatVolume,
    wisps: state.wisps,
    furStreakAmount: state.furStreakAmount,
    furStreakLength: state.furStreakLength,
    furStreakChunkSize: state.furChunkSize,
    furStreakContrast: state.furContrast,
    coatStreakStrengthScale: state.streakShading,
    coatDetailScale: state.coatDetailScale,
    chestFurLayerCount: state.chestLayerCount,
    chestFurChunkSize: state.chestChunkSize,
    chestFurOverlap: state.chestOverlap,
    chestFurFlowSpread: state.chestFlowSpread,
    chestFurVDepth: state.chestVDepth,
    cheekFurAmount: state.cheekPanelAmount,
    neckFurAmount: state.neckPanelAmount,
    bodyFurAmount: state.bodyPanelAmount,
    tailFurAmount: state.tailPanelAmount,
  };
}

function silhouetteVariantDefaults(technique) {
  const profile = state.silhouetteProfiles[technique];
  return {
    ...DEFAULTS,
    // These modes adjust coat-only fields on the duplicate. The saved body,
    // head, limb, paw, face, and tail-pose morphs remain at their defaults.
    fluff: profile.volume,
    // The generic wisps are narrow cones that read as spikes at these coat
    // volumes. Keep them off; the softer, wider native surface clumps below
    // carry H/I's silhouette detail instead.
    wisps: 0,
    furStreakAmount: profile.density,
    furStreakLength: profile.length,
    furStreakChunkSize: profile.width,
    chestFurChunkSize: profile.width,
    furStreakContrast: 0.14,
    coatStreakStrengthScale: 0.45,
    cheekFurAmount: profile.cheek,
    cheekRuff: profile.cheek,
    neckFurAmount: profile.neckChest,
    chestShoulderFurAmount: profile.neckChest,
    bodyFurAmount: profile.bodyLeg,
    bellyFurAmount: profile.bodyLeg,
    legFurAmount: profile.bodyLeg,
    tailFurAmount: profile.tail,
    tailFluff: profile.tail,
    thighFluff: Math.max(0, profile.bodyLeg - 0.8) * 0.55,
  };
}

function updateSilhouetteControlOutputs(technique = state.technique) {
  const profile = state.silhouetteProfiles[technique];
  if (!profile) return;
  const fields = {
    silhouetteVolume: 'volume',
    silhouetteClumpDensity: 'density',
    silhouetteClumpLength: 'length',
    silhouetteClumpWidth: 'width',
    silhouetteCheek: 'cheek',
    silhouetteNeckChest: 'neckChest',
    silhouetteBodyLeg: 'bodyLeg',
    silhouetteTail: 'tail',
  };
  for (const [id, key] of Object.entries(fields)) {
    const input = document.querySelector(`#${id}`);
    const output = document.querySelector(`#${id}Value`);
    input.value = profile[key];
    output.textContent = Number(profile[key]).toFixed(2);
  }
}

function updateJControlOutputs() {
  const fields = {
    jStrokeDensity: state.jStrokeDensity,
    jStrokeLength: state.jStrokeLength,
    jShadeContrast: state.jShadeContrast,
    jInkStrength: state.jInkStrength,
    jLighting: state.jLighting,
  };
  for (const [id, value] of Object.entries(fields)) {
    const input = document.querySelector(`#${id}`);
    const output = document.querySelector(`#${id}Value`);
    input.value = value;
    output.textContent = Number(value).toFixed(2);
  }
}

function disposeObject(root) {
  const geometries = new Set(), materials = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

function rebuild() {
  const start = performance.now();
  let experimentFailure = '';
  if (catGroup) { scene.remove(catGroup); disposeObject(catGroup); }
  disposePersianManeGTextures();
  catGroup = new THREE.Group();
  catGroup.name = 'CADS_Fur_Lab_Study_Persian';
  const perGroup = state.compare ? 2 : 1;
  for (let i = 0; i < state.cats; i++) {
    for (let j = 0; j < perGroup; j++) {
      const experiment = !state.compare || j === 1;
      const isSilhouetteMode = ['H', 'I'].includes(state.technique);
      const baseCatParams = experiment && state.technique === 'F'
        ? furVariantDefaults()
        : experiment && isSilhouetteMode
          ? silhouetteVariantDefaults(state.technique)
          : DEFAULTS;
      const catParams = state.technique === 'G'
        ? { ...baseCatParams, furTipSketchInk: state.furTipSketchInk }
        : baseCatParams;
      const cat = buildPersianCat(catParams);
      cat.name = `${experiment && state.technique !== 'baseline' ? state.technique : 'Baseline'}_${i + 1}`;
      cat.position.x = (i - (state.cats - 1) / 2) * 0.82 + (state.compare ? (j === 0 ? -0.22 : 0.22) : 0);
      catGroup.add(cat);
      if (experiment && ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'J'].includes(state.technique)) {
        const targets = eligibleMeshes(cat);
        try {
          if (state.technique === 'F') {
            // F tunes the duplicate model's native region-aware coat system;
            // keep its connected fur geometry on cheeks, chest, legs, and tail.
          } else if (state.technique === 'G') {
            addPersianManeG(cat, {
              ...catParams,
              maneSideWrap: state.maneSideWrap,
              maneSideTuck: state.maneSideTuck,
              maneSideRise: state.maneSideRise,
              maneOuterRootReach: state.maneOuterRootReach,
              maneSideBlendStart: state.maneSideBlendStart,
              maneDrop: state.maneDrop,
              maneCenterVDepth: state.maneCenterVDepth,
              maneTipCount: state.maneTipCount,
              maneTipTaper: state.maneTipTaper,
              maneTipWidth: state.maneTipWidth,
              maneTipSharpness: state.maneTipSharpness,
              maneTipNaturalness: state.maneTipNaturalness,
              furTipSketchInk: state.furTipSketchInk,
              maneRootHeight: state.maneRootHeight,
              manePuff: state.manePuff,
              manePaintContrast: state.manePaintContrast,
              maneLockColor: state.maneLockColor,
              maneShadowColor: state.maneShadowColor,
              maneHighlightColor: state.maneHighlightColor,
              maneUpperRow: state.maneUpperRow,
              maneUpperRowSize: state.maneUpperRowSize,
              maneRowOverlap: state.maneRowOverlap,
              maneUpperRowPuff: state.maneUpperRowPuff,
            }, renderer.capabilities.getMaxAnisotropy());
          } else if (state.technique === 'J') {
            isolateGBaseCoat(cat);
            applyJPaintedCoat(cat);
          } else {
            setTargetRegionsVisible(cat, false);
            addGeometryLocks(cat, targets, state.technique);
            addPaintAndNormalPatches(cat, targets, state.technique);
          }
        } catch (error) {
          console.error(`${state.technique} experiment rebuild failed:`, error);
          experimentFailure = `${state.technique} rebuild failed: ${error.message}`;
          try {
            setTargetRegionsVisible(cat, true);
          } catch (restoreError) {
            console.error('Could not restore the baseline coat:', restoreError);
          }
        }
      }
      applyCelShading(cat);
      if (state.technique === 'J') addJInkOutline(cat);
    }
  }
  scene.add(catGroup);
  renderer.toneMapping = state.celShading ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  const isJ = state.technique === 'J';
  hemi.intensity = isJ ? 1.05 : 1.3;
  sun.intensity = isJ ? 1.9 : 1.7;
  fill.intensity = isJ ? state.jLighting * 0.42 : state.celShading ? 0 : 0.45;
  rim.intensity = isJ ? state.jLighting : 0;
  setView(state.view);
  buildMs = performance.now() - start;
  document.querySelector('#techName').textContent = techniqueInfo[state.technique][0];
  document.querySelector('#techDescription').textContent = experimentFailure || techniqueInfo[state.technique][1];
  frameSamples = 0;
  cpuFrameMs = 0;
  warmupFrames = 30;
  document.querySelector('#comparison').checked = state.compare;
  document.querySelector('#lockControls').hidden = !['A', 'C', 'D', 'E'].includes(state.technique);
  document.querySelector('#panelControls').hidden = state.technique !== 'F';
  document.querySelector('#gControls').hidden = state.technique !== 'G';
  document.querySelector('#jControls').hidden = state.technique !== 'J';
  document.querySelector('#jReference').hidden = state.technique !== 'J';
  document.querySelector('#silhouetteControls').hidden = !['H', 'I'].includes(state.technique);
  document.querySelector('#silhouetteReference').hidden = !['H', 'I'].includes(state.technique);
  if (['H', 'I'].includes(state.technique)) updateSilhouetteControlOutputs();
  if (state.technique === 'J') updateJControlOutputs();
  updateMetrics();
}

function updateMetrics() {
  let tris = 0, methodTris = 0, methodDraws = 0, integratedTris = 0, paintedMeshes = 0, outlineTris = 0, visibleMeshes = 0, geometries = new Set(), materialCount = new Set(), textures = new Set(), texMemory = 0;
  const meshBreakdown = new Map();
  if (catGroup) catGroup.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    visibleMeshes++;
    const g = o.geometry;
    geometries.add(g);
    const objectTris = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    tris += objectTris;
    const objectDraws = Math.max(1, Array.isArray(o.material) ? o.material.length : 1);
    if (o.userData.furTechnique) { methodTris += objectTris; methodDraws += objectDraws; }
    const integrated = Boolean(o.userData.integratedFurTechnique);
    if (integrated) integratedTris += o.userData.sculptedTriangles || objectTris;
    const painted = Boolean(o.userData.coatPaintTreatment);
    if (painted) paintedMeshes++;
    const outline = Boolean(o.userData.coatOutlineTechnique);
    if (outline) outlineTris += o.userData.outlineTriangles || objectTris;
    const row = meshBreakdown.get(o.name) || { meshes: 0, triangles: 0, draws: 0, fur: false, integrated: false, painted: false, outline: false };
    row.meshes++;
    row.triangles += objectTris;
    row.draws += objectDraws;
    row.fur ||= Boolean(o.userData.furTechnique);
    row.integrated ||= integrated;
    row.painted ||= painted;
    row.outline ||= outline;
    meshBreakdown.set(o.name, row);
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
      materialCount.add(m);
      for (const key of ['map', 'normalMap']) {
        const tex = m[key];
        if (tex?.image) textures.add(tex);
      }
    }
  });
  for (const tex of textures) texMemory += (tex.image.width || 0) * (tex.image.height || 0) * 4;
  const calls = renderer.info.render.calls;
  const dpr = renderer.getPixelRatio();
  const totalCats = state.cats * (state.compare ? 2 : 1);
  const gMetric = integratedTris ? ` · G in-body ${Math.round(integratedTris).toLocaleString()} tris, +0 meshes` : '';
  const jMetric = state.technique === 'J' ? ` · paint on ${paintedMeshes} base meshes · ink contour ${Math.round(outlineTris).toLocaleString()} tris` : '';
  const stats = `Triangles ${Math.round(tris).toLocaleString()} · fur add-on ${Math.round(methodTris).toLocaleString()} tris/${methodDraws} draw(s)${gMetric}${jMetric} · ${visibleMeshes} visible meshes · draw calls ${calls} · CPU frame ${frameSamples ? (cpuFrameMs / frameSamples).toFixed(2) : 'warming'} ms · build ${buildMs.toFixed(0)} ms · textures ~${(texMemory / 1024).toFixed(0)} KiB · DPR ${dpr} · ${totalCats} cat(s)`;
  document.querySelector('#metrics').textContent = stats;
  const auditRows = [...meshBreakdown.entries()].sort((a, b) => b[1].triangles - a[1].triangles);
  const audit = document.querySelector('#sceneAuditBody');
  audit.innerHTML = `<div>${Math.round(tris).toLocaleString()} triangles across ${visibleMeshes} visible meshes, ${geometries.size} unique geometries, ${materialCount.size} materials. Renderer reports ${calls} calls for ${totalCats} cat(s).</div><table><thead><tr><th>Mesh</th><th>Count</th><th>Triangles</th><th>Draws*</th></tr></thead><tbody>${auditRows.map(([name, row]) => `<tr${row.fur || row.integrated || row.outline ? ' style="font-weight:700"' : ''}><td>${name}${row.integrated ? ' · G in-place' : ''}${row.painted ? ' · J painted coat' : ''}${row.outline ? ' · J render-only outline' : ''}</td><td>${row.meshes}</td><td>${Math.round(row.triangles).toLocaleString()}</td><td>${row.draws}</td></tr>`).join('')}</tbody></table><div>*Per-mesh estimate from material slots; renderer total is the measured scene draw-call count. Fur add-on: ${Math.round(methodTris).toLocaleString()} triangles / ${methodDraws} draw(s).</div>`;
}

async function exportLiveGManeSource() {
  try {
    if (state.technique !== 'G') {
      state.technique = 'G';
      document.querySelector('#technique').value = 'G';
      rebuild();
    }
    const rowNames = ['G_ChestMane_Row_1_Upper', 'G_ChestMane_Row_2_Main'];
    const gCat = catGroup.children.find((cat) => rowNames.every((name) => cat.getObjectByName(name)));
    if (!gCat) throw new Error('The Fur Lab G rows are not present in the current scene.');
    const source = new THREE.Group();
    source.name = 'FurLab_G_TwoRow_Mane';
    for (const name of rowNames) {
      const mesh = gCat.getObjectByName(name);
      const row = mesh.clone();
      row.geometry = mesh.geometry;
      const standardize = (material) => new THREE.MeshStandardMaterial({
        name: material.name,
        color: material.color,
        map: material.map,
        vertexColors: material.vertexColors,
        transparent: material.transparent,
        opacity: material.opacity,
        side: THREE.DoubleSide,
        roughness: 0.98,
        metalness: 0,
      });
      row.material = Array.isArray(mesh.material) ? mesh.material.map(standardize) : standardize(mesh.material);
      source.add(row);
    }
    const glb = await new GLTFExporter().parseAsync(source, { binary: true });
    const bytes = new Uint8Array(glb);
    const response = await fetch('/save/g_mane_source.glb', { method: 'POST', body: bytes });
    if (!response.ok) throw new Error(`source save failed (${response.status})`);
    document.querySelector('#techDescription').textContent = `Saved the actual Fur Lab G rows (${(bytes.length / 1024).toFixed(0)} KiB) for Persis.`;
  } catch (error) {
    console.error('Could not export the live Fur Lab G mane:', error);
    document.querySelector('#techDescription').textContent = `G row export failed: ${error.message}`;
  }
}

function setView(name) {
  const views = {
    front: [0, 0.34, 1.3],
    threeQuarter: [0.82, 0.48, 1.3],
    side: [1.35, 0.35, 0],
    rear: [0, 0.35, -1.3],
  };
  const [x, y, z] = views[name];
  controls.target.set(0, 0.19, -0.04);
  const distanceScale = state.cats > 1 ? 1 + (state.cats - 1) * 1.15 : (state.compare ? 1.9 : 1);
  camera.position.set(x * distanceScale, 0.19 + (y - 0.19) * distanceScale, -0.04 + (z + 0.04) * distanceScale);
  camera.lookAt(controls.target);
  controls.update();
}

document.querySelector('#technique').addEventListener('change', (event) => {
  state.technique = event.target.value;
  if (['H', 'I'].includes(state.technique)) updateSilhouetteControlOutputs();
  try {
    rebuild();
  } catch (error) {
    console.error('Fur Lab rebuild failed:', error);
    setTargetRegionsVisible(catGroup, true);
    if (catGroup && catGroup.parent !== scene) scene.add(catGroup);
    document.querySelector('#techName').textContent = techniqueInfo[state.technique][0];
    document.querySelector('#techDescription').textContent = `Preview error: ${error.message}`;
    updateMetrics();
  }
});
document.querySelector('#cats').addEventListener('change', (event) => { state.cats = Number(event.target.value); rebuild(); });
document.querySelector('#comparison').addEventListener('change', (event) => { state.compare = event.target.checked; rebuild(); });
document.querySelector('#celShading').addEventListener('change', (event) => { state.celShading = event.target.checked; rebuild(); });
document.querySelector('#lockCount').addEventListener('input', (event) => {
  state.lockCount = Number(event.target.value);
  document.querySelector('#lockCountValue').textContent = state.lockCount;
  if (['A', 'C', 'D', 'E'].includes(state.technique)) rebuild();
});
document.querySelector('#lockScale').addEventListener('input', (event) => {
  state.lockScale = Number(event.target.value);
  document.querySelector('#lockScaleValue').textContent = state.lockScale.toFixed(2);
  if (['A', 'C', 'D', 'E'].includes(state.technique)) rebuild();
});
for (const id of ['cheekPanelAmount', 'neckPanelAmount', 'bodyPanelAmount', 'tailPanelAmount', 'chestLayerCount', 'chestChunkSize', 'furStreakLength', 'furChunkSize', 'chestFlowSpread', 'chestOverlap', 'chestVDepth', 'coatVolume', 'wisps', 'furStreakAmount', 'furContrast', 'streakShading', 'coatDetailScale']) {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${id}Value`);
  input.addEventListener('input', () => { output.textContent = Number(input.value).toFixed(id.includes('Count') ? 0 : 2); });
  input.addEventListener('change', () => {
    state[id] = Number(input.value);
    if (state.technique === 'F') rebuild();
  });
}
const maneControlFormatters = {
  maneDrop: (value) => `${value.toFixed(2)}×`,
  manePuff: (value) => `${value.toFixed(2)}×`,
  manePaintContrast: (value) => `${value.toFixed(2)}×`,
  maneUpperRowSize: (value) => `${value.toFixed(2)}×`,
  maneUpperRowPuff: (value) => `${value.toFixed(2)}×`,
  maneRowOverlap: (value) => value.toFixed(2),
  maneCenterVDepth: (value) => `${value.toFixed(2)}×`,
  maneTipCount: (value) => value.toFixed(0),
  maneTipTaper: (value) => `${value.toFixed(2)}×`,
  maneTipWidth: (value) => `${value.toFixed(2)}×`,
  maneTipSharpness: (value) => value.toFixed(2),
  maneTipNaturalness: (value) => value.toFixed(2),
  furTipSketchInk: (value) => value.toFixed(2),
  maneRootHeight: (value) => `${value.toFixed(2)} cm`,
  maneSideWrap: (value) => `${value.toFixed(0)}°`,
  maneSideTuck: (value) => `${value.toFixed(2)} cm`,
  maneSideRise: (value) => `${value.toFixed(2)} cm`,
  maneOuterRootReach: (value) => `${value.toFixed(0)}%`,
  maneSideBlendStart: (value) => `${value.toFixed(0)}%`,
};
for (const id of Object.keys(maneControlFormatters)) {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${id}Value`);
  const updateOutput = () => { output.textContent = maneControlFormatters[id](Number(input.value)); };
  input.addEventListener('input', updateOutput);
  input.addEventListener('change', () => {
    state[id] = Number(input.value);
    if (state.technique === 'G') rebuild();
  });
}
document.querySelector('#maneUpperRow').addEventListener('change', (event) => {
  state.maneUpperRow = event.target.checked;
  if (state.technique === 'G') rebuild();
});
document.querySelector('#manePalette').addEventListener('change', (event) => {
  state.manePalette = event.target.value;
  const palette = manePalettes[state.manePalette];
  if (palette) {
    state.maneLockColor = palette.lock;
    state.maneShadowColor = palette.shadow;
    state.maneHighlightColor = palette.highlight;
    document.querySelector('#maneLockColor').value = palette.lock;
    document.querySelector('#maneShadowColor').value = palette.shadow;
    document.querySelector('#maneHighlightColor').value = palette.highlight;
  }
  if (state.technique === 'G') rebuild();
});
for (const [id, field] of Object.entries({
  maneLockColor: 'maneLockColor',
  maneShadowColor: 'maneShadowColor',
  maneHighlightColor: 'maneHighlightColor',
})) {
  document.querySelector(`#${id}`).addEventListener('change', (event) => {
    state[field] = event.target.value;
    state.manePalette = 'custom';
    document.querySelector('#manePalette').value = 'custom';
    if (state.technique === 'G') rebuild();
  });
}
const silhouetteControlFields = {
  silhouetteVolume: 'volume',
  silhouetteClumpDensity: 'density',
  silhouetteClumpLength: 'length',
  silhouetteClumpWidth: 'width',
  silhouetteCheek: 'cheek',
  silhouetteNeckChest: 'neckChest',
  silhouetteBodyLeg: 'bodyLeg',
  silhouetteTail: 'tail',
};
for (const [id, field] of Object.entries(silhouetteControlFields)) {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${id}Value`);
  input.addEventListener('input', () => { output.textContent = Number(input.value).toFixed(2); });
  input.addEventListener('change', () => {
    if (!['H', 'I'].includes(state.technique)) return;
    state.silhouetteProfiles[state.technique][field] = Number(input.value);
    rebuild();
  });
}
const jControlFields = {
  jStrokeDensity: 'jStrokeDensity',
  jStrokeLength: 'jStrokeLength',
  jShadeContrast: 'jShadeContrast',
  jInkStrength: 'jInkStrength',
  jLighting: 'jLighting',
};
for (const [id, field] of Object.entries(jControlFields)) {
  const input = document.querySelector(`#${id}`);
  const output = document.querySelector(`#${id}Value`);
  input.addEventListener('input', () => { output.textContent = Number(input.value).toFixed(2); });
  input.addEventListener('change', () => {
    if (state.technique !== 'J') return;
    state[field] = Number(input.value);
    if (['jStrokeDensity', 'jStrokeLength', 'jShadeContrast'].includes(field)) {
      jCoatTexture?.dispose();
      jCoatTexture = null;
    }
    rebuild();
  });
}
document.querySelector('#dpr').addEventListener('change', (event) => {
  state.dpr = Number(event.target.value); renderer.setPixelRatio(state.dpr); renderer.setSize(innerWidth, innerHeight); rebuild();
});
document.querySelector('#viewFront').addEventListener('click', () => { state.view = 'front'; setView(state.view); });
document.querySelector('#viewThreeQuarter').addEventListener('click', () => { state.view = 'threeQuarter'; setView(state.view); });
document.querySelector('#viewSide').addEventListener('click', () => { state.view = 'side'; setView(state.view); });
document.querySelector('#viewRear').addEventListener('click', () => { state.view = 'rear'; setView(state.view); });
document.querySelector('#capture').addEventListener('click', () => {
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = `fur_${state.technique}_${state.view}_dpr${state.dpr}.png`;
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
});
document.querySelector('#exportGManeSource').addEventListener('click', exportLiveGManeSource);

rebuild();
setView('threeQuarter');
let previous = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  controls.update();
  const before = performance.now();
  renderer.render(scene, camera);
  if (warmupFrames > 0) warmupFrames--;
  else {
    cpuFrameMs += performance.now() - before;
    frameSamples++;
  }
  if (now - previous > 500) { updateMetrics(); previous = now; }
}
requestAnimationFrame(animate);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
