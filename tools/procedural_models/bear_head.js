import * as THREE from 'three';

// ---------------------------------------------------------------------------
// ZZZ Ben Bigger Palette & Shared Shader Uniforms
// ---------------------------------------------------------------------------
export const PALETTE = {
  furLit: 0x72645d,
  furShadow: 0x564b46,
  furDeep: 0x3e3633,
  furRim: 0x8f8077,
  muzzleLit: 0xbea989,
  muzzleShadow: 0x948269,
  nose: 0x232123,
  noseRim: 0x3f3d42,
  ink: 0x28211f,
  scarLit: 0xe2ded6,
  scarShadow: 0xbab5ad,
  teeth: 0xebe7df,
  outline: 0x28211f,
};

export const SHADER_PARAMS = {
  keyAzimuth: 36,
  keyElevation: 44,
  celThreshold: 0.08,
  celSoftness: 0.11,
  rimStrength: 0.26,
  rimPower: 3.6,
  outlineWidth: 0.0028,
  showOutlines: true,
};

const sharedUniforms = {
  uKeyDir: { value: new THREE.Vector3(0.42, 0.69, 0.58).normalize() },
  uCelThreshold: { value: SHADER_PARAMS.celThreshold },
  uCelSoftness: { value: SHADER_PARAMS.celSoftness },
  uRimStrength: { value: SHADER_PARAMS.rimStrength },
  uRimPower: { value: SHADER_PARAMS.rimPower },
  uOutlineWidth: { value: SHADER_PARAMS.outlineWidth },
  uOutlineColor: { value: new THREE.Color(PALETTE.outline) },
};

export function syncShaderUniforms() {
  const az = THREE.MathUtils.degToRad(SHADER_PARAMS.keyAzimuth);
  const el = THREE.MathUtils.degToRad(SHADER_PARAMS.keyElevation);
  sharedUniforms.uKeyDir.value.set(
    Math.cos(el) * Math.sin(az),
    Math.sin(el),
    Math.cos(el) * Math.cos(az),
  ).normalize();
  sharedUniforms.uCelThreshold.value = SHADER_PARAMS.celThreshold;
  sharedUniforms.uCelSoftness.value = SHADER_PARAMS.celSoftness;
  sharedUniforms.uRimStrength.value = SHADER_PARAMS.rimStrength;
  sharedUniforms.uRimPower.value = SHADER_PARAMS.rimPower;
  sharedUniforms.uOutlineWidth.value = SHADER_PARAMS.outlineWidth;
}

