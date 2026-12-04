import * as THREE from 'three';
import { DEFAULTS } from './persian_cat_fur_study.js';

const gManeTextures = new Map();
const manePalettes = {
  persian: { lock: '#c6b9aa', shadow: '#786d65', highlight: '#fbf5ec' },
  maineCoon: { lock: '#9a7049', shadow: '#45342a', highlight: '#e1c29a' },
  blueSmoke: { lock: '#81848a', shadow: '#43474d', highlight: '#e8e7e2' },
};

export const MANE_G_DEFAULTS = Object.freeze({
  maneDrop: 1,
  manePuff: 0.05,
  maneCenterVDepth: 1.25,
  maneTipCount: 14,
  maneTipTaper: 1,
  maneTipWidth: 1.15,
  maneTipSharpness: 0.72,
  maneTipNaturalness: 0.65,
  maneRootHeight: 0,
  // Match the Fur Lab G reference view, where restraint keeps the broad
  // painted locks from reading like ordinary vertical coat streaks.
  manePaintContrast: 0.05,
  maneSilhouetteInk: 1,
  maneLockSeamInk: 0.55,
  manePalette: 'persian',
  maneLockColor: '#c6b9aa',
  maneShadowColor: '#786d65',
  maneHighlightColor: '#fbf5ec',
  maneUpperRow: true,
  maneUpperRowSize: 0.55,
  maneRowOverlap: 0.35,
  maneUpperRowPuff: 0.05,
  maneSideWrap: 73,
  maneSideTuck: 2.5,
  maneSideRise: 5.25,
  maneOuterRootReach: 92,
  maneSideBlendStart: 48,
});

