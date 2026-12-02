import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildPersianCat, DEFAULTS } from './persian_cat_fur_study.js';

const canvas = document.querySelector('#view');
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
scene.add(new THREE.HemisphereLight(0xfff8ee, 0xb9ad9c, 1.3));
const sun = new THREE.DirectionalLight(0xffffff, 1.7);
sun.position.set(0.6, 1.2, 0.9);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffdfbd, 0.45);
fill.position.set(-0.8, 0.45, -0.6);
scene.add(fill);

const state = { technique: 'baseline', cats: 1, dpr: 1, lockCount: 20, lockScale: 0.8, compare: false, view: 'threeQuarter' };
let catGroup;
let buildMs = 0;
let cpuFrameMs = 0;
let frameSamples = 0;
let warmupFrames = 30;
let strokeMap;
let normalMap;
const techniqueInfo = {
  baseline: ['Baseline', 'The saved Persian fur study, unchanged.'],
  A: ['A · Sculpted locks', 'Large, soft volumetric locks define coat silhouette and overlap.'],
  B: ['B · Painted fur', 'Directional strokes live on a transparent CanvasTexture over chest and legs.'],
  C: ['C · Geometry + paint', 'Macro locks shape the outline; the CanvasTexture adds internal strokes.'],
  D: ['D · Geometry + normal', 'Sculpted locks with lighting responsive stroke relief from a normal map.'],
  E: ['E · Lightweight hybrid', 'Sparse silhouette locks, painted strokes, and subtle normal relief.'],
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

function setTargetRegionsVisible(root, visible) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    if (object.name === 'BodyBib_LayeredClumps' || /^LegFur_(FL|FR|BL|BR)$/.test(object.name)) object.visible = visible;
  });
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
  if (catGroup) { scene.remove(catGroup); disposeObject(catGroup); }
  catGroup = new THREE.Group();
  catGroup.name = 'CADS_Fur_Lab_Study_Persian';
  const perGroup = state.compare ? 2 : 1;
  for (let i = 0; i < state.cats; i++) {
    for (let j = 0; j < perGroup; j++) {
      const experiment = !state.compare || j === 1;
      const cat = buildPersianCat(DEFAULTS);
      cat.name = `${experiment && state.technique !== 'baseline' ? state.technique : 'Baseline'}_${i + 1}`;
      cat.position.x = (i - (state.cats - 1) / 2) * 0.82 + (state.compare ? (j === 0 ? -0.22 : 0.22) : 0);
      catGroup.add(cat);
      if (experiment && state.technique !== 'baseline') {
        const targets = eligibleMeshes(cat);
        setTargetRegionsVisible(cat, false);
        addGeometryLocks(cat, targets, state.technique);
        addPaintAndNormalPatches(cat, targets, state.technique);
      }
    }
  }
  scene.add(catGroup);
  setView(state.view);
  buildMs = performance.now() - start;
  document.querySelector('#techName').textContent = techniqueInfo[state.technique][0];
  document.querySelector('#techDescription').textContent = techniqueInfo[state.technique][1];
  frameSamples = 0;
  cpuFrameMs = 0;
  warmupFrames = 30;
  document.querySelector('#comparison').checked = state.compare;
  document.querySelector('#lockControls').hidden = !['A', 'C', 'D', 'E'].includes(state.technique);
  updateMetrics();
}

function updateMetrics() {
  let tris = 0, geometries = new Set(), materialCount = new Set(), textures = new Set(), texMemory = 0;
  if (catGroup) catGroup.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry;
    geometries.add(g);
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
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
  const stats = `Triangles ${Math.round(tris).toLocaleString()} · draw calls ${calls} · CPU frame ${frameSamples ? (cpuFrameMs / frameSamples).toFixed(2) : 'warming'} ms · build ${buildMs.toFixed(0)} ms · textures ~${(texMemory / 1024).toFixed(0)} KiB · DPR ${dpr} · ${totalCats} cat(s)`;
  document.querySelector('#metrics').textContent = stats;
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
  const distanceScale = state.cats > 1 ? 1 + (state.cats - 1) * 0.72 : (state.compare ? 1.9 : 1);
  camera.position.set(x * distanceScale, 0.19 + (y - 0.19) * distanceScale, -0.04 + (z + 0.04) * distanceScale);
  camera.lookAt(controls.target);
  controls.update();
}

document.querySelector('#technique').addEventListener('change', (event) => { state.technique = event.target.value; rebuild(); });
document.querySelector('#cats').addEventListener('change', (event) => { state.cats = Number(event.target.value); rebuild(); });
document.querySelector('#comparison').addEventListener('change', (event) => { state.compare = event.target.checked; rebuild(); });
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