// ---------------------------------------------------------------------------
// Custom GLSL Cel Shader
// ---------------------------------------------------------------------------
const TOON_VERT = /* glsl */ `
  attribute vec3 color;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vVertColor;

  void main() {
    vUv = uv;
    vVertColor = color;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const TOON_FRAG = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uShadowTint;
  uniform vec3 uRimColor;
  uniform vec3 uKeyDir;
  uniform float uCelThreshold;
  uniform float uCelSoftness;
  uniform float uRimStrength;
  uniform float uRimPower;
  uniform float uSpecularStrength;
  uniform sampler2D uMap;
  uniform float uHasMap;

  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec2 vUv;
  varying vec3 vVertColor;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uKeyDir);

    float ndotl = dot(N, L);
    float ao = clamp(vVertColor.r, 0.35, 1.0);
    float litMetric = ndotl * 0.85 + N.y * 0.15 - (1.0 - ao) * 0.45;

    float celBand = smoothstep(
      uCelThreshold - uCelSoftness,
      uCelThreshold + uCelSoftness,
      litMetric
    );

    vec3 albedo = uBaseColor;
    if (uHasMap > 0.5) {
      vec4 tex = texture2D(uMap, vUv);
      albedo *= tex.rgb;
    }

    vec3 shade = mix(uShadowTint, vec3(1.0), celBand);
    vec3 col = albedo * shade;

    // Subtle top-hemisphere ambient lift
    col *= mix(0.92, 1.04, clamp(N.y * 0.5 + 0.5, 0.0, 1.0));

    // Crisp Fresnel rim highlight
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), uRimPower);
    float rimMask = smoothstep(-0.1, 0.6, ndotl * 0.6 + N.y * 0.45);
    float rimStep = smoothstep(0.45, 0.62, fresnel * rimMask);
    // Do not wash out dark ink lines with rim light
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    col = mix(col, uRimColor, rimStep * uRimStrength * smoothstep(0.08, 0.28, luma));

    if (uSpecularStrength > 0.01) {
      vec3 H = normalize(L + V);
      float spec = pow(max(dot(N, H), 0.0), 36.0);
      float specStep = smoothstep(0.45, 0.58, spec);
      col += vec3(0.18) * specStep * uSpecularStrength;
    }

    col *= mix(0.76, 1.0, ao);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function ensureVertexColors(geometry, fill = 1.0) {
  if (!geometry.attributes.color) {
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    colors.fill(fill);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  return geometry;
}

function createToonMaterial({
  baseColor = 0xffffff,
  shadowTint = 0x786c67,
  rimColor = PALETTE.furRim,
  rimMult = 1.0,
  specularStrength = 0.0,
  map = null,
}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseColor) },
      uShadowTint: { value: new THREE.Color(shadowTint) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uKeyDir: sharedUniforms.uKeyDir,
      uCelThreshold: sharedUniforms.uCelThreshold,
      uCelSoftness: sharedUniforms.uCelSoftness,
      uRimStrength: { value: SHADER_PARAMS.rimStrength * rimMult },
      uRimPower: sharedUniforms.uRimPower,
      uSpecularStrength: { value: specularStrength },
      uMap: { value: map },
      uHasMap: { value: map ? 1.0 : 0.0 },
      _rimMult: { value: rimMult },
    },
    vertexShader: TOON_VERT,
    fragmentShader: TOON_FRAG,
  });
}

// ---------------------------------------------------------------------------
// Inverted-Hull Ink Outline System
// ---------------------------------------------------------------------------
const OUTLINE_VERT = /* glsl */ `
  attribute vec3 aSmoothNormal;
  uniform float uOutlineWidth;
  uniform float uOutlineMult;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 worldNormal = normalize(mat3(modelMatrix) * aSmoothNormal);
    float dist = length(cameraPosition - worldPos.xyz);
    float width = uOutlineWidth * uOutlineMult * clamp(dist * 0.55, 0.55, 1.65);
    worldPos.xyz += worldNormal * width;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const OUTLINE_FRAG = /* glsl */ `
  uniform vec3 uOutlineColor;
  void main() {
    gl_FragColor = vec4(uOutlineColor, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function computeSmoothNormals(geometry) {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  const map = new Map();
  const keyFor = (i) =>
    `${Math.round(pos.getX(i) * 5000)}_${Math.round(pos.getY(i) * 5000)}_${Math.round(pos.getZ(i) * 5000)}`;

  for (let i = 0; i < pos.count; i++) {
    const k = keyFor(i);
    let acc = map.get(k);
    if (!acc) {
      acc = new THREE.Vector3();
      map.set(k, acc);
    }
    acc.x += norm.getX(i);
    acc.y += norm.getY(i);
    acc.z += norm.getZ(i);
  }

  const smooth = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const acc = map.get(keyFor(i)).clone().normalize();
    smooth[i * 3] = acc.x;
    smooth[i * 3 + 1] = acc.y;
    smooth[i * 3 + 2] = acc.z;
  }
  geometry.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smooth, 3));
}

function addOutlineMesh(parentMesh, outlineMeshes, mult = 1.0) {
  const geom = parentMesh.geometry;
  if (!geom.attributes.aSmoothNormal) {
    computeSmoothNormals(geom);
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uOutlineWidth: sharedUniforms.uOutlineWidth,
      uOutlineMult: { value: mult },
      uOutlineColor: sharedUniforms.uOutlineColor,
    },
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(geom, mat);
  outline.name = `${parentMesh.name}_outline`;
  outline.renderOrder = -1;
  parentMesh.add(outline);
  outlineMeshes.push(outline);
  return outline;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------------------
// Unified Bust Parametric Surface (shared by Bust & Mane Tiers)
// ---------------------------------------------------------------------------
// v in [0, 1] from crown (0) to chest base (1), theta in [-PI, PI] (0 = +Z front)
function bustSurfacePoint(theta, v) {
  const yTop = 0.56;
  const yBot = -0.52;
  const y = THREE.MathUtils.lerp(yTop, yBot, v);

  // Continuous bell/cone profile: crown dome -> wide cheeks -> massive sloping shoulders
  const dome = Math.pow(Math.sin(Math.min(1, v * 3.8) * Math.PI * 0.5), 0.55);
  let rx = dome * (0.24 + 0.30 * Math.pow(v, 0.85));
  let rz = dome * (0.23 + 0.16 * Math.sin(v * Math.PI * 0.78));

  // Taper into a V-point at the bottom of the chest mane
  if (v > 0.68) {
    const botT = smoothstep(0.68, 1.0, v);
    rx *= 1.0 - botT * 0.48;
    rz *= 1.0 - botT * 0.36;
  }

  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);

  let x = sinT * rx;
  let z = cosT * rz;

  // Integrated sculptural brow + trapezoidal muzzle on the +Z front
  if (cosT > 0) {
    // Brow ridge overhanging the eye sockets (y ~ 0.33..0.41)
    const browY = Math.exp(-Math.pow((y - 0.355) / 0.065, 2));
    const browX = 1.0 - smoothstep(0.18, 0.32, Math.abs(x));
    z += browY * browX * 0.028 * cosT;

    // Subtle eye socket recess (y ~ 0.27..0.33)
    const eyeY = Math.exp(-Math.pow((y - 0.305) / 0.042, 2));
    const eyeX = Math.exp(-Math.pow((Math.abs(x) - 0.125) / 0.065, 2));
    z -= eyeY * eyeX * 0.022;

    // Trapezoidal muzzle protrusion (y ~ 0.04..0.28)
    const muzzleY = smoothstep(0.01, 0.08, y) * (1.0 - smoothstep(0.24, 0.35, y));
    // Narrower at nasal bridge (y=0.28), wider at mouth/cheeks (y=0.12)
    const halfW = THREE.MathUtils.lerp(0.155, 0.075, smoothstep(0.10, 0.29, y));
    const muzzleX = 1.0 - smoothstep(halfW * 0.65, halfW * 1.25, Math.abs(x));
    const snoutPush = muzzleY * muzzleX * (0.145 - 0.035 * smoothstep(0.18, 0.32, y));
    z += snoutPush;

    // Chin curve & under-chin shadow recess (y ~ 0.02..0.06)
    const chinRecess = Math.exp(-Math.pow((y - 0.015) / 0.035, 2)) * muzzleX;
    z -= chinRecess * 0.028;

    // Barrel chest forward swell below the chin (y ~ -0.05..-0.45)
    const chestY = Math.sin(smoothstep(0.45, 0.98, v) * Math.PI);
    z += chestY * Math.pow(cosT, 1.4) * 0.075;
  }

  return new THREE.Vector3(x, y, z);
}

// ---------------------------------------------------------------------------
// High-Res 2048x2048 Procedural Face & Linework Texture
// ---------------------------------------------------------------------------
function createFaceTexture() {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Helper: map world (x, y) on front plane to texture pixel (px, py)
  // Front UV mapping: u = 0.5 + x / 0.90, v = (y + 0.55) / 1.15
  // Canvas Y is top-down: py = (1.0 - v) * size
  const toPx = (x, y) => [
    (0.5 + x / 0.90) * size,
    (1.0 - (y + 0.55) / 1.15) * size,
  ];

  // 1. Base smoky brown fur
  ctx.fillStyle = '#72645d';
  ctx.fillRect(0, 0, size, size);

  // Subtle under-chin & cheek shading on the base fur
  const [cx, cy] = toPx(0, 0.02);
  const chinGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 420);
  chinGrad.addColorStop(0, 'rgba(62, 54, 51, 0.45)');
  chinGrad.addColorStop(1, 'rgba(62, 54, 51, 0.0)');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(0, 0, size, size);

  // 2. Tan Trapezoidal / Shield Muzzle Mask
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...toPx(0, 0.305));
  ctx.bezierCurveTo(...toPx(0.055, 0.305), ...toPx(0.088, 0.265), ...toPx(0.118, 0.205));
  ctx.bezierCurveTo(...toPx(0.148, 0.145), ...toPx(0.160, 0.095), ...toPx(0.132, 0.058));
  ctx.bezierCurveTo(...toPx(0.085, 0.028), ...toPx(-0.085, 0.028), ...toPx(-0.132, 0.058));
  ctx.bezierCurveTo(...toPx(-0.160, 0.095), ...toPx(-0.148, 0.145), ...toPx(-0.118, 0.205));
  ctx.bezierCurveTo(...toPx(-0.088, 0.265), ...toPx(-0.055, 0.305), ...toPx(0, 0.305));
  ctx.closePath();

  const [mx0, my0] = toPx(0, 0.28);
  const [mx1, my1] = toPx(0, 0.03);
  const muzGrad = ctx.createLinearGradient(mx0, my0, mx1, my1);
  muzGrad.addColorStop(0, '#c6b192');
  muzGrad.addColorStop(0.68, '#bea989');
  muzGrad.addColorStop(1, '#9d8a6f');
  ctx.fillStyle = muzGrad;
  ctx.fill();

  // Subtle nasal bridge fur hatching lines (matching bear-mane-closeup.png)
  ctx.clip();
  ctx.strokeStyle = 'rgba(105, 90, 72, 0.22)';
  ctx.lineWidth = 2.5;
  for (let i = -8; i <= 8; i++) {
    const bx = i * 0.0085;
    ctx.beginPath();
    ctx.moveTo(...toPx(bx, 0.31));
    ctx.lineTo(...toPx(bx * 1.1, 0.245));
    ctx.stroke();
  }
  ctx.restore();

  // Crisp thin dark ink contour ONLY along the bottom chin/jaw rim of the muzzle
  ctx.strokeStyle = '#28211f';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.132, 0.062));
  ctx.bezierCurveTo(...toPx(-0.075, 0.030), ...toPx(0.075, 0.030), ...toPx(0.132, 0.062));
  ctx.stroke();

  // 3. Brow-bridge & Eye Socket Linework
  ctx.strokeStyle = '#241e1c';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Right brow furrow (viewer's left, x < 0)
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.025, 0.312));
  ctx.bezierCurveTo(...toPx(-0.055, 0.345), ...toPx(-0.095, 0.365), ...toPx(-0.145, 0.372));
  ctx.stroke();

  // Left brow furrow (viewer's right, x > 0)
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.moveTo(...toPx(0.022, 0.312));
  ctx.bezierCurveTo(...toPx(0.055, 0.340), ...toPx(0.095, 0.355), ...toPx(0.135, 0.360));
  ctx.stroke();

  // Right Closed Eye (viewer's left): bold calligraphic tapered black wedge
  ctx.fillStyle = '#181413';
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.068, 0.298));
  ctx.bezierCurveTo(...toPx(-0.105, 0.294), ...toPx(-0.155, 0.298), ...toPx(-0.195, 0.315));
  ctx.lineTo(...toPx(-0.185, 0.296));
  ctx.bezierCurveTo(...toPx(-0.145, 0.280), ...toPx(-0.098, 0.284), ...toPx(-0.068, 0.298));
  ctx.closePath();
  ctx.fill();

  // 4. Smug Asymmetric Grin & Clenched Teeth
  // Main smile curve
  ctx.strokeStyle = '#241e1c';
  ctx.lineWidth = 5.0;
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.088, 0.142));
  ctx.bezierCurveTo(...toPx(-0.035, 0.106), ...toPx(0.045, 0.106), ...toPx(0.098, 0.138));
  ctx.stroke();

  // Cheek dimple arcs '(' and ')' at smile corners
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.096, 0.156));
  ctx.quadraticCurveTo(...toPx(-0.106, 0.140), ...toPx(-0.092, 0.128));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(...toPx(0.104, 0.152));
  ctx.quadraticCurveTo(...toPx(0.114, 0.136), ...toPx(0.098, 0.124));
  ctx.stroke();

  // Clenched white teeth lens on center-right of the grin (sleek & thin)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...toPx(-0.024, 0.117));
  ctx.bezierCurveTo(...toPx(-0.005, 0.110), ...toPx(0.038, 0.110), ...toPx(0.056, 0.120));
  ctx.bezierCurveTo(...toPx(0.038, 0.126), ...toPx(-0.005, 0.125), ...toPx(-0.024, 0.117));
  ctx.closePath();
  ctx.fillStyle = '#ebe7df';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#241e1c';
  ctx.stroke();

  // Individual tooth tick marks
  ctx.clip();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#362e2b';
  for (let i = -2; i <= 4; i++) {
    const tx = i * 0.011 + 0.008;
    ctx.beginPath();
    ctx.moveTo(...toPx(tx, 0.105));
    ctx.lineTo(...toPx(tx, 0.130));
    ctx.stroke();
  }
  ctx.restore();

  // 5. Jagged Pale Ivory Star/X-Scar (viewer's right, x > 0)
  ctx.save();
  ctx.beginPath();
  const scarPts = [
    [0.068, 0.422],   // long upper-inner spike
    [0.122, 0.355],
    [0.158, 0.380],   // upper-right spur
    [0.145, 0.342],
    [0.188, 0.330],   // outer-right spur
    [0.155, 0.312],
    [0.228, 0.215],   // long lower-outer spike
    [0.132, 0.302],
    [0.088, 0.290],   // lower-inner spur
    [0.108, 0.318],
    [0.075, 0.338],   // inner-left spur
    [0.104, 0.342],
  ];
  ctx.moveTo(...toPx(scarPts[0][0], scarPts[0][1]));
  for (let i = 1; i < scarPts.length; i++) {
    ctx.lineTo(...toPx(scarPts[i][0], scarPts[i][1]));
  }
  ctx.closePath();

  const [sx0, sy0] = toPx(0.08, 0.41);
  const [sx1, sy1] = toPx(0.21, 0.22);
  const scarGrad = ctx.createLinearGradient(sx0, sy0, sx1, sy1);
  scarGrad.addColorStop(0, '#ece9e2');
  scarGrad.addColorStop(0.55, '#dedad2');
  scarGrad.addColorStop(1, '#c4bfb6');
  ctx.fillStyle = scarGrad;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------------------
// Inner Ear & Mane Tier Textures
// ---------------------------------------------------------------------------
function createInnerEarTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#72645d';
  ctx.fillRect(0, 0, size, size);

  // Cream-tan ear interior pad
  ctx.fillStyle = '#b9a68a';
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.52, size * 0.32, size * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark inner ear hollow & stylized anime C-hook crease
  ctx.fillStyle = '#473c36';
  ctx.beginPath();
  ctx.ellipse(size * 0.48, size * 0.56, size * 0.18, size * 0.16, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#28211f';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(size * 0.50, size * 0.54, size * 0.20, Math.PI * 0.9, Math.PI * 2.05);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createManeTierTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // WebGL flipY=true: tV=0 (top of tier) samples canvas bottom (y=h), tV=1 (jagged hem) samples canvas top (y=0)
  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, '#5a4e49');
  grad.addColorStop(0.32, '#72645d');
  grad.addColorStop(1, '#6f615a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Crisp thin dark ink edge along the bottom jagged hem (tV ~ 1.0 -> canvas y = 0..8)
  ctx.fillStyle = '#28211f';
  ctx.fillRect(0, 0, w, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------------
// 1. Unified Bust Builder
// ---------------------------------------------------------------------------
function buildUnifiedBust(bustMat, outlineMeshes) {
  const segsU = 96;
  const segsV = 80;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  for (let iv = 0; iv <= segsV; iv++) {
    const v = iv / segsV;
    for (let iu = 0; iu <= segsU; iu++) {
      const u = iu / segsU;
      const theta = (u - 0.5) * Math.PI * 2;
      const p = bustSurfacePoint(theta, v);
      positions.push(p.x, p.y, p.z);

      // Front-projected UV for the face & muzzle, clamping rear cleanly without straddling the muzzle
      const texU = p.z >= 0
        ? THREE.MathUtils.clamp(0.5 + p.x / 0.90, 0.02, 0.98)
        : (p.x >= 0 ? 0.98 : 0.02);
      const texV = p.z >= 0
        ? THREE.MathUtils.clamp((p.y + 0.55) / 1.15, 0.02, 0.98)
        : 0.95;
      uvs.push(texU, texV);

      // Subtle crevice AO under chin
      let ao = 1.0;
      if (p.z > 0.1 && p.y > -0.04 && p.y < 0.06 && Math.abs(p.x) < 0.18) {
        ao = 0.84;
      }
      colors.push(ao, ao, ao);
    }
  }

  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const bust = new THREE.Mesh(geom, bustMat);
  bust.name = 'UnifiedBust';
  addOutlineMesh(bust, outlineMeshes, 1.05);
  return bust;
}

// ---------------------------------------------------------------------------
// 2. 3D Sculpted Nose
// ---------------------------------------------------------------------------
function buildNose(noseMat, outlineMeshes) {
  const geom = new THREE.SphereGeometry(0.052, 28, 22);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y / 0.052;
    // Wide inverted-triangle / shield bear nose
    x *= 1.18 * (0.68 + 0.38 * smoothstep(-0.75, 0.55, ny));
    y *= 0.82;
    z *= 0.72;
    if (ny > 0.35) y -= (ny - 0.35) * 0.014;
    pos.setXYZ(i, x, y, z);
  }
  ensureVertexColors(geom, 1.0);
  geom.computeVertexNormals();

  const nose = new THREE.Mesh(geom, noseMat);
  nose.name = 'Nose';
  // Place flush on the front plane of the sculpted muzzle
  const noseBase = bustSurfacePoint(0, 0.315);
  nose.position.set(0, noseBase.y, noseBase.z + 0.008);
  addOutlineMesh(nose, outlineMeshes, 0.45);
  return nose;
}

// ---------------------------------------------------------------------------
// 3. Compact Rounded Bear Ears
// ---------------------------------------------------------------------------
function buildEars(furMat, earInnerMat, outlineMeshes) {
  const group = new THREE.Group();
  group.name = 'Ears';

  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.name = side < 0 ? 'Ear_R' : 'Ear_L';

    const outerGeom = new THREE.SphereGeometry(0.068, 24, 20);
    const pos = outerGeom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 1.04;
      let y = pos.getY(i) * 0.96;
      let z = pos.getZ(i) * 0.52;
      if (z > 0) {
        const r = Math.hypot(x, y) / 0.068;
        z -= Math.max(0, 1.0 - r * r) * 0.015;
      }
      pos.setXYZ(i, x, y, z);
    }
    ensureVertexColors(outerGeom, 0.98);
    outerGeom.computeVertexNormals();

    const outer = new THREE.Mesh(outerGeom, furMat);
    outer.name = `${earGroup.name}_Outer`;
    addOutlineMesh(outer, outlineMeshes, 0.95);
    earGroup.add(outer);

    const innerGeom = new THREE.CircleGeometry(0.048, 24);
    ensureVertexColors(innerGeom, 1.0);
    const inner = new THREE.Mesh(innerGeom, earInnerMat);
    inner.name = `${earGroup.name}_Inner`;
    inner.position.set(0, -0.004, 0.024);
    earGroup.add(inner);

    earGroup.position.set(side * 0.235, 0.480, -0.02);
    earGroup.rotation.set(0.06, side * 0.22, -side * 0.36);
    group.add(earGroup);
  });

  return group;
}

// ---------------------------------------------------------------------------
// 4. Cascading Tiered Fur-Apron Sheets & Cheek Silhouette Tufts
// ---------------------------------------------------------------------------
function createManeTierGeometry({
  vStart,
  vEnd,
  thetaSpan = Math.PI * 0.62,
  offsetStart = 0.008,
  offsetEnd = 0.028,
  teethCount = 9,
  toothAmp = 0.055,
  vCenterDrop = 0.085,
  rootAO = 0.76,
  segsU = 72,
  segsV = 18,
}) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const eps = 0.01;
  const p = new THREE.Vector3();
  const pu = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let iv = 0; iv <= segsV; iv++) {
    const tV = iv / segsV;
    for (let iu = 0; iu <= segsU; iu++) {
      const tU = iu / segsU;
      const theta = (tU - 0.5) * 2.0 * thetaSpan;

      // Explicit artist-directed jagged triangular hem
      const saw = Math.abs(((tU * teethCount) % 1) * 2 - 1);
      const centerV = Math.cos(tU * Math.PI - Math.PI * 0.5); // 1 at front center
      const vLocalEnd = vEnd + centerV * vCenterDrop - saw * toothAmp;
      const v = THREE.MathUtils.lerp(vStart, vLocalEnd, tV);

      const base = bustSurfacePoint(theta, Math.min(1.0, v));
      const pTheta = bustSurfacePoint(theta + eps, Math.min(1.0, v));
      const pV = bustSurfacePoint(theta, Math.min(1.0, v + eps));
      pu.subVectors(pTheta, base);
      pv.subVectors(pV, base);
      n.crossVectors(pv, pu).normalize();

      // Broad sculpted longitudinal ridge
      const ridge = Math.sin(tU * teethCount * Math.PI * 2) * 0.007 * smoothstep(0.15, 0.85, tV);
      const offset = THREE.MathUtils.lerp(offsetStart, offsetEnd, tV) + ridge;
      p.copy(base).addScaledVector(n, offset);

      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(tU, tV);

      // Crevice AO: darker at top overlap, lighter toward jagged hem
      const ao = THREE.MathUtils.lerp(rootAO, 1.0, smoothstep(0.0, 0.45, tV));
      colors.push(ao, ao, ao);
    }
  }

  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = iv * stride + iu;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  return geom;
}

function buildManeTiers(tierMat, furMat, outlineMeshes) {
  const group = new THREE.Group();
  group.name = 'ManeTiers';

  const tiers = [
    { vStart: 0.48, vEnd: 0.65, thetaSpan: 1.55, offsetStart: 0.001, offsetEnd: 0.022, teethCount: 7, toothAmp: 0.045, vCenterDrop: 0.06, rootAO: 1.0, out: 0.0 },
    { vStart: 0.57, vEnd: 0.78, thetaSpan: 1.75, offsetStart: 0.002, offsetEnd: 0.028, teethCount: 9, toothAmp: 0.058, vCenterDrop: 0.08, rootAO: 0.76, out: 0.0 },
    { vStart: 0.69, vEnd: 0.90, thetaSpan: 1.85, offsetStart: 0.003, offsetEnd: 0.032, teethCount: 11, toothAmp: 0.065, vCenterDrop: 0.10, rootAO: 0.76, out: 0.0 },
    { vStart: 0.79, vEnd: 0.98, thetaSpan: 1.65, offsetStart: 0.003, offsetEnd: 0.028, teethCount: 9, toothAmp: 0.060, vCenterDrop: 0.12, rootAO: 0.76, out: 0.0 },
  ];

  tiers.forEach((cfg, idx) => {
    const geom = createManeTierGeometry(cfg);
    const mesh = new THREE.Mesh(geom, tierMat);
    mesh.name = `ManeTier_${idx}`;
    if (cfg.out > 0) addOutlineMesh(mesh, outlineMeshes, cfg.out);
    group.add(mesh);
  });

  // Cheek & Side-Profile Blade Tufts for crisp jagged outer silhouette
  [-1, 1].forEach((side) => {
    const tag = side < 0 ? 'R' : 'L';
    const cheekTufts = [
      { x: side * 0.315, y: 0.24, z: 0.03, rx: 0.0, ry: side * 0.15, rz: side * 0.52, sx: 0.075, sy: 0.13 },
      { x: side * 0.355, y: 0.12, z: 0.02, rx: 0.0, ry: side * 0.12, rz: side * 0.58, sx: 0.085, sy: 0.15 },
    ];
    cheekTufts.forEach((t, i) => {
      const cone = new THREE.ConeGeometry(t.sx, t.sy, 8);
      cone.scale(1.0, 1.0, 0.45);
      ensureVertexColors(cone, 0.92);
      const mesh = new THREE.Mesh(cone, furMat);
      mesh.name = `CheekBlade_${tag}_${i}`;
      mesh.position.set(t.x, t.y, t.z);
      mesh.rotation.set(t.rx, t.ry, t.rz + Math.PI);
      addOutlineMesh(mesh, outlineMeshes, 0.85);
      group.add(mesh);
    });
  });

  return group;
}

// ---------------------------------------------------------------------------
// Main Public Builder
// ---------------------------------------------------------------------------
export function buildBearHead() {
  const root = new THREE.Group();
  root.name = 'BearHeadRoot';

  const outlineMeshes = [];
  const faceMap = createFaceTexture();
  const earInnerMap = createInnerEarTexture();
  const tierMap = createManeTierTexture();

  const mats = {
    bust: createToonMaterial({
      baseColor: 0xffffff,
      shadowTint: 0x7b6f6a,
      rimColor: PALETTE.furRim,
      rimMult: 0.9,
      map: faceMap,
    }),
    fur: createToonMaterial({
      baseColor: PALETTE.furLit,
      shadowTint: 0x776a64,
      rimColor: PALETTE.furRim,
      rimMult: 1.0,
    }),
    tier: createToonMaterial({
      baseColor: 0xffffff,
      shadowTint: 0x756862,
      rimColor: PALETTE.furRim,
      rimMult: 0.85,
      map: tierMap,
    }),
    earInner: createToonMaterial({
      baseColor: 0xffffff,
      shadowTint: 0x827469,
      rimColor: PALETTE.muzzleLit,
      rimMult: 0.3,
      map: earInnerMap,
    }),
    nose: createToonMaterial({
      baseColor: PALETTE.nose,
      shadowTint: 0x555055,
      rimColor: PALETTE.noseRim,
      rimMult: 0.6,
      specularStrength: 0.4,
    }),
  };

  root.add(buildUnifiedBust(mats.bust, outlineMeshes));
  root.add(buildNose(mats.nose, outlineMeshes));
  root.add(buildEars(mats.fur, mats.earInner, outlineMeshes));
  root.add(buildManeTiers(mats.tier, mats.fur, outlineMeshes));

  // Slight confident head tilt matching reference
  root.rotation.set(-0.03, 0.0, 0.02);

  function setOutlinesVisible(visible) {
    outlineMeshes.forEach((m) => {
      m.visible = visible;
    });
  }

  function updateMaterialRimStrength() {
    Object.values(mats).forEach((m) => {
      if (m.uniforms && m.uniforms._rimMult) {
        m.uniforms.uRimStrength.value = SHADER_PARAMS.rimStrength * m.uniforms._rimMult.value;
      }
    });
  }

  return {
    root,
    mats,
    outlineMeshes,
    setOutlinesVisible,
    updateMaterialRimStrength,
  };
}