export function buildDirectChestMane(cat, params = DEFAULTS, layer = {}) {
  // One flat chest sheet; its top edge has seven pointed roots that sew into
  // sampled points along the neck/chest seam, and its lower edge has many mane tips.
  const body = cat.getObjectByName('Body');
  if (!body) return null;
  cat.updateWorldMatrix(true, false);
  body.updateWorldMatrix(true, false);
  const inverseRoot = cat.matrixWorld.clone().invert();
  const bounds = new THREE.Box3().setFromObject(body).applyMatrix4(inverseRoot);
  const center = bounds.getCenter(new THREE.Vector3());
  const radii = bounds.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const head = cat.getObjectByName('Head');
  const chin = cat.getObjectByName('Chin');
  const neck = cat.getObjectByName('Neck');
  const chinFill = cat.getObjectByName('ChinFill');
  const neckBounds = neck ? new THREE.Box3().setFromObject(neck).applyMatrix4(inverseRoot) : bounds;
  const chinBounds = chinFill ? new THREE.Box3().setFromObject(chinFill).applyMatrix4(inverseRoot) : neckBounds;
  const neckTopY = chinFill ? chinBounds.max.y - 0.008 : neckBounds.max.y - 0.05;
  const layerSize = THREE.MathUtils.clamp(layer.size ?? 1, 0.25, 1);
  const layerDepthScale = THREE.MathUtils.clamp(layer.depthScale ?? layerSize, 0.2, 1.5);
  const layerTipScale = THREE.MathUtils.clamp(layer.tipScale ?? layerSize, 0.25, 1);
  const layerSurfaceOffset = Math.max(0, layer.surfaceOffset ?? 0);
  const paintGroupSize = Math.max(2, Math.round(layer.paintGroupSize ?? 4));
  const chestWidthRatio = (params.chestWidth ?? DEFAULTS.chestWidth) / DEFAULTS.chestWidth;
  const chestDepthRatio = (params.chestDepth ?? DEFAULTS.chestDepth) / DEFAULTS.chestDepth;
  const thetaSpan = THREE.MathUtils.clamp(
    (params.maneSideWrap ?? 80) * Math.PI / 180 + (chestWidthRatio - 1) * 0.12,
    1.1, 1.85,
  ) * (0.78 + 0.22 * layerSize);
  const sideTuckInset = Math.max(0, params.maneSideTuck ?? 2.5) / 100;
  const sideRise = (params.maneSideRise ?? 4) / 100;
  const baseOuterRootReach = THREE.MathUtils.clamp((params.maneOuterRootReach ?? 92) / 100, 0.8, 0.98);
  const sideBlendStart = THREE.MathUtils.clamp((params.maneSideBlendStart ?? 48) / 100, 0.2, 0.75);
  const maneDrop = (params.maneDrop ?? 1) * layerDepthScale;
  const centerVDepth = params.maneCenterVDepth ?? 1;
  const tipWidthScale = (params.maneTipWidth ?? 1) * layerSize;
  const tipSharpness = params.maneTipSharpness ?? 0.72;
  const tipNaturalness = THREE.MathUtils.clamp(params.maneTipNaturalness ?? 0.65, 0, 1);
  const tipTaper = THREE.MathUtils.clamp(params.maneTipTaper ?? 1, 0, 2);
  const manePuff = THREE.MathUtils.clamp(params.manePuff ?? 1, 0, 2);
  const rootHeight = (params.maneRootHeight ?? 0) / 100;
  // Raising the mane attaches it higher around the neck, so fan its seven
  // seam roots farther toward the sides. Lower roots tuck in more narrowly.
  const heightRootSpread = 0.06 * THREE.MathUtils.clamp(rootHeight / 0.05, -1, 1);
  const outerRootReach = THREE.MathUtils.clamp(baseOuterRootReach + heightRootSpread, 0.8, 0.98);
  const sideBlendEnd = Math.max(sideBlendStart + 0.03, outerRootReach);
  const raycaster = new THREE.Raycaster();
  const localOrigin = new THREE.Vector3();
  const raycastSurfaceAt = (theta, y, targets) => {
    const radial = new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    localOrigin.set(center.x + radial.x * radii.x * 1.24, y, center.z + radial.z * radii.z * 1.24);
    const origin = cat.localToWorld(localOrigin.clone());
    const direction = new THREE.Vector3(
      -radial.x / Math.max(1e-5, radii.x), 0,
      -radial.z / Math.max(1e-5, radii.z),
    ).normalize().transformDirection(cat.matrixWorld);
    raycaster.set(origin, direction);
    const hits = raycaster.intersectObjects(targets.filter(Boolean), false);
    return hits.length ? cat.worldToLocal(hits[0].point.clone()) : null;
  };
  const surfaceAt = (theta, y, lift = 0.026, targetOverride = null) => {
    const radial = new THREE.Vector3(Math.sin(theta), 0, Math.cos(theta));
    // Keep the sheet ray-fitted to the chest morph, while letting G puff it
    // away from that surface. One preserves today's clearance; zero hugs the
    // chest with a tiny anti-z-fighting gap, and two doubles the lift.
    const surfaceLift = lift > 0
      ? Math.max(0.001, 0.002 + (lift - 0.002) * manePuff) + layerSurfaceOffset
      : lift;
    const targets = targetOverride ?? (y > center.y + radii.y * 0.16
      ? [head, chin, chinFill, neck, body]
      : y > center.y - radii.y * 0.04
        ? [neck, body]
        : [body]);
    const hitPoint = raycastSurfaceAt(theta, y, targets);
    // Keep the coat just clear of the base surface so it cannot disappear
    // behind the neck/body or z-fight into a hollow-looking cutout.
    if (hitPoint) return hitPoint.addScaledVector(radial, surfaceLift);
    return new THREE.Vector3(center.x + radial.x * radii.x * 0.86, y, center.z + radial.z * radii.z * 0.98 + surfaceLift);
  };
  const acrossSteps = layer.resolutionX ?? 48, downSteps = layer.resolutionY ?? 18;
  const baseTips = [
    { x: -0.91, width: 0.115, depth: 0.32 }, { x: -0.73, width: 0.12, depth: 0.39 },
    { x: -0.54, width: 0.11, depth: 0.43 }, { x: -0.35, width: 0.125, depth: 0.48 },
    { x: -0.15, width: 0.115, depth: 0.58 }, { x: 0.05, width: 0.105, depth: 0.48 },
    { x: 0.25, width: 0.115, depth: 0.58 }, { x: 0.45, width: 0.13, depth: 0.49 },
    { x: 0.65, width: 0.11, depth: 0.43 }, { x: 0.83, width: 0.12, depth: 0.37 },
    { x: 0.98, width: 0.09, depth: 0.29 },
  ];
  const tipCount = Math.round(THREE.MathUtils.clamp((params.maneTipCount ?? 11) * layerTipScale, 7, 15));
  const sampledTips = tipCount === baseTips.length ? baseTips : Array.from({ length: tipCount }, (_, index) => {
    const at = index / (tipCount - 1) * (baseTips.length - 1);
    const i = Math.floor(at), blend = at - i;
    const a = baseTips[i], b = baseTips[Math.min(i + 1, baseTips.length - 1)];
    return {
      x: THREE.MathUtils.lerp(a.x, b.x, blend),
      width: THREE.MathUtils.lerp(a.width, b.width, blend),
      depth: THREE.MathUtils.lerp(a.depth, b.depth, blend),
    };
  });
  // Merge an even center pair into one broad centered lock. For odd counts,
  // The taper below makes the centered lock the strongest point, then softly
  // reduces nearby lock depth toward the outer edges of the mane.
  const centerIndex = Math.floor(tipCount / 2);
  if (tipCount % 2 === 0) {
    const leftCenter = sampledTips[centerIndex - 1];
    const rightCenter = sampledTips[centerIndex];
    const centerDepth = Math.max(leftCenter.depth, rightCenter.depth);
    sampledTips.splice(centerIndex - 1, 2, {
      x: 0,
      width: Math.max(leftCenter.width, rightCenter.width) * 1.25,
      // The upper sheet should sit over the mane as a soft row, not make a
      // second centered spike that splits the main row's single center tip.
      depth: centerDepth * (layer.row === 1 ? 0.04 : 1),
      centerLock: true,
    });
  } else {
    const centerTip = sampledTips[centerIndex];
    const leftTip = sampledTips[centerIndex - 1];
    const rightTip = sampledTips[centerIndex + 1];
    const centerDepth = Math.max(centerTip.depth, leftTip.depth, rightTip.depth);
    sampledTips[centerIndex] = {
      ...centerTip,
      x: 0,
      width: Math.max(centerTip.width, leftTip.width, rightTip.width) * 1.2,
      depth: centerDepth * (layer.row === 1 ? 0.04 : 1),
      centerLock: true,
    };
  }
  const tips = sampledTips.map((tip, index) => {
    const phase = index * 2.399963 + (layer.row ?? 2) * 1.71;
    const edgeDamping = 1 - THREE.MathUtils.smoothstep(Math.abs(tip.x), 0.78, 0.99);
    const centerFalloff = Math.exp(-Math.pow(Math.abs(tip.x) / 0.36, 1.35));
    // Taper the neighboring locks down toward the sides while keeping the
    // center lock at its anatomically authored length. The previous version
    // multiplied the center by two overlapping boosts, turning this control
    // into a long spear instead of a center-to-side size gradient.
    const sideDepthScale = 1 - 0.18 * tipTaper * (1 - centerFalloff);
    return {
      x: THREE.MathUtils.clamp(tip.x + (tip.centerLock ? 0 : Math.sin(phase * 1.17) * 0.018 * tipNaturalness * edgeDamping), -0.99, 0.99),
      width: tip.width * (1 + Math.sin(phase * 1.63 + 0.4) * 0.11 * tipNaturalness),
      depth: tip.depth
        * (tip.centerLock ? 1 : 1 + Math.sin(phase * 1.31 + 1.2) * 0.12 * tipNaturalness)
        * sideDepthScale,
      skew: tip.centerLock ? 0 : Math.sin(phase * 0.89 + 0.7) * 0.14 * tipNaturalness,
      bend: tip.centerLock ? 0 : Math.sin(phase * 1.07 + 0.3) * 0.032 * tipNaturalness * edgeDamping,
    };
  });
  const tipDepthAt = (across, progress = 1) => tips.reduce((depth, tip) => {
    const bendProgress = THREE.MathUtils.smoothstep(progress, 0.38, 1);
    const offset = across - (tip.x + tip.bend * bendProgress);
    const sideSkew = offset < 0 ? 1 + tip.skew : 1 - tip.skew;
    const sideSharpness = tipSharpness * (offset < 0 ? 1 - tip.skew * 0.22 : 1 + tip.skew * 0.22);
    const point = Math.max(0, 1 - Math.abs(offset) / (tip.width * tipWidthScale * sideSkew));
    return Math.max(depth, tip.depth * maneDrop * chestDepthRatio * Math.pow(point, sideSharpness));
  }, 0);
  // Apply the V control as a broad center drop, separate from each tuft's
  // local depth. That keeps the overall chest V while preserving a shallow
  // notch between the two center locks.
  const centerVDepthAt = (across) => {
    const distance = Math.abs(across);
    const broadV = 1 - THREE.MathUtils.smoothstep(distance, 0, 0.86);
    return (centerVDepth - 1) * 0.42 * broadV * layerDepthScale;
  };
  const sidePointY = center.y + radii.y * 0.12;
  const sideTaperAt = (across) => THREE.MathUtils.smoothstep(Math.abs(across), 0.82, 1);
  const upperYAt = (across) => {
    const chestRootY = center.y + radii.y * (0.06 + 0.14 * chestDepthRatio);
    return THREE.MathUtils.lerp(neckTopY, chestRootY, THREE.MathUtils.smoothstep(Math.abs(across), 0.12, 0.92)) + rootHeight;
  };
  const lowerYAt = (across, progress = 1) => THREE.MathUtils.lerp(
    center.y - radii.y * (0.06 + tipDepthAt(across, progress) + centerVDepthAt(across)),
    sidePointY,
    sideTaperAt(across),
  );
  // Seven seam attachment points make pointed roots; the gaps between them
  // dip slightly so the neck edge reads as connected fur, not a straight cap.
  const seamRootYAt = (across) => {
    const baseY = upperYAt(across);
    const sideBlend = THREE.MathUtils.smoothstep(Math.abs(across), sideBlendStart, sideBlendEnd);
    return baseY + sideRise * sideBlend;
  };
  const anchorStart = (1 - outerRootReach) * 0.5;
  const anchorEnd = 1 - anchorStart;
  const anchorCount = 7, seamSteps = anchorCount - 1;
  const seamSamples = Array.from({ length: anchorCount }, (_, i) => {
    const u = anchorStart + (anchorEnd - anchorStart) * i / seamSteps;
    const across = u * 2 - 1;
    const sideRoot = Math.abs(across) > sideBlendStart;
    // Side roots rise slightly into the neck/body join; central roots tuck
    // under the chin. Both begin inside the coat.
    return surfaceAt(across * thetaSpan, seamRootYAt(across), sideRoot ? -sideTuckInset : -0.012, sideRoot ? [neck, body] : null);
  });
  const seamCurve = new THREE.CatmullRomCurve3(seamSamples, false, 'centripetal');
  const seamAt = (u) => seamCurve.getPoint(THREE.MathUtils.clamp((u - anchorStart) / (anchorEnd - anchorStart), 0, 1));
  const attachmentBandAt = (u) => THREE.MathUtils.smoothstep(u, anchorStart - 0.06, anchorStart + 0.015)
    * (1 - THREE.MathUtils.smoothstep(u, anchorEnd - 0.015, anchorEnd + 0.06));
  const attachmentGapAt = (u) => {
    const phase = THREE.MathUtils.clamp((u - anchorStart) / (anchorEnd - anchorStart), 0, 1) * seamSteps;
    const within = phase - Math.floor(phase);
    // Keep the seven roots legible while making the seam read as continuously
    // stitched into the neck instead of opening dark gaps between attachment points.
    return 0.009 * chestDepthRatio * Math.pow(Math.sin(Math.PI * within), 0.82);
  };
  const topYAt = (u, across) => {
    const band = attachmentBandAt(u);
    const seamY = seamAt(u).y - 0.002;
    return THREE.MathUtils.lerp(upperYAt(across), seamY - attachmentGapAt(u), band);
  };
  const yAt = (u, across, v) => THREE.MathUtils.lerp(
    topYAt(u, across), lowerYAt(across, v), v,
  );
  // Keep ray casts sparse; the seam fix below limits how far the interpolated
  // sheet can sit inside the chest between these samples.
  const surfaceRowStride = Math.max(2, Math.round(downSteps / 6));
  const surfaceSamples = Array.from({ length: acrossSteps + 1 }, (_, col) => {
    const u = col / acrossSteps;
    const across = u * 2 - 1;
    const theta = across * thetaSpan;
    const samples = [];
    for (let row = 0; row <= downSteps; row += surfaceRowStride) {
      const v = row / downSteps;
      const regularLift = THREE.MathUtils.lerp(-0.002, 0.026, THREE.MathUtils.smoothstep(v, 0, 0.06));
      const sideRoot = Math.abs(across) > sideBlendStart;
      const sideLift = THREE.MathUtils.lerp(-Math.min(sideTuckInset, 0.002), 0.026, THREE.MathUtils.smoothstep(v, 0, 0.06));
      samples.push({ row, point: surfaceAt(theta, yAt(u, across, v), sideRoot ? sideLift : regularLift, sideRoot ? [neck, body] : null) });
    }
    if (samples[samples.length - 1].row !== downSteps) {
      const v = 1;
      samples.push({ row: downSteps, point: surfaceAt(theta, yAt(u, across, v), 0.026) });
    }
    return samples;
  });
  const positions = [], colors = [], uvs = [], indices = [];
  const tipSketchInk = THREE.MathUtils.clamp(params.furTipSketchInk ?? 0.65, 0, 1.5);
  const tipPencilShadeAt = (across, v) => {
    if (tipSketchInk <= 0.001) return 0;
    const reveal = THREE.MathUtils.smoothstep(v, 0.7, 0.98);
    if (reveal <= 0) return 0;
    let strongestStroke = 0;
    for (let tipIndex = 0; tipIndex < tips.length; tipIndex++) {
      const tip = tips[tipIndex];
      const side = tipIndex % 2 === 0 ? -1 : 1;
      const tipHalfWidth = tip.width * tipWidthScale;
      const startX = tip.x + side * tipHalfWidth * 0.54;
      const strokeX = THREE.MathUtils.lerp(startX, tip.x, reveal);
        const strokeWidth = tipHalfWidth * 0.18;
      const line = 1 - THREE.MathUtils.smoothstep(
        Math.abs(across - strokeX), strokeWidth * 0.34, strokeWidth,
      );
      const brokenPressure = 0.78 + 0.22 * Math.sin((tipIndex + 1) * 8.13 + v * 23.7);
      strongestStroke = Math.max(strongestStroke, line * reveal * brokenPressure);
    }
    return strongestStroke * tipSketchInk * 0.28;
  };
  for (let row = 0; row <= downSteps; row++) {
    const v = row / downSteps;
    for (let col = 0; col <= acrossSteps; col++) {
      const u = col / acrossSteps;
      const across = u * 2 - 1;
      const tipDepth = tipDepthAt(across, v);
      const y = yAt(u, across, v);
      // Follow the real head/neck/chest surface at every grid point. The former
      // ellipsoid approximation could run inside the modeled anatomy between
      // the seven sampled roots, making the mane look hollow or detached.
      const samples = surfaceSamples[col];
      const sampleIndex = Math.min(samples.length - 2, Math.floor(row / surfaceRowStride));
      const lowerSample = samples[sampleIndex], upperSample = samples[sampleIndex + 1];
      const sampleBlend = (row - lowerSample.row) / (upperSample.row - lowerSample.row);
      const surface = lowerSample.point.clone().lerp(upperSample.point, sampleBlend);
      const seam = seamAt(u);
      const seamWeight = (1 - THREE.MathUtils.smoothstep(v, 0, 0.05))
        * attachmentBandAt(u);
      const tipLean = tips.reduce((sum, tip) => {
        const influence = Math.max(0, 1 - Math.abs(across - tip.x) / (tip.width * tipWidthScale * 1.3));
        return sum + tip.bend * Math.pow(influence, 2) * Math.pow(v, 2);
      }, 0);
      // Keep the central lock anchored to the cat's midline. Neighboring
      // natural bends fade in only outside this small center band.
      const centerBendFade = THREE.MathUtils.smoothstep(Math.abs(across), 0, 0.14);
      const x = THREE.MathUtils.lerp(surface.x, seam.x, seamWeight) + tipLean * centerBendFade * radii.x * 0.9;
      const z = THREE.MathUtils.lerp(surface.z, seam.z, seamWeight);
      const edgeShade = Math.pow(Math.abs(across), 3);
      const tipShade = tipDepth > 0.02 ? THREE.MathUtils.smoothstep(v, 0.8, 1) * 0.07 : 0;
      const pencilLine = tipPencilShadeAt(across, v);
      const brokenTipEdge = 0.72 + 0.28 * Math.sin((Math.round((across + 1) * 53) + 1) * 7.7);
      const pencilTipContour = tipDepth > 0.02
        ? THREE.MathUtils.clamp(tipSketchInk, 0, 1.5) * 0.18
          * THREE.MathUtils.smoothstep(tipDepth, 0.12, 0.36)
          * THREE.MathUtils.smoothstep(v, 0.94, 1) * brokenTipEdge
        : 0;
      const pencilShade = Math.max(pencilLine, pencilTipContour);
      const baked = THREE.MathUtils.clamp(0.96 - edgeShade * 0.06 - tipShade - pencilShade, 0.3, 1.02);
      positions.push(x, y, z);
      colors.push(baked, baked * 0.99, baked * 0.97);
      // Flip the texture's vertical coordinate so its top paints the neck
      // roots and its bottom paints the pointed mane tips.
      uvs.push(u, 1 - v);
    }
  }
  for (let row = 0; row < downSteps; row++) for (let col = 0; col < acrossSteps; col++) {
    const a = row * (acrossSteps + 1) + col, b = a + 1, c = a + acrossSteps + 1, d = c + 1;
    indices.push(a, b, c, b, d, c);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const paintContrast = THREE.MathUtils.clamp(params.manePaintContrast ?? 1, 0, 1.5);
  const paintColors = {
    lock: params.maneLockColor ?? manePalettes.persian.lock,
    shadow: params.maneShadowColor ?? manePalettes.persian.shadow,
    highlight: params.maneHighlightColor ?? manePalettes.persian.highlight,
  };
  const seamInk = THREE.MathUtils.clamp(params.maneLockSeamInk ?? 0.55, 0, 1)
    * THREE.MathUtils.clamp(layer.seamScale ?? 1, 0, 1);
  const paintTexture = getGManePaintTexture(tips, tipWidthScale, paintContrast, seamInk, paintColors, paintGroupSize, tipNaturalness, tipSketchInk, layer.maxAnisotropy ?? 8);
  const mane = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    name: 'G_PainterlyChestMane_Material', color: new THREE.Color(params.furColour ?? '#f4efe8'), map: paintTexture, vertexColors: true,
    roughness: 0.98, metalness: 0, flatShading: false, side: THREE.DoubleSide,
  }));
  mane.name = layer.name ?? 'G_ChestMane_WraparoundLeaf';
  mane.userData.furTechnique = 'G painted wraparound chest mane row';
  mane.userData.maneRow = layer.row ?? 2;
  mane.userData.triangles = geometry.index.count / 3;
  cat.add(mane);
  return mane;
}

export function prepareGFullCoat(root) {
  // Keep the full G coat across the body, belly, limbs, head, and tail. The
  // two G rows replace the fur-study chest bib and neck/chin filler, so hide
  // those legacy chest pieces instead of stacking them behind the new mane.
  const legacyChestCoat = /^(?:BodyBib_.*|Neck(?:_.*)?|ChinFill)$/;
  root.traverse((object) => {
    if (object.isMesh && legacyChestCoat.test(object.name)) object.visible = false;
  });
}

export function preparePersisCoat(root) {
  prepareGFullCoat(root);
  // Persis keeps G's chest mane plus the selected head, tail, and Sandy leg
  // coat. Remove the fur-study neck/chin filler and duplicate body/neck patch
  // meshes so the old bib silhouette cannot remain behind the G rows.
  const duplicatePatches = /^(?:Body(?:Belly)?|Neck)_(?:SurfaceStreaks|FlameStreaks|Locks)$/;
  root.traverse((object) => {
    if (object.isMesh && (object.name === 'Neck' || object.name === 'ChinFill' || duplicatePatches.test(object.name))) {
      object.visible = false;
    }
  });
}

// Experiment J paints the underlying coat surfaces, so remove the prebuilt
// geometry and streak overlays while leaving anatomy, face details, and paws
// intact. This export is shared with the Fur Lab's J-mode scene builder.
export function isolateGBaseCoat(root) {
  const coatDetail = /(?:_Locks$|_SurfaceStreaks$|_FlameStreaks$|_StreakLocks$|^BodyBib_|^LegFur_|^Face_Frame_Locks$)/;
  root.traverse((object) => {
    if (object.isMesh && coatDetail.test(object.name)) object.visible = false;
  });
}

function maneRgba(hex, alpha) {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function createGManePaintTexture(tips, tipWidthScale, contrast, seamInk, colors, groupSize, tipNaturalness, tipSketchInk, maxAnisotropy = 8) {
  const width = tips.length <= 10 ? 512 : 1024;
  const height = width / 2;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const strength = THREE.MathUtils.clamp(contrast, 0, 1.5);
  ctx.fillStyle = '#fffdf9';
  ctx.fillRect(0, 0, width, height);

  // A soft root-to-tip underpainting keeps the leaf from reading as a flat
  // white card while preserving the Persian coat colour.
  let wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, maneRgba(colors.shadow, 0.13 * strength));
  wash.addColorStop(0.18, maneRgba(colors.lock, 0.08 * strength));
  wash.addColorStop(0.68, maneRgba(colors.highlight, 0.035 * strength));
  wash.addColorStop(1, maneRgba(colors.shadow, 0.11 * strength));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  const ordered = [...tips].sort((a, b) => a.x - b.x);
  const paintedLocks = [];
  for (let start = 0; start < ordered.length; start += groupSize) {
    const group = ordered.slice(start, start + groupSize).map((tip, index) => {
      const halfWidth = Math.max(15, tip.width * tipWidthScale * width * 0.38);
      return {
        x: (tip.x + (tip.bend ?? 0) + 1) * 0.5 * width + Math.sin((start + index) * 1.7) * halfWidth * 0.09,
        y: height * THREE.MathUtils.clamp(0.57 + tip.depth * 0.58, 0.72, 0.97),
        halfWidth,
        skew: tip.skew ?? 0,
        bend: tip.bend ?? 0,
      };
    });
    const first = group[0], last = group[group.length - 1];
    const edgeLeft = first.x - first.halfWidth * 0.72;
    const edgeRight = last.x + last.halfWidth * 0.72;
    const sweep = (start / groupSize) % 2 === 0 ? 1 : -1;
    const rootCenter = (first.x + last.x) * 0.5 + sweep * (edgeRight - edgeLeft) * 0.18;
    const rootHalfWidth = Math.max((edgeRight - edgeLeft) * 0.58, 38);
    const body = new Path2D();
    body.moveTo(rootCenter - rootHalfWidth, 0);
    body.bezierCurveTo(edgeLeft - 6, height * 0.25, edgeLeft - 2, height * 0.43, first.x, first.y);
    for (let i = 1; i < group.length; i++) {
      const previous = group[i - 1], current = group[i];
      const valleyX = (previous.x + current.x) * 0.5;
      const valleyY = Math.max(height * 0.6, Math.min(previous.y, current.y) - height * 0.085);
      body.quadraticCurveTo(valleyX, valleyY, current.x, current.y);
    }
    body.bezierCurveTo(edgeRight + 2, height * 0.43, edgeRight + 6, height * 0.25, rootCenter + rootHalfWidth, 0);
    body.quadraticCurveTo(rootCenter, height * 0.035, rootCenter - rootHalfWidth, 0);
    paintedLocks.push({ body, group, rootCenter, rootHalfWidth, edgeLeft, edgeRight });

    const gradient = ctx.createLinearGradient(rootCenter, 0, rootCenter, height);
    gradient.addColorStop(0, maneRgba(colors.shadow, 0.22 * strength));
    gradient.addColorStop(0.32, maneRgba(colors.lock, 0.34 * strength));
    gradient.addColorStop(0.74, maneRgba(colors.highlight, 0.26 * strength));
    gradient.addColorStop(1, maneRgba(colors.shadow, 0.28 * strength));
    ctx.fillStyle = gradient;
    ctx.fill(body);
    const crossLight = ctx.createLinearGradient(edgeLeft, 0, edgeRight, 0);
    crossLight.addColorStop(0, maneRgba(colors.shadow, 0.1 * strength));
    crossLight.addColorStop(0.36, maneRgba(colors.lock, 0.025 * strength));
    crossLight.addColorStop(0.58, maneRgba(colors.highlight, 0.12 * strength));
    crossLight.addColorStop(1, maneRgba(colors.shadow, 0.095 * strength));
    ctx.fillStyle = crossLight;
    ctx.fill(body);
  }

  // Baked light and shadow describe broad, overlapping, multi-tip locks. The
  // groups deliberately span several silhouette tips, avoiding the ribbed
  // one-stripe-per-tip look while keeping the coat as one flat leaf mesh.
  for (const [index, lock] of paintedLocks.entries()) {
    const { body, group, rootCenter, rootHalfWidth } = lock;
    ctx.save();
    ctx.clip(body);
    ctx.globalAlpha = 0.72;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = maneRgba(colors.shadow, 0.15 * strength);
    ctx.lineWidth = Math.max(8, rootHalfWidth * 0.2);
    ctx.beginPath();
    ctx.moveTo(rootCenter + rootHalfWidth * 0.58, height * 0.04);
    ctx.bezierCurveTo(rootCenter + rootHalfWidth * 0.76, height * 0.22, rootCenter + rootHalfWidth * 0.36, height * 0.47, group[group.length - 1].x, group[group.length - 1].y * 0.9);
    ctx.stroke();

    ctx.strokeStyle = maneRgba(colors.highlight, 0.32 * strength);
    ctx.lineWidth = Math.max(9, rootHalfWidth * 0.37);
    ctx.beginPath();
    ctx.moveTo(rootCenter - rootHalfWidth * 0.52, height * 0.08);
    ctx.bezierCurveTo(rootCenter - rootHalfWidth * 0.72, height * 0.25, rootCenter - rootHalfWidth * 0.24, height * 0.48, group[0].x, group[0].y * 0.82);
    ctx.stroke();

    // Two broken, soft brush marks per group add hand-painted texture without
    // carving bright grooves along every individual outline tip.
    for (let stroke = 0; stroke < 2; stroke++) {
      const offset = (stroke ? 0.18 : -0.14) * rootHalfWidth;
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = stroke
        ? maneRgba(colors.highlight, 0.075 * strength)
        : maneRgba(colors.shadow, 0.05 * strength);
      ctx.lineWidth = Math.max(1.5, rootHalfWidth * 0.03);
      ctx.beginPath();
      ctx.moveTo(rootCenter + offset * 0.35, height * (0.16 + index * 0.006));
      ctx.quadraticCurveTo(rootCenter + offset, height * 0.43, rootCenter + offset * 0.7, height * 0.72);
      ctx.stroke();
    }

    // Short terminal strokes split the broad tips into soft, swept locks.
    // This is baked into the existing coat texture and is independent of the
    // broad paint-contrast slider so low-contrast defaults still read as fur.
    if (tipNaturalness > 0.001) {
      for (let tipIndex = 0; tipIndex < group.length; tipIndex += 2) {
        const tip = group[tipIndex];
        const strokeLength = height * (0.045 + 0.07 * tipNaturalness);
        const startY = Math.max(height * 0.48, tip.y - strokeLength);
        const lean = tip.skew * tip.halfWidth * 0.22;
        const startX = tip.x - lean * 0.4;
        const endX = tip.x + lean * 0.6;
        const strokeLight = ctx.createLinearGradient(startX, startY, endX, tip.y);
        strokeLight.addColorStop(0, maneRgba(colors.shadow, 0));
        strokeLight.addColorStop(0.28, maneRgba(colors.shadow, 0.18 * tipNaturalness));
        strokeLight.addColorStop(0.72, maneRgba(colors.highlight, 0.16 * tipNaturalness));
        strokeLight.addColorStop(1, maneRgba(colors.highlight, 0));
        ctx.strokeStyle = strokeLight;
        ctx.lineWidth = Math.max(1.3, tip.halfWidth * 0.055);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(
          startX + lean * 0.15, startY + strokeLength * 0.38,
          endX - lean * 0.12, tip.y - strokeLength * 0.24,
          endX, tip.y,
        );
        ctx.stroke();
      }
    }

    // Fine graphite-like edge marks sit only at the terminal tips. They are
    // baked into this coat texture, so the mane keeps a clean mesh silhouette
    // while its points read as lightly sketched fur.
    if (tipSketchInk > 0.001) {
      for (let tipIndex = 0; tipIndex < group.length; tipIndex++) {
        const tip = group[tipIndex];
        const side = (tipIndex + index) % 2 === 0 ? -1 : 1;
        const strokeLength = height * (0.064 + 0.032 * tipNaturalness);
        const startY = Math.max(height * 0.5, tip.y - strokeLength);
        const startX = tip.x + side * tip.halfWidth * 0.52;
        const middleX = tip.x + side * tip.halfWidth * 0.27 + (tip.skew ?? 0) * tip.halfWidth * 0.08;
        const tipX = tip.x + side * tip.halfWidth * 0.025;
        const ink = THREE.MathUtils.clamp(tipSketchInk, 0, 1.5);
        const pencil = ctx.createLinearGradient(startX, startY, tipX, tip.y);
        pencil.addColorStop(0, maneRgba(colors.shadow, 0));
        pencil.addColorStop(0.2, maneRgba(colors.shadow, 0.3 * ink));
        pencil.addColorStop(0.72, maneRgba(colors.shadow, 0.52 * ink));
        pencil.addColorStop(1, maneRgba(colors.shadow, 0.2 * ink));
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = pencil;
        ctx.lineWidth = Math.max(1.7, tip.halfWidth * 0.06);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(middleX, tip.y - strokeLength * 0.28, tipX, tip.y);
        ctx.stroke();
      }
    }

    // Sparse, curved ink seams follow the painted lock flow. Alternating
    // groups leaves broad quiet areas and avoids tracing every silhouette tip.
    if (seamInk > 0.001 && index % 2 === 0) {
      const middleTip = group[Math.floor((group.length - 1) / 2)];
      const startX = rootCenter + (index % 4 === 0 ? -1 : 1) * rootHalfWidth * 0.1;
      const endX = middleTip.x + (index % 4 === 0 ? -1 : 1) * middleTip.halfWidth * 0.12;
      const startY = height * 0.12;
      const endY = middleTip.y * 0.88;
      const seamGradient = ctx.createLinearGradient(startX, startY, endX, endY);
      seamGradient.addColorStop(0, maneRgba(colors.shadow, 0));
      seamGradient.addColorStop(0.2, maneRgba(colors.shadow, 0.48 * seamInk));
      seamGradient.addColorStop(0.76, maneRgba(colors.shadow, 0.34 * seamInk));
      seamGradient.addColorStop(1, maneRgba(colors.shadow, 0));
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = seamGradient;
      ctx.lineWidth = Math.max(1.1, width * 0.0025);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        startX + (endX - startX) * 0.68, height * 0.32,
        endX - (endX - startX) * 0.22, height * 0.58,
        endX, endY,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;
  return texture;
}

function getGManePaintTexture(tips, tipWidthScale, contrast, seamInk, colors, groupSize, tipNaturalness, tipSketchInk, maxAnisotropy = 8) {
  const colorKey = `${colors.lock}:${colors.shadow}:${colors.highlight}`;
  const key = `${tips.length}:${groupSize}:${tipWidthScale.toFixed(2)}:${contrast.toFixed(2)}:${seamInk.toFixed(2)}:${tipNaturalness.toFixed(2)}:${tipSketchInk.toFixed(2)}:${colorKey}:${tips.map((tip) => `${tip.x.toFixed(3)}-${tip.width.toFixed(3)}-${tip.depth.toFixed(3)}-${tip.skew.toFixed(3)}`).join(',')}`;
  if (!gManeTextures.has(key)) gManeTextures.set(key, createGManePaintTexture(tips, tipWidthScale, contrast, seamInk, colors, groupSize, tipNaturalness, tipSketchInk, maxAnisotropy));
  return gManeTextures.get(key);
}


export function addPersianManeG(root, params = {}, maxAnisotropy = 8) {
  const values = { ...MANE_G_DEFAULTS, ...params };
  const rows = [];
  if (values.maneUpperRow) {
    const firstRowSize = values.maneUpperRowSize;
    const overlapDepth = firstRowSize * (0.55 + values.maneRowOverlap * 0.7);
    rows.push(buildDirectChestMane(root, { ...values, manePuff: values.maneUpperRowPuff }, {
      name: 'G_ChestMane_Row_1_Upper', row: 1,
      size: firstRowSize, tipScale: firstRowSize, depthScale: overlapDepth,
      surfaceOffset: 0.006, resolutionX: 32, resolutionY: 12, paintGroupSize: 2, seamScale: 0.72, maxAnisotropy,
    }));
  }
  rows.push(buildDirectChestMane(root, values, {
    name: 'G_ChestMane_Row_2_Main', row: 2,
    size: 1, tipScale: 1, depthScale: 1, maxAnisotropy,
  }));
  // Fit first against the complete source anatomy, then replace its old bib
  // and neck/chin filler with the generated two-row mane.
  prepareGFullCoat(root);
  return rows.filter(Boolean);
}

export function disposePersianManeGTextures() {
  for (const texture of gManeTextures.values()) texture.dispose();
  gManeTextures.clear();
}
