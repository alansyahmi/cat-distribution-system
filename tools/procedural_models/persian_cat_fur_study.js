// Isolated procedural Persian Fur Study: a working-copy duplicate of
// persian_cat.js with a bottom-up, surface-following chest coat technique.
//
// Built from the white Persian in references/concept-arts/cads-cat-convepts-2.webp.
// Units are metres, +Y is up, the cat faces +Z (Godot's model front).
// Every part is a named mesh so it shows up cleanly after import.
//
// Every parameter in MORPHS is a morph: a breed or an individual cat is just a
// different set of these numbers. The defaults reproduce the base Persian.

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Morph controls: default value, slider range and the group they belong to.
// Scale-type morphs are 1 at the base Persian; offset-type morphs are 0.
export const MORPHS = {
  // Anatomy morphs shape a hypothetical hairless cat; coat-only volume and
  // surface detail live in Fur so anatomy never has to compensate for fluff.
  // Body (Section 5/9: Neck & Torso)
  bodyWidth: { value: 0.93, min: 0.7, max: 1.3, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyLength: { value: 1.3, min: 0.7, max: 1.3, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyHeight: { value: 1.05, min: 0.75, max: 1.25, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyRealism: { value: 0.45, min: 0, max: 1, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: '0 = round compact Persian body, 1 = longer low barrel with a level back' },
  eggShape: { value: 0.15, min: 0, max: 2, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: '0 = even loaf, 1 = fuller chest' },
  pearShape: { value: 0.3, min: 0, max: 0.6, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: 'wider toward the bottom, like a sitting floof' },
  spineArch: { value: 0.525, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Torso & Spine', hint: 'positive = arched/roached back, negative = swayed back' },
  flankTuck: { value: 0.575, min: -0.4, max: 1.2, step: 0.025, group: 'Body', subgroup: 'Torso & Spine', hint: 'narrows the waist/flanks between ribcage and hips' },
  neckLength: { value: 1.35, min: 0.6, max: 1.8, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'lengthens or shortens the neck between chest and skull' },
  neckThickness: { value: 0.975, min: 0.6, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'thickens or slims the neck cylinder' },
  neckArch: { value: -0.675, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'arches the neck forward/up (+) or tucks it back (-)' },
  shoulderWidth: { value: 1.075, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'widens or narrows the shoulder blades' },
  shoulderHeight: { value: 0.125, min: -0.5, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'raises or softens the shoulder blade prominence along the topline' },
  chestWidth: { value: 0.9, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'widens or narrows the front ribcage and chest' },
  chestDepth: { value: 1.0, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'deepens or flattens the lower chest keel' },
  bellyDepth: { value: -0.55, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'positive = fuller rounded belly, negative = lean tucked belly' },
  bellyPouch: { value: 0.0, min: 0.0, max: 1.2, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'adds lower-rear primordial pouch fullness ahead of the hind legs' },
  rumpWidth: { value: 0.95, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'widens or narrows the hind quarters' },
  rumpHeight: { value: -0.175, min: -0.6, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'raises or lowers the rump/hips relative to the shoulders' },
  rumpSlope: { value: 0.55, min: -0.6, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'slopes the croup downward toward the tail base' },
  // Head (Section 1/9: Skull & Face)
  headSize: { value: 0.94, min: 0.75, max: 1.4, step: 0.01, group: 'Head', subgroup: 'Skull' },
  headWidth: { value: 0.87, min: 0.8, max: 1.25, step: 0.01, group: 'Head', subgroup: 'Skull' },
  skullDepth: { value: 1.0, min: 0.75, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Skull', hint: 'front-to-back cranium length (higher = longer domestic/oriental skull)' },
  crownHeight: { value: 1.05, min: 0.7, max: 1.35, step: 0.025, group: 'Head', subgroup: 'Skull', hint: 'vertical height of the upper skull / cranium dome' },
  crownFlatness: { value: 0.625, min: 0.0, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Skull', hint: '0 = domed scalp, 1 = flat-topped Persian crown' },
  headRaise: { value: -0.7, min: -1.5, max: 1, step: 0.05, group: 'Head', subgroup: 'Skull', hint: '-1 = head held low against the chest, 1 = held high' },
  headRealism: { value: 0.55, min: 0, max: 1, step: 0.05, group: 'Head', subgroup: 'Skull', hint: 'adds forehead taper and chin recession to the anatomical skull shape' },
  foreheadBulge: { value: 0.35, min: 0, max: 1.8, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'adds anatomical fullness to the forehead above the brow ridges' },
  foreheadSlope: { value: -0.6, min: -0.6, max: 1.2, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: '0 = upright Persian forehead, positive = sloped-back feline forehead, negative = steep dome' },
  foreheadRaise: { value: 0, min: -1.5, max: 1.5, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: 'raises or lowers the upper forehead surface independently of brow position and forehead fullness' },
  faceFlatness: { value: 1.0, min: 0, max: 1, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: '0 = rounded, 1 = Persian flat face' },
  facePlaneWidth: { value: 1.3, min: 0.7, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'widens the flattened facial area without widening the whole head' },
  facePlaneHeight: { value: 1.15, min: 0.7, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'extends the flattened facial area from forehead toward chin' },
  noseBridge: { value: 3, min: 0, max: 3.0, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: 'projects the central bridge as a smooth continuation from forehead and brow to the nose stop' },
  noseBridgeWidth: { value: 0.7, min: 0.45, max: 2.2, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: 'narrows or broadens the nasal bridge independently of its projection' },
  browProminence: { value: 0.6, min: 0, max: 2.0, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'overall projection of the supraorbital ridge above each eye socket' },
  browWidth: { value: 2.15, min: 0.25, max: 2.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'sets the vertical width of the brow surface band above the eye, like the area an eyebrow would cover' },
  browLength: { value: 1.05, min: 0.6, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'extends or shortens each brow ridge from its inner to outer end' },
  browArch: { value: 1.35, min: -1.5, max: 1.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'curves the ridge: positive lifts its middle; negative emphasizes the inner and outer ends' },
  browHeight: { value: -1.5, min: -2.5, max: 0.6, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'moves both brow ridges vertically on the skull, without changing projection' },
  browRaise: { value: 0.45, min: -1.5, max: 1.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'tilts the brow ridge upward toward its outer end or downward toward its inner end' },
  browDepth: { value: 1.85, min: 0, max: 2.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'controls how far the supraorbital ridge projects from the skull (1 = current shape)' },
  browForeheadGapWidth: { value: 1.8, min: 0.25, max: 2.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'sets the vertical thickness of the shallow groove between the brow and forehead' },
  browForeheadGapOffset: { value: 0.23, min: 0, max: 0.34, step: 0.005, group: 'Head', subgroup: 'Eye Brows', hint: 'moves the separation groove above the brow; larger values leave more forehead surface between them' },
  browForeheadGapDepth: { value: 0, min: 0, max: 2.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'depth of the separation groove, independent of brow projection (1.85 preserves the previous shape)' },
  browInnerProminence: { value: 0.45, min: 0, max: 2.5, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'adds projection near the inner end of each brow, beside the nose bridge' },
  browOuterProminence: { value: 0.55, min: 0, max: 2.5, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'adds projection near the outer end of each brow above the eye corner' },
  supraorbitalForamen: { value: 0.45, min: 0, max: 1.5, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'reveals and enlarges the paired supraorbital openings above the inner eye rims (0 = hidden)' },
  midfaceWidth: { value: 1.05, min: 0.8, max: 1.35, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'widens the cheek and eye band without widening the crown' },
  cheekboneHeight: { value: -0.025, min: -1.0, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'raises or lowers the zygomatic cheekbone arch beneath the outer eyes' },
  cheekboneProminence: { value: 0.625, min: -0.6, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'projects the bony zygomatic arch outward and forward under the outer eye corners' },
  cheekboneRoundness: { value: 1.05, min: 0, max: 1.5, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'softens the cheekbone ridge into a fuller, rounder contour without moving it' },
  cheekSize: { value: 0.85, min: 0.5, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls' },
  cheekSpread: { value: 1, min: 0.7, max: 1.5, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'moves the cheek pads farther apart without widening the skull' },
  cheekProjection: { value: 0.7, min: 0, max: 1.8, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'brings the cheek pads forward from inside the head' },
  cheekFullness: { value: 1.75, min: 0, max: 2, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'adds soft cheek volume directly to the face surface' },
  cheekRaise: { value: 0.25, min: -1, max: 1, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'raises or lowers the padded cheeks and smile line' },
  jawWidth: { value: 1.075, min: 0.75, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: 'widens or tapers the lower face independently of the skull' },
  jawDepth: { value: 0.8, min: 0.5, max: 1.6, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: 'front-to-back lower jaw projection under the muzzle and chin' },
  jawTaper: { value: 0.275, min: -0.6, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: '0 = neutral, positive = tapered wedge/V-shaped jaw, negative = broad square jaw' },
  // Eyes (Section 3/9)
  eyeSize: { value: 1.05, min: 0.7, max: 1.8, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeSpacing: { value: 1.05, min: 0.8, max: 1.3, step: 0.01, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeRaise: { value: 0.25, min: -1, max: 1, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeBulge: { value: 0.8, min: 0.2, max: 1.4, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'how far the eyes stand out of the face' },
  eyeDepth: { value: 0.95, min: 0.5, max: 2.0, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'front-to-back dome depth of the eyeball in side profile' },
  eyeYaw: { value: 0.05, min: 0.0, max: 1.2, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'wraps the eyes backward around the curved sides of the head' },
  eyeTilt: { value: 0.8, min: -1, max: 1, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'tilts the outer eye corners up or down' },
  socketDepth: { value: -0.15, min: -1.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'recesses the eye socket deeper into the skull (+) or brings it shallower (-)' },
  socketCavity: { value: 0.375, min: 0.0, max: 0.9, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'how deeply the skull socket hollows behind the eye (lower = shallower/flusher, higher = deeper shadow)' },
  socketBlend: { value: 0.55, min: 0.3, max: 2.0, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'widens and softens how gradually the orbital socket blends into the brow, nose bridge, and cheeks' },
  outerOrbitWidth: { value: 1.05, min: 0.5, max: 2.0, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'widens or tightens the socket rim toward the outer eye corner' },
  outerOrbitDepth: { value: 0.9, min: 0.0, max: 2.0, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'deepens or softens the outer orbital hollow independently of the eye globe' },
  eyeSocketSmoothness: { value: 0.325, min: 0, max: 1, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'softens the transition at the orbital rim and blends the eye socket smoothly into the face' },
  eyelidBlend: { value: 1.075, min: 0.0, max: 1.6, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'smooths the 3D eyelids into the socket and face (0 = defined lid fold, 1 = ultra-smooth flush)' },
  eyelidBlendSmoothness: { value: 0.575, min: 0, max: 1, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'softens the transition between the eyelid shell and surrounding face' },
  eyeAspect: { value: 1, min: 0.65, max: 1.45, step: 0.05, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'below 1 = taller eye, above 1 = wider eye' },
  eyeUpperHeight: { value: 2.05, min: 0.4, max: 2.4, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'changes the height and curve of the upper half of each eye' },
  eyeUpperHood: { value: 1.05, min: 0.0, max: 1.4, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'flattens and hoods the upper eyelid for a calm side-profile brow' },
  eyeLowerHeight: { value: 1.725, min: 0.4, max: 2.2, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'changes the height and curve of the lower half of each eye' },
  eyeLowerHood: { value: 0.75, min: 0.0, max: 1.4, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'flattens and raises the lower eyelid across the bottom of the eye' },
  eyeUpperWidth: { value: 1.55, min: 0.45, max: 2.2, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'widens or narrows the upper half of each eye independently' },
  eyeLowerWidth: { value: 1.525, min: 0.45, max: 2.2, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'widens or narrows the lower half of each eye independently' },
  eyelidThickness: { value: 0.25, min: 0.0, max: 1.5, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'controls the fleshy thickness of the 3D eyelid margin independently of socket blending' },
  eyelidOverhang: { value: 0.55, min: -0.5, max: 1.8, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'projects the upper eyelid hood forward over the cornea in side profile' },
  eyelidArchShift: { value: 0.0, min: -1.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'shifts the peak of the upper eyelid arch inward (-) or outward (+)' },
  eyeUpperLidWeight: { value: 1.025, min: 0.35, max: 2.0, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'sets the thickness of the upper eye rim and lash independently' },
  eyeLowerLidWeight: { value: 0.55, min: 0.2, max: 1.6, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'sets the thickness of the lower eye rim independently' },
  eyeLinerWeight: { value: 0.75, min: 0.4, max: 1.5, step: 0.05, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'thickness of the dark eye outline and upper lash' },
  lashWing: { value: 0.5, min: 0.0, max: 1.5, step: 0.05, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'extends or shortens the dark upper eyeliner tail past the outer corner' },
  innerCornerDrop: { value: 0.125, min: -0.8, max: 1.4, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'pulls the inner eye corner downward into a feline slant' },
  outerCornerPinch: { value: 0.5, min: 0.0, max: 1.4, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: '0 = round eye, 1 = pinched almond outer corner' },
  outerCornerRaise: { value: 0.4, min: -1.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'raises or droops the outer eye corner independently of eye tilt' },
  irisSize: { value: 1.8, min: 0.6, max: 2.2, step: 0.05, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'the reference iris fills most of the eye' },
  pupilSize: { value: 2, min: 0.4, max: 2.0, step: 0.05, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'adjusts the dark pupil without changing the amber iris' },
  pupilSlit: { value: 0.6, min: 0.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Iris & Pupil', hint: '0 = round pupil, 1 = vertical feline slit pupil' },
  irisTilt: { value: -0.1, min: -0.8, max: 0.8, step: 0.025, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'rotates the iris and pupil in opposite directions on the left and right eyes' },
  irisUpperShadow: { value: 0.575, min: 0.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'soft painterly shadow across the upper iris under the hooded lid' },
  irisGlow: { value: 0.9, min: 0.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'warm luminous pale-gold crescent across the lower iris' },
  glintSize: { value: 0.75, min: 0.0, max: 1.5, step: 0.05, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'scales the white specular catchlights (0 hides them)' },
  // Muzzle (Section 4/9: Nose, Muzzle & Mouth)
  muzzleType: {
    value: 'persian',
    options: { 'Persian (flat arched)': 'persian', 'Standard (most cats)': 'standard' },
    group: 'Muzzle',
    subgroup: 'Type & Overall',
    hint: 'switches between the flat arched Persian muzzle and a standard projecting feline muzzle, updating mapped sliders',
  },
  muzzleSize: { value: 1.5, min: 0.6, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall' },
  muzzleWidth: { value: 0.85, min: 0.6, max: 1.7, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'widens the paired muzzle puffs without lengthening the snout' },
  muzzleHeight: { value: 0.85, min: 0.45, max: 1.1, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'flattens or rounds the paired muzzle pads vertically' },
  muzzleSpread: { value: 0.85, min: 0.6, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'moves the paired muzzle puffs apart without changing their size' },
  muzzleProjection: { value: 0.8, min: 0.25, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'controls how far the muzzle projects from the flat face' },
  noseStopDepth: { value: 1.875, min: -3.0, max: 3.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'negative = protrudes, positive = deepens the dip between the eyes and nose' },
  noseStopWidth: { value: 0.775, min: 0.45, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'widens or narrows the stop across the face' },
  noseStopHeight: { value: 2.2, min: 0.5, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'controls how vertically broad or tight the nose stop is' },
  noseStopRaise: { value: 0.8, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'moves the nose stop vertically up or down between the eyes' },
  noseBridgeSlope: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'negative = dished/concave bridge, positive = straight/Roman bridge' },
  snoutLength: { value: 1.15, min: 0.2, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'projects the feline snout and nasal dorsum forward from the face' },
  snoutWidth: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'widens or narrows the forward snout bridge' },
  snoutSlope: { value: 0.55, min: -0.5, max: 1.5, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'slopes the snout down from the bridge toward the nose tip' },
  noseSize: { value: 1, min: 0.6, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather' },
  noseWidth: { value: 1.7, min: 0.6, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'widens the small Persian nose without making it taller' },
  noseHeight: { value: 1.2, min: 0.6, max: 1.7, step: 0.025, group: 'Muzzle', subgroup: 'Nose Leather', muzzleTypes: ['standard'], hint: 'makes the nose leather taller and more triangular' },
  noseRaise: { value: 1, min: -1, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'raises or lowers the nose on the face' },
  noseProjection: { value: 0.5, min: 0.2, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'sets the nose forward or back relative to the face plane' },
  noseTilt: { value: 0.2, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'tilts the nose tip upward (+) or downward (-)' },
  nostrilDefinition: { value: 0.85, min: 0.0, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'adds subtle dark nostril slits on the nose leather (0 = hidden)' },
  whiskerPinchDepth: { value: 0.0, min: -0.4, max: 1.2, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', hint: 'carves the whisker break indentation between cheekbones and whisker pads' },
  whiskerPinchHeight: { value: -0.1, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', hint: 'raises or lowers the whisker break indentation' },
  muzzleUpperWidth: { value: 1.15, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'widens or narrows the upper half of both muzzle pads' },
  muzzleLowerWidth: { value: 1.4, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'widens or narrows the lower half of both muzzle pads' },
  muzzleUpperHeight: { value: 0.8, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'changes the vertical fullness of the upper half of both muzzle pads' },
  muzzleLowerHeight: { value: 0.9, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'changes the vertical fullness of the lower half of both muzzle pads' },
  muzzleUpperProjection: { value: 1.025, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'projects or recesses the upper half of both muzzle pads' },
  muzzleLowerProjection: { value: 0.85, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'projects or recesses the lower half of both muzzle pads' },
  muzzleUpperRaise: { value: 1, min: -1.0, max: 1.5, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'raises or lowers the upper contour of both muzzle pads independently' },
  muzzleLowerRaise: { value: 0.775, min: -1.4, max: 1.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'raises or lowers the lower contour of both muzzle pads independently' },
  muzzlePadSeparation: { value: 0, min: 0.0, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'opens a soft central cleft between the paired muzzle pads below the nose' },
  muzzlePadSplay: { value: 1.3, min: 0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'angles the Persian muzzle pads outward in an inverted-V flanking the nose' },
  muzzlePadTaper: { value: 0, min: 0, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'narrows the top of each pad beside the nose and widens the lower outer corner' },
  muzzleStopBlend: { value: 1.425, min: 0.0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'blends the upper center of the Persian muzzle smoothly into the nose stop' },
  muzzleEyeContour: { value: 1.025, min: 0.0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'curves the upper-outer Persian muzzle contour to follow the lower eye rims' },
  padRoundness: { value: 1.1, min: 0.4, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['standard'], hint: 'plumps the horizontal round whisker pads beneath the nose' },
  mouthWidth: { value: 0.86, min: 0.6, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth' },
  mouthLineWeight: { value: 0.75, min: 0.35, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', hint: 'thins or strengthens the dark mouth and philtrum strokes' },
  muzzleArchHeight: { value: 0.25, min: 0, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'raises the central inverted-V mouth arch toward the nose' },
  muzzleCornerDroop: { value: -0.25, min: -0.8, max: 1.5, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'sweeps the outer mouth corners downward (+) or upward into a smile (-)' },
  mouthSmile: { value: 1.05, min: -0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['standard'], hint: 'curves the outer corners of the :3 mouth upward around the whisker pads' },
  philtrumLength: { value: 0.75, min: 0.2, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', hint: 'vertical distance from the nose tip to the mouth junction' },
  lowerMouthWidth: { value: 1.0, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'widens or narrows the lower mouth inside the inverted-V arch' },
  lowerMouthHeight: { value: 0.925, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'adjusts the vertical height of the lower mouth' },
  lowerMouthProjection: { value: 0.525, min: 0.3, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'projects or recesses the lower mouth relative to the upper lip and chin' },
  lowerMouthRaise: { value: -0.25, min: -1.0, max: 1.0, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'moves the lower mouth up into the inverted-V notch or down toward the chin' },
  lowerMouthFullness: { value: 0.45, min: 0.0, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'rounds out the soft rosy lower mouth cushion (0 hides it)' },
  chinWidth: { value: 1.45, min: 0.5, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'widens or narrows the lower chin beneath the mouth' },
  chinHeight: { value: 1.6, min: 0.5, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'adjusts the vertical fullness of the chin' },
  chinProjection: { value: 1.675, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'projects or tucks the chin forward under the lower lip' },
  chinRaise: { value: 0.15, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'moves the chin vertically closer to or farther below the mouth' },
  whiskerLength: { value: 1.25, min: 0, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Whiskers' },
  whiskerSpots: { value: 0.55, min: 0, max: 2, step: 0.05, group: 'Muzzle', subgroup: 'Whiskers', hint: 'size of the subtle whisker follicles on each muzzle pad; 0 hides them' },
  whiskerDroop: { value: 1.2, min: -0.8, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whiskers', hint: 'droops whiskers downward (+) or perks them upward (-)' },
  whiskerSpread: { value: 1.4, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whiskers', hint: 'vertical fan spread between whisker rows' },
  // Ears (Section 2/9)
  earSize: { value: 1.3, min: 0.6, max: 1.8, step: 0.05, group: 'Ears', subgroup: 'Placement', hint: 'overall ear scale before separate height and width adjustments' },
  earSpacing: { value: 0.9, min: 0.75, max: 1.2, step: 0.01, group: 'Ears', subgroup: 'Placement' },
  earRaise: { value: -0.05, min: -1, max: 1, step: 0.05, group: 'Ears', subgroup: 'Placement' },
  earTilt: { value: 0.95, min: 0, max: 2, step: 0.05, group: 'Ears', subgroup: 'Placement', hint: '0 = upright, 2 = splayed out' },
  earRoll: { value: -0.225, min: -1.2, max: 1.2, step: 0.025, group: 'Ears', subgroup: 'Placement', hint: 'rolls each pinna around its front-facing axis, independently of outward splay' },
  earForwardTilt: { value: 0.9, min: -0.8, max: 1.0, step: 0.025, group: 'Ears', subgroup: 'Placement', hint: 'pitches the ears forward (+) or pins them back (-)' },
  earRoundness: { value: 0, min: 0, max: 1.5, step: 0.05, group: 'Ears', subgroup: 'Pinna', hint: '0 = pointed, 1.5 = very round' },
  earWidth: { value: 0.8, min: 0.6, max: 1.5, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'widens or narrows the ear base' },
  earHeight: { value: 1.0, min: 0.55, max: 1.8, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'changes pinna height independently of overall ear size' },
  earBaseWidth: { value: 0.925, min: 0.55, max: 1.8, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'widens or narrows the pinna attachment independently of its height' },
  earTipSharpness: { value: 0.45, min: 0, max: 1, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: '0 = rounded tip, 1 = sharply pointed tip' },
  innerEarSize: { value: 1.075, min: 0.55, max: 1.5, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'scales the inner ear surface independently of the outer pinna' },
  earRimThickness: { value: 1.8, min: 0.5, max: 3.0, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'thickens or thins the fleshy outer rim around the ear cup' },
  earCupDepth: { value: 1.8, min: 0.4, max: 3.0, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'deepens or flattens the inner ear cup hollow' },
  earTipCurve: { value: 0.175, min: -0.4, max: 1.2, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'curls or folds the ear tip forward (+) or slightly back (-)' },
  innerEarCupDepth: { value: 1.0, min: 0, max: 2, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'carves the inner ear bowl inward behind the raised pinna rim' },
  innerEarRim: { value: 0.5, min: 0, max: 1, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'defines the raised cartilage rim surrounding the inner ear bowl' },
  // Tail (Section 8/9)
  tailRootHeight: { value: 0.0, min: -0.8, max: 0.8, step: 0.025, group: 'Tail', subgroup: 'Base', hint: 'raises or lowers the tail root on the rump' },
  tailBaseThickness: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Tail', subgroup: 'Base', hint: 'thickens or narrows the tail base' },
  tailCarriage: { value: 0.0, min: -1.0, max: 1.0, step: 0.025, group: 'Tail', subgroup: 'Base', hint: '-1 = low trailing tail, +1 = high upright tail' },
  tailLength: { value: 0.93, min: 0.5, max: 1.4, step: 0.01, group: 'Tail', subgroup: 'Shaft' },
  tailCurl: { value: 0.95, min: 0, max: 1.5, step: 0.05, group: 'Tail', subgroup: 'Shaft', hint: '0 = straight plume, 1.5 = tight curl' },
  tailTaper: { value: 0.5, min: 0.0, max: 1.5, step: 0.025, group: 'Tail', subgroup: 'Shaft', hint: '0 = even plume, 1.5 = strongly tapered whip tail' },
  tailSway: { value: 0.0, min: -1.0, max: 1.0, step: 0.025, group: 'Tail', subgroup: 'Shaft', hint: 'lateral S-curve sway of the tail' },
  tailTipThickness: { value: 1.0, min: 0.3, max: 1.8, step: 0.025, group: 'Tail', subgroup: 'Tip', hint: 'pointed (< 1) vs blunt/full (> 1) tail tip' },
  tailTipCurl: { value: 0.0, min: -0.8, max: 1.2, step: 0.025, group: 'Tail', subgroup: 'Tip', hint: 'adds an extra hook or curl at the tip of the tail' },
  // Legs (Sections 6/9 & 7/9: Front & Hind Limbs)
  legLength: { value: 0.75, min: 0, max: 2, step: 0.05, group: 'Legs', subgroup: 'Overall', hint: 'shortens or lengthens all anatomical legs; the body lifts slightly to preserve ground clearance' },
  legThickness: { value: 1.0, min: 0.7, max: 1.4, step: 0.05, group: 'Legs', subgroup: 'Overall' },
  pawSize: { value: 1.0, min: 0.7, max: 1.5, step: 0.05, group: 'Legs', subgroup: 'Overall' },
  frontLegLength: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'shortens or lengthens the forelegs under the chest without changing the hind legs' },
  frontLegRootVolume: { value: 0.75, min: 0, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'blends the shoulder and upper foreleg into the lower chest' },
  frontLegThickness: { value: 1.25, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'scales front leg thickness independently' },
  frontUpperLegThickness: { value: 1.2, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'scales the upper foreleg between shoulder and elbow independently' },
  frontLowerLegThickness: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'scales the lower foreleg and pastern independently' },
  frontStanceWidth: { value: 0.8, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'widens or narrows the front leg stance' },
  elbowTuck: { value: 0.15, min: -0.6, max: 1.0, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'bends the front elbow backward under the chest' },
  pasternLength: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'adjusts the metacarpus / wrist segment length' },
  pasternAngle: { value: 0.15, min: -0.5, max: 1.0, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'slopes the metacarpus / pastern forward into the paw' },
  frontPawWidth: { value: 0.95, min: 0.7, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Feet', hint: 'widens or narrows the front paws' },
  frontPawLength: { value: 0.9, min: 0.7, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Feet', hint: 'lengthens or shortens the front paws' },
  toeDefinition: { value: 0.95, min: 0.0, max: 2.0, step: 0.05, group: 'Legs', subgroup: 'All Feet', hint: 'sculpts soft toe lobes and divider lines into every paw (0 = smooth paws)' },
  clawExtend: { value: 0.0, min: 0.0, max: 1.0, step: 0.05, group: 'Legs', subgroup: 'Front Feet', hint: 'extends subtle curved front claws (0 = retracted)' },
  hindLegLength: { value: 1.075, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'shortens or lengthens the hind legs under the rump without changing the forelegs' },
  hindLegRootVolume: { value: 0.65, min: 0, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'blends the thigh and upper hind leg into the lower rump' },
  hindLegThickness: { value: 1.225, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'scales hind leg thickness independently' },
  hindLowerLegThickness: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'scales the lower hind leg and hock independently of the thigh' },
  hindStanceWidth: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'widens or narrows the hind leg stance' },
  thighWidth: { value: 1.25, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'widens or slims the upper thigh' },
  thighDepth: { value: 1.18, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'front-to-back muscular depth of the upper thigh' },
  kneeForward: { value: 0.3, min: -0.5, max: 1.2, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'pushes the knee / patella forward' },
  hockHeight: { value: 1.075, min: 0.5, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'raises or lowers the ankle / hock joint' },
  hockAngle: { value: 0.4, min: -0.4, max: 1.2, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'angles the ankle / hock backward' },
  hindFootLength: { value: 1.0, min: 0.7, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'lengthens the plantar / hind foot' },
  hindPawWidth: { value: 0.825, min: 0.7, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Feet', hint: 'widens or narrows the hind paws' },
  pawPadDepth: { value: 0.0, min: 0.0, max: 1.5, step: 0.05, group: 'Legs', subgroup: 'All Feet', hint: 'adds subtle dark paw pad cushions under every foot (0 = hidden)' },
  pawFrontWidth: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'widens or narrows the front (toe) half of every paw' },
  pawFrontLength: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'lengthens or shortens the front (toe) half of every paw' },
  pawFrontHeight: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'adjusts the height of the front (toe) half of every paw' },
  pawRearWidth: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'widens or narrows the rear (heel) half of every paw' },
  pawRearLength: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'lengthens or shortens the rear (heel) half of every paw' },
  pawRearHeight: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'All Feet', hint: 'adjusts the height of the rear (heel) half of every paw' },
  // Fur (Section 9/9: Coat / Fur Derivatives)
  fluff: { value: 1.1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: 'thickness of the outer coat and depth of its surface clumps' },
  wisps: { value: 0.25, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: '0 = smooth coat, 1 = layered fur locks, 2 = dense fur locks; each region scales its own locks' },
  furStreakAmount: { value: 1.65, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: 'amount of directional coat shading and sculpted surface streaks (0 = off)' },
  furStreakLength: { value: 1.55, min: 0.35, max: 2.5, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: 'length/coherence of the fur streaks along their regional flow' },
  furStreakContrast: { value: 0.65, min: 0, max: 0.65, step: 0.025, group: 'Fur', subgroup: 'Overall Coat', hint: 'shading contrast of fur streaks; stays within the coat colour family' },
  furStreakChunkSize: { value: 3.1, min: 0.5, max: 5.0, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: 'width and fullness of the larger flame-shaped coat locks' },
  chestFurVDepth: { value: 1, min: 0, max: 1.15, step: 0.025, group: 'Fur', subgroup: 'Chest Layered Clumps', hint: 'draws the lower chest-fur edge down into a V toward the belly' },
  chestFurLayerCount: { value: 8, min: 2, max: 10, step: 1, group: 'Fur', subgroup: 'Chest Layered Clumps', hint: 'number of overlapping chest-fur rows, laid from the lower edge upward' },
  chestFurOverlap: { value: 0.675, min: 0.3, max: 1.5, step: 0.025, group: 'Fur', subgroup: 'Chest Layered Clumps', hint: 'how far each upper row reaches over the clumps below it' },
  chestFurFlowSpread: { value: 0.275, min: 0, max: 0.8, step: 0.025, group: 'Fur', subgroup: 'Chest Layered Clumps', hint: 'sweeps the chest strokes inward as they flow down' },
  furRootShade: { value: 0.2, min: 0, max: 0.4, step: 0.01, group: 'Fur', subgroup: 'Organic Stroke Shading', hint: 'deepens the roots of coat strokes to show layered overlap' },
  furTipHighlight: { value: 0.1, min: 0, max: 0.3, step: 0.01, group: 'Fur', subgroup: 'Organic Stroke Shading', hint: 'adds a soft light value at the tips of the white fur clumps' },
  furTipSketchInk: { value: 0.65, min: 0, max: 1.5, step: 0.05, group: 'Fur', subgroup: 'Organic Stroke Shading', hint: 'adds broken pencil-like ink marks along the tips of the mane, leg, and ear fur' },
  legFurAmount: { value: 1.7, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: 'scales the surface-following coat layers on the legs down to the foot fold' },
  legFurLayerCount: { value: 8, min: 2, max: 9, step: 1, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: 'number of overlapping rows on each leg, arranged from ankle upward' },
  legFurOverlap: { value: 0.65, min: 0.3, max: 1.5, step: 0.025, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: 'how far each upper leg-fur row overlaps the layer below' },
  legFurFlowSpread: { value: 0.5, min: 0, max: 0.8, step: 0.025, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: 'slight circumferential sweep as fur follows each leg toward the foot' },
  legFurShoulderReach: { value: 2, min: 0, max: 4, step: 0.025, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: '0 starts the leg coat lower; 4 reaches the highest exposed shoulder or hip seam' },
  legFurFootReach: { value: 1.875, min: 0, max: 3, step: 0.025, group: 'Fur', subgroup: 'Leg Layered Clumps', hint: '0 keeps fur higher on the leg; 3 lets the coat tuck into the leg-to-foot fold' },
  cheekFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Cheeks', hint: 'scales the directional shading and flame-shaped surface streaks around the cheeks' },
  neckFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Neck', hint: 'scales the directional shading and flame-shaped surface streaks on the neck' },
  chestShoulderFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Chest & Shoulders', hint: 'scales the puffy coat layer, overlapping locks, and flame-shaped streaks across the chest and shoulders' },
  bodyFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Body', hint: 'scales the directional shading and flame-shaped surface streaks across the flanks and back' },
  bellyFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Belly', hint: 'scales the directional shading and flame-shaped surface streaks along the belly' },
  tailFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Tail', hint: 'scales the directional shading and surface streaks on the tail' },
  feetFurAmount: { value: 1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Feet', hint: 'scales the directional shading and surface streaks on the lower legs and feet' },
  seed: { value: 18, min: 0, max: 99, step: 1, group: 'Fur', subgroup: 'Overall Coat', hint: 'varies the fur clump pattern' },
  tailFluff: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat' },
  ruffSize: { value: 1.35, min: 0.6, max: 1.4, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'how far the chest coat puffs forward' },
  ruffDrop: { value: 1.5, min: 0.6, max: 1.6, step: 0.025, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'vertical length/drop of the chest ruff bib' },
  cheekRuff: { value: 1.0, min: 0.0, max: 2.0, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'scales the cheek frame fur locks (0 hides them)' },
  thighFluff: { value: 0.0, min: 0.0, max: 1.8, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'adds subtle rear-thigh breeching fur locks (0 = smooth leg silhouette)' },
  lynxTuftLength: { value: 0.0, min: 0.0, max: 1.8, step: 0.05, group: 'Fur', subgroup: 'Tufts', hint: 'length of pointed lynx tufts at the ear tips (0 = none)' },
  lynxTuftDensity: { value: 1.0, min: 0.5, max: 2.0, step: 0.1, group: 'Fur', subgroup: 'Tufts', hint: 'fullness/count of ear-tip lynx tufts' },
  earTuftLength: { value: 1.0, min: 0.0, max: 2.0, step: 0.05, group: 'Fur', subgroup: 'Tufts', hint: 'length of inner ear furnishings (0 = none)' },
  pawTuftLength: { value: 0.0, min: 0.0, max: 1.8, step: 0.05, group: 'Fur', subgroup: 'Tufts', hint: 'soft fur tufts sprouting between the toes (0 = none)' },
  // Expression
  gazeX: { value: 0.0, min: -0.7, max: 0.7, step: 0.02, group: 'Expression', hint: '+ = toward the cat\'s left' },
  gazeY: { value: 0.0, min: -0.5, max: 0.6, step: 0.02, group: 'Expression', hint: '+ = up' },
  eyeSplay: { value: 0.0, min: -0.2, max: 0.7, step: 0.02, group: 'Expression', hint: 'each eye looks out along its own side of the face' },
};

// Coat and feature colours (sRGB hex). Also part of a cat's look.
export const COLOUR_DEFAULTS = {
  furColour: '#f4efe8',
  innerEarColour: '#e58f98',
  noseColour: '#d8abb0',
  irisColour: '#fbecd5',
  whiskerColour: '#ece6df',
};

export const DEFAULTS = {
  ...Object.fromEntries(Object.entries(MORPHS).map(([k, m]) => [k, m.value])),
  ...COLOUR_DEFAULTS,
};

// Structural and expression defaults carried by the isolated fur-study
// duplicate. Excludes coat controls so another coat preset can be layered on.
export const STUDY_ANATOMY_DEFAULTS = Object.fromEntries(
  Object.entries(MORPHS)
    .filter(([, morph]) => morph.group !== 'Fur')
    .map(([key, morph]) => [key, morph.value]),
);

export const MUZZLE_PRESETS = {
  persian: {
    muzzleSize: 1.5,
    muzzleWidth: 0.85,
    muzzleHeight: 0.85,
    muzzleUpperWidth: 1.15,
    muzzleLowerWidth: 1.4,
    muzzleUpperHeight: 0.8,
    muzzleLowerHeight: 0.9,
    muzzleLowerProjection: 0.85,
    muzzleUpperRaise: 1,
    muzzleLowerRaise: 0.775,
    muzzleUpperProjection: 1.025,
    muzzleSpread: 0.85,
    muzzleProjection: 0.8,
    muzzlePadSeparation: 0,
    muzzlePadSplay: 1.3,
    muzzlePadTaper: 0,
    muzzleArchHeight: 0.25,
    muzzleCornerDroop: -0.25,
    muzzleStopBlend: 1.425,
    muzzleEyeContour: 1.025,
    noseStopDepth: 1.95,
    noseStopWidth: 0.775,
    noseStopHeight: 2.2,
    noseSize: 1,
    noseWidth: 1.7,
    noseRaise: 1,
    noseProjection: 0.5,
    noseTilt: 0.2,
    nostrilDefinition: 0.85,
    mouthWidth: 0.86,
    lowerMouthWidth: 0.95,
    lowerMouthHeight: 0.925,
    lowerMouthProjection: 0.525,
    lowerMouthRaise: -0.25,
    lowerMouthFullness: 0.45,
    chinWidth: 1.45,
    chinHeight: 1.6,
    chinProjection: 1.675,
    chinRaise: 0.15,
  },
  standard: {
    muzzleSize: 1.0,
    muzzleWidth: 1.15,
    muzzleHeight: 0.85,
    muzzleSpread: 0.95,
    muzzleProjection: 1.15,
    snoutLength: 1.15,
    snoutWidth: 1.0,
    snoutSlope: 0.55,
    padRoundness: 1.1,
    mouthSmile: 1.05,
    philtrumLength: 0.75,
    noseStopDepth: -0.25,
    noseStopWidth: 1.0,
    noseStopHeight: 1.1,
    noseSize: 1.08,
    noseWidth: 1.2,
    noseRaise: -0.15,
    noseProjection: 0.95,
    noseHeight: 1.2,
    mouthWidth: 1.15,
    chinWidth: 1.65,
    chinHeight: 1.15,
    chinProjection: 1.45,
  },
};

export const COLOURS = {
  fur: 0xf4efe8,
  innerEar: 0xe58f98,
  nose: 0xe39aa2,
  line: 0x2f2320,
  iris: 0xd6be76,
  sclera: 0xf7f1e4,
  highlight: 0xffffff,
};

// ---------------------------------------------------------------- noise

function hash3(x, y, z, s) {
  let h =
    Math.imul(x | 0, 374761393) ^
    Math.imul(y | 0, 668265263) ^
    Math.imul(z | 0, 1440662683) ^
    Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const lerp = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  );
}

function fbm(x, y, z, s) {
  return (
    0.6 * valueNoise(x, y, z, s) +
    0.3 * valueNoise(x * 2.1, y * 2.1, z * 2.1, s + 1) +
    0.1 * valueNoise(x * 4.3, y * 4.3, z * 4.3, s + 2)
  );
}

// 0..1 rounded clump pattern, stretched along each region's coat flow.
function tuft(p, seed, freq, flowDir = GRAVITY) {
  const flow = flowDir.clone().normalize();
  const reference = Math.abs(flow.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const across = flow.clone().cross(reference).normalize();
  const depth = flow.clone().cross(across).normalize();
  const n = fbm(p.dot(across) * freq, p.dot(flow) * freq * 0.3, p.dot(depth) * freq, seed);
  const r = 1 - (n * 2 - 1) * (n * 2 - 1); // rounded crest, no sharp crease
  return r * r;
}

// ---------------------------------------------------------------- fur shapes

const GRAVITY = new THREE.Vector3(0, -1, -0.35).normalize();
const GROUND = 0.004;

// Push a point out along its normal into fur clumps that droop with gravity.
function displaceFur(p, n, amp, seed, freq, flowDir = GRAVITY) {
  if (amp <= 0) return;
  const requested = typeof flowDir === 'function' ? flowDir(p, n) : flowDir;
  const t = tuft(p, seed, freq, requested);
  const flow = requested.clone().addScaledVector(n, -requested.dot(n));
  if (flow.lengthSq() > 1e-8) flow.normalize();
  p.addScaledVector(n, amp * t).addScaledVector(flow, amp * t * 0.7);
}

function finishGeometry(g) {
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const merged = mergeVertices(g, 1e-6);
  merged.computeVertexNormals();
  return merged;
}

function coatStreakColour(streaks, unit, point, normal) {
  if (!streaks) return null;
  if (streaks.amount <= 0 || streaks.contrast <= 0) return streaks.base;
  const { across, along, mask = 1, frequency = streaks.frequency, amountScale = 1 } = streaks.pattern(unit, point, normal);
  if (mask <= 0 || amountScale <= 0) return streaks.base;
  // Draw elongated, slightly irregular ridges along each region's flow.
  // Transverse noise makes natural edges; slower noise along the stroke bends
  // and breaks it without creating broad cloudy patches on the white coat.
  const periodic = streaks.wrapAcross;
  const coarse = fbm(
    periodic ? unit.x * 1.1 : across * 1.4 + unit.x * 0.12,
    along * 0.52 / streaks.length,
    periodic ? unit.y * 1.1 : unit.z * 0.16,
    streaks.seed + 101,
  ) - 0.5;
  const hairNoise = fbm(
    periodic ? unit.x * Math.min(22, frequency * 0.8) + coarse * 0.2 : across * frequency + coarse * 0.3,
    along * 0.68 / streaks.length,
    periodic ? unit.y * Math.min(22, frequency * 0.8) : unit.z * 0.18 + unit.x * 0.1,
    streaks.seed + 107,
  );
  const ridge = Math.pow(Math.max(0, 1 - Math.abs(2 * hairNoise - 1)), 2.6);
  const continuity = 0.78 + 0.22 * fbm(
    periodic ? unit.x * 0.8 : across * 1.1 + unit.z * 0.12,
    along * 0.32 / streaks.length,
    periodic ? unit.y * 0.8 : unit.x * 0.1,
    streaks.seed + 113,
  );
  const strengthScale = streaks.strengthScale ?? 1;
  const strength = Math.min(0.12, streaks.amount * amountScale * streaks.contrast * 0.07 * strengthScale) * mask * continuity;
  const tone = THREE.MathUtils.clamp(1 - strength * ridge, 0.88, 1.04);
  return streaks.base.clone().multiplyScalar(tone);
}

// Ellipsoid with fur clumps. `shape(unit)` may reshape the unit-sphere point first;
// `ampAt(unit, normal)` scales fur depth across the surface (e.g. short fur on the face).
function furBlob(spec) {
  const segments = spec.segments ?? [144, 108];
  const g = new THREE.SphereGeometry(1, segments[0], segments[1]);
  const pos = g.attributes.position;
  const colours = spec.streaks ? [] : null;
  const u = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    u.fromBufferAttribute(pos, i);
    blobPoint(spec, u, p, n);
    pos.setXYZ(i, p.x, p.y, p.z);
    if (colours) {
      const c = coatStreakColour(spec.streaks, u, p, n);
      colours.push(c.r, c.g, c.b);
    }
  }
  if (colours) g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return finishGeometry(g);
}

// Surface point and normal of a fur blob for a unit-sphere direction.
// Returns the fur depth used there (0 where ampAt switches fur off).
function blobPoint({ center, radii, amp, freq, seed, shape, ampAt, furFlow = GRAVITY }, unit, outP, outN) {
  const u = unit.clone();
  if (shape) shape(u);
  outN.set(u.x / radii.x, u.y / radii.y, u.z / radii.z).normalize();
  outP.copy(u).multiply(radii).add(center);
  const a = amp * (ampAt ? ampAt(u, outN) : 1);
  displaceFur(outP, outN, a, seed, freq, furFlow);
  outP.y = Math.max(outP.y, GROUND);
  return a;
}

// ---------------------------------------------------------------- fur locks
//
// Pointed, drooping locks scattered over a fur surface. They break up the
// smooth outline into the wispy strokes of the concept art.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One merged geometry of flame-shaped fur strands: flat blades that swell just
// past the root, taper to a soft point, droop with gravity and flick to one
// side, like the long strands of the Meshy reference.
// locks: [{ root, dir, normal, length, radius, sweep }]
const LOCK_FLATNESS = 0.28;
const LOCK_DROOP = 0.3;
function flameRadius(s) {
  return Math.pow(1 - s, 0.75) * (0.7 + 0.6 * Math.sin(Math.PI * Math.min(1, s * 1.8)));
}
// Soft locks keep their width and end in a rounded tip: used for the chest bib.
function softRadius(s) {
  return Math.pow(1 - Math.pow(s, 2.2), 0.6);
}
function lockGeometry(locks, radial = 6, rings = 7) {
  const positions = [];
  const colours = locks.some((lock) => Number.isFinite(lock.tone) || lock.sketchInk > 0) ? [] : null;
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), c = new THREE.Vector3();
  const centre = (s, root, d, length, sweep, droop) => c.copy(root)
    .addScaledVector(d, length * s)
    .addScaledVector(GRAVITY, length * droop * s * s)
    .addScaledVector(t1, length * sweep * s * s);
  for (const [lockIndex, lock] of locks.entries()) {
    const { root, dir, normal, length, radius, sweep = 0, soft = false, droop = LOCK_DROOP, tone = 1 } = lock;
    const sketchInk = THREE.MathUtils.clamp(lock.sketchInk ?? 0, 0, 1.5);
    const d = dir.clone().normalize();
    if (normal) {
      t2.copy(normal).addScaledVector(d, -normal.dot(d));
      if (t2.lengthSq() < 1e-8) t2.crossVectors(d, Math.abs(d.y) < 0.9 ? up : side);
      t2.normalize();
      t1.crossVectors(d, t2).normalize();
    } else {
      t1.crossVectors(d, Math.abs(d.y) < 0.9 ? up : side).normalize();
      t2.crossVectors(d, t1).normalize();
    }
    const base = positions.length / 3;
    for (let k = 0; k < rings; k++) {
      const s = k / rings;
      centre(s, root, d, length, sweep, droop);
      const r = radius * (soft ? softRadius(s) : flameRadius(s));
      for (let j = 0; j < radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const ca = Math.cos(a) * r, sa = Math.sin(a) * r * LOCK_FLATNESS;
        positions.push(
          c.x + t1.x * ca + t2.x * sa,
          Math.max(c.y + t1.y * ca + t2.y * sa, GROUND),
          c.z + t1.z * ca + t2.z * sa,
        );
        if (colours) {
          const outwardX = t1.x * Math.cos(a) + t2.x * Math.sin(a);
          const outwardZ = t1.z * Math.cos(a) + t2.z * Math.sin(a);
          const frontFacing = THREE.MathUtils.smoothstep(outwardZ, 0.12, 0.72);
          const sideFacing = THREE.MathUtils.smoothstep(Math.abs(outwardX), 0.1, 0.58);
          const tipReveal = THREE.MathUtils.smoothstep(s, 0.48, 0.76);
          const brokenPressure = 0.76 + 0.24 * Math.sin((lockIndex + 1) * 11.31 + s * 29.7);
          const pencilEdge = sketchInk * 0.36 * frontFacing * sideFacing * tipReveal * brokenPressure;
          const shade = (tone + 0.025 * Math.sin(Math.PI * s)) * (1 - pencilEdge);
          colours.push(shade, shade, shade);
        }
      }
    }
    centre(soft ? 0.93 : 1, root, d, length, sweep, droop); // soft locks end blunt
    const tip = positions.length / 3;
    positions.push(c.x, Math.max(c.y, GROUND), c.z);
    if (colours) {
      const tipTone = tone * 0.92 * (1 - sketchInk * 0.09);
      colours.push(tipTone, tipTone, tipTone);
    }
    for (let k = 0; k < rings - 1; k++) {
      for (let j = 0; j < radial; j++) {
        const a = base + k * radial + j, b = base + k * radial + ((j + 1) % radial);
        const e = a + radial, f = b + radial;
        indices.push(a, e, b, b, e, f);
      }
    }
    const last = base + (rings - 1) * radial;
    for (let j = 0; j < radial; j++) indices.push(last + j, tip, last + ((j + 1) % radial));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colours) g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Scatter strands over a fur blob (same spec as furBlob). Strands lie close to
// the surface and sweep down with gravity. They only grow where fur depth is at
// least `minAmp` of the blob's amp, so short-furred areas such as the face stay clean.
function blobLocks(spec, { count, length, radius, minAmp = 0.35, minY = 0.06, skip, soft, lie = 0.32, flowDir = GRAVITY, toneVariation = 0, surfaceOffset = 0 }) {
  const rand = rng(spec.seed * 9973 + count);
  const locks = [];
  const u = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let tries = 0; locks.length < count && tries < count * 8; tries++) {
    // Fibonacci sampling gives the locks an even base distribution. Small
    // deterministic jitter and rotated retry passes keep them from looking
    // stamped into perfect rows when a region's skip mask rejects points.
    const band = tries % count;
    const pass = Math.floor(tries / count);
    const z = 1 - 2 * ((band + 0.5 + (rand() - 0.5) * 0.5) / count);
    const phi = band * 2.399963229728653 + pass * 1.618033988749895 + (rand() - 0.5) * 0.24;
    const rr = Math.sqrt(1 - z * z);
    u.set(rr * Math.cos(phi), rr * Math.sin(phi), z);
    const a = blobPoint(spec, u, p, n);
    const weight = spec.amp > 0 ? a / spec.amp : 0;
    if (weight < minAmp || p.y < minY || n.y < -0.55 || (skip && skip(u, n, p))) continue;
    const preferredFlow = typeof flowDir === 'function' ? flowDir(u, p, n) : flowDir;
    const flow = preferredFlow.clone().addScaledVector(n, -preferredFlow.dot(n));
    if (flow.lengthSq() < 1e-8) flow.copy(GRAVITY).addScaledVector(n, -GRAVITY.dot(n));
    flow.normalize();
    const isSoft = typeof soft === 'function' ? soft(p, n) : !!soft;
    const standOff = isSoft ? 0.08 : lie;
    locks.push({
      root: p.clone().addScaledVector(n, surfaceOffset - radius * 0.5),
      dir: n.clone().multiplyScalar(standOff).addScaledVector(flow, 1 - standOff),
      normal: n.clone(),
      length: length * (0.65 + 0.7 * rand()) * Math.min(1, weight),
      radius: radius * (0.6 + 0.7 * rand()) * (isSoft ? 1.05 : 1), // varied widths read as fur, not feathers
      // soft locks curl gently in toward the chest's centre line, so they overlap like a bib
      sweep: isSoft ? -Math.sign(p.x) * (0.15 + 0.2 * rand()) : (rand() - 0.5) * 0.7,
      soft: isSoft,
      droop: isSoft ? 0.3 : LOCK_DROOP,
      ...(toneVariation > 0 ? { tone: 1 - toneVariation * rand() } : {}),
    });
  }
  return lockGeometry(locks);
}

// Thin tapered ribbons follow the coat surface instead of projecting like
// quills. Their centerline advances across the ellipsoid in the requested
// flow direction, and the tiny normal offset prevents z-fighting in the viewer.
function surfaceStrokeGeometry(spec, { count, length, width, relief = 0, minAmp = 0.25, minY = 0.06, minNormalY = -0.55, skip, flowDir = GRAVITY, toneVariation = 0, surfaceOffset = 0.0015, seedOffset = 0 }) {
  const rand = rng(spec.seed * 6151 + count + seedOffset);
  const positions = [], colours = [], indices = [];
  const unit = new THREE.Vector3(), point = new THREE.Vector3(), normal = new THREE.Vector3();
  const steps = 16;
  const bundleSize = 1;
  const bundleCount = Math.ceil(count / bundleSize);
  let made = 0;
  for (let tries = 0; made < count && tries < count * 8; tries++) {
    const band = tries % count;
    const pass = Math.floor(tries / count);
    const bundle = Math.floor(band / bundleSize);
    const lane = band % bundleSize;
    const lanesInBundle = Math.min(bundleSize, count - bundle * bundleSize);
    const bundleZ = 1 - 2 * ((bundle + 0.5 + (rand() - 0.5) * 0.7) / bundleCount);
    const z = THREE.MathUtils.clamp(
      bundleZ + (lane - (lanesInBundle - 1) * 0.5) * 0.021 + (rand() - 0.5) * 0.008,
      -0.995,
      0.995,
    );
    const bundlePhi = bundle * 2.399963229728653 + pass * 1.618033988749895 + (rand() - 0.5) * 0.72;
    const phi = bundlePhi + (lane - (lanesInBundle - 1) * 0.5) * 0.018 + (rand() - 0.5) * 0.015;
    const rr = Math.sqrt(1 - z * z);
    unit.set(rr * Math.cos(phi), rr * Math.sin(phi), z);
    const depth = blobPoint(spec, unit, point, normal);
    const weight = spec.amp > 0 ? depth / spec.amp : 0;
    if (weight < minAmp || point.y < minY || normal.y < minNormalY || (skip && skip(unit, normal, point))) continue;

    const stroke = [];
    const strokeSweep = (rand() - 0.5) * 0.34;
    const u = unit.clone();
    const stepLength = length * (0.8 + 0.4 * rand()) / steps;
    for (let step = 0; step <= steps; step++) {
      const localDepth = blobPoint(spec, u, point, normal);
      const localWeight = spec.amp > 0 ? localDepth / spec.amp : 0;
      if (localWeight < minAmp || point.y < minY || normal.y < minNormalY || (step > 0 && skip && skip(u, normal, point))) break;
      stroke.push({ unit: u.clone(), point: point.clone(), normal: normal.clone() });
      if (step === steps) break;

      const preferred = typeof flowDir === 'function' ? flowDir(u, point, normal) : flowDir;
      const tangent = preferred.clone().addScaledVector(normal, -preferred.dot(normal));
      if (tangent.lengthSq() < 1e-8) break;
      tangent.normalize();
      const sweep = normal.clone().cross(tangent).normalize();
      tangent.addScaledVector(sweep, strokeSweep * Math.sin(Math.PI * step / steps)).normalize();
      const param = new THREE.Vector3(
        tangent.x / spec.radii.x,
        tangent.y / spec.radii.y,
        tangent.z / spec.radii.z,
      );
      param.addScaledVector(u, -param.dot(u));
      if (param.lengthSq() < 1e-8) break;
      param.normalize();
      const worldPerParam = Math.hypot(param.x * spec.radii.x, param.y * spec.radii.y, param.z * spec.radii.z);
      u.addScaledVector(param, stepLength / Math.max(1e-5, worldPerParam)).normalize();
    }
    if (stroke.length < 4) continue;

    const tone = 1 - toneVariation * rand();
    const halfWidth = width * (0.72 + 0.56 * rand()) * 0.5;
    const base = positions.length / 3;
    for (let i = 0; i < stroke.length; i++) {
      const s = i / (stroke.length - 1);
      const { point: p, normal: n } = stroke[i];
      const before = stroke[Math.max(0, i - 1)].point;
      const after = stroke[Math.min(stroke.length - 1, i + 1)].point;
      const tangent = after.clone().sub(before).normalize();
      const side = n.clone().cross(tangent).normalize();
      // Each stroke swells through its middle, then tapers into the flow like
      // a soft flame-shaped lock instead of keeping a uniform ribbon width.
      const taper = s < 0.86
        ? (0.58 + 0.42 * Math.pow(Math.sin(Math.PI * s / 0.86), 0.72)) * (1 - 0.12 * s)
        : 0.52 * Math.sqrt(Math.max(0, 1 - ((s - 0.86) / 0.14) ** 2));
      const w = halfWidth * taper * (0.9 + 0.1 * Math.sin(Math.PI * 2 * s + tone * 11));
      const raised = p.clone().addScaledVector(n, surfaceOffset);
      const endFade = Math.pow(Math.sin(Math.PI * s), 0.65);
      const centerTone = 1 - (1 - tone) * endFade;
      const ridgeProfile = Math.pow(Math.sin(Math.PI * s), 0.72) * (0.78 + 0.22 * s);
      const lanes = [-1, -0.5, 0, 0.5, 1];
      const feather = [0, 0.62, 1, 0.62, 0];
      for (let lane = 0; lane < lanes.length; lane++) {
        const vertex = raised.clone()
          .addScaledVector(side, lanes[lane] * w)
          .addScaledVector(n, relief * ridgeProfile * feather[lane]);
        positions.push(vertex.x, vertex.y, vertex.z);
        const shade = 1 - (1 - centerTone) * feather[lane];
        colours.push(shade, shade, shade);
      }
      if (i > 0) {
        const previous = base + (i - 1) * lanes.length;
        const current = base + i * lanes.length;
        for (let lane = 0; lane < lanes.length - 1; lane++) {
          const a = previous + lane, b = a + 1, c = current + lane, d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }
    }
    made++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Chest strokes use the illustration's bottom-up construction: compact rows
// begin at the lower ruff edge, then each higher row lays longer flame-shaped
// clumps over the roots and tips below it. Every ribbon is walked over the
// ellipsoid so it remains attached to the cat's real coat shell.
function layeredChestFurGeometry(spec, {
  layers = 6,
  countPerLayer = 24,
  length = 0.06,
  width = 0.035,
  overlap = 0.9,
  flowSpread = 0.3,
  rootShade = 0.2,
  tipHighlight = 0.1,
  minY = 0.06,
  vDepth = 1,
  skip,
  flowDir,
}) {
  const rand = rng(spec.seed * 104729 + layers * 37 + countPerLayer);
  const positions = [];
  const colours = [];
  const indices = [];
  const unit = new THREE.Vector3(), point = new THREE.Vector3(), normal = new THREE.Vector3();
  const steps = 14;
  const lanes = [-1, -0.7, -0.36, 0, 0.36, 0.7, 1];
  const ridge = [0, 0.44, 0.82, 1, 0.82, 0.44, 0];
  let generated = 0;

  for (let layer = 0; layer < layers; layer++) {
    // Row zero is placed at the lower edge; later rows progress toward the
    // neck, just as the painted clumps in the reference build upward.
    const rowT = (layer + 0.5) / layers;
    const rowJitter = 0.42 / layers;
    const rowOffset = 0.0008 + layer * 0.0007;
    let accepted = 0;
    for (let attempt = 0; accepted < countPerLayer && attempt < countPerLayer * 9; attempt++) {
      const slot = attempt % countPerLayer;
      const sideT = (slot + 0.18 + rand() * 0.64) / countPerLayer;
      const xBias = sideT * 2 - 1;
      const lowerEdgeY = -0.24 - 0.6 * vDepth
        * (1 - THREE.MathUtils.smoothstep(Math.abs(xBias), 0, 1));
      const y = THREE.MathUtils.clamp(
        THREE.MathUtils.lerp(lowerEdgeY, 0.56, rowT) + (rand() - 0.5) * rowJitter,
        -0.88,
        0.78,
      );
      const xLimit = Math.sqrt(Math.max(0.03, 1 - y * y)) * 0.88;
      const x = xBias * xLimit;
      const z = Math.sqrt(Math.max(0.001, 1 - x * x - y * y));
      unit.set(x, y, z);
      const depth = blobPoint(spec, unit, point, normal);
      const weight = spec.amp > 0 ? depth / spec.amp : 0;
      if (weight < 0.25 || point.y < minY || normal.y < -0.96 || (skip && skip(unit, normal, point))) continue;

      const rootUnit = unit.clone();
      const strokeLength = length * (0.78 + 0.24 * overlap) * (0.72 + 0.56 * rand());
      const halfWidth = width * (0.66 + 0.68 * rand()) * 0.5;
      const stroke = [];
      const stepLength = strokeLength / steps;
      const bend = (rand() - 0.5) * 0.32;

      for (let step = 0; step <= steps; step++) {
        const s = step / steps;
        const localDepth = blobPoint(spec, rootUnit, point, normal);
        const localWeight = spec.amp > 0 ? localDepth / spec.amp : 0;
        if (localWeight < 0.22 || point.y < minY || (step > 0 && skip && skip(rootUnit, normal, point))) break;
        stroke.push({ unit: rootUnit.clone(), point: point.clone(), normal: normal.clone(), s });
        if (step === steps) break;

        const preferred = flowDir ? flowDir(rootUnit, point, normal) : new THREE.Vector3(Math.sign(point.x) * flowSpread, -1, 0.04);
        const tangent = preferred.clone().addScaledVector(normal, -preferred.dot(normal));
        if (tangent.lengthSq() < 1e-8) break;
        tangent.normalize();
        const sweep = normal.clone().cross(tangent).normalize();
        tangent.addScaledVector(sweep, bend * Math.sin(Math.PI * s)).normalize();
        const param = new THREE.Vector3(tangent.x / spec.radii.x, tangent.y / spec.radii.y, tangent.z / spec.radii.z);
        param.addScaledVector(rootUnit, -param.dot(rootUnit));
        if (param.lengthSq() < 1e-8) break;
        param.normalize();
        const worldPerParam = Math.hypot(param.x * spec.radii.x, param.y * spec.radii.y, param.z * spec.radii.z);
        rootUnit.addScaledVector(param, stepLength / Math.max(1e-5, worldPerParam)).normalize();
      }
      if (stroke.length < 5) continue;

      const base = positions.length / 3;
      for (let index = 0; index < stroke.length; index++) {
        const { point: p, normal: n, s } = stroke[index];
        const before = stroke[Math.max(0, index - 1)].point;
        const after = stroke[Math.min(stroke.length - 1, index + 1)].point;
        const tangent = after.clone().sub(before).normalize();
        const side = n.clone().cross(tangent).normalize();
        const profile = (0.12 + 0.98 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.82)), 0.8)) * Math.pow(1 - s, 0.42);
        const widthAt = halfWidth * profile;
        const liftProfile = Math.pow(Math.sin(Math.PI * s), 0.72);
        for (let lane = 0; lane < lanes.length; lane++) {
          const vertex = p.clone()
            .addScaledVector(side, lanes[lane] * widthAt)
            .addScaledVector(n, rowOffset + Math.min(0.005, width * 0.17) * liftProfile * ridge[lane]);
          positions.push(vertex.x, vertex.y, vertex.z);
          const rootTone = 1 - rootShade * 0.62 * Math.pow(1 - s, 1.15);
          const tipTone = tipHighlight * 0.85 * THREE.MathUtils.smoothstep(s, 0.58, 1);
          const centerRidge = 0.1 * ridge[lane] * liftProfile;
          const rowTone = 0.76 + 0.2 * rowT;
          const shade = THREE.MathUtils.clamp((rootTone + tipTone + centerRidge) * rowTone, 0.62, 1.18);
          const warmRoot = Math.min(0.1, rootShade * 0.38 * Math.pow(1 - s, 1.15));
          const sideShade = 0.03 * Math.pow(Math.abs(lanes[lane]), 2.5)
            * THREE.MathUtils.smoothstep(s, 0.36, 0.92);
          const tipInk = 0.04 * THREE.MathUtils.smoothstep(s, 0.76, 0.98);
          const inkedShade = shade * (1 - sideShade - tipInk);
          colours.push(inkedShade * (1 + warmRoot), inkedShade, inkedShade * (1 - warmRoot * 0.72));
        }
        if (index > 0) {
          const previous = base + (index - 1) * lanes.length;
          const current = base + index * lanes.length;
          for (let lane = 0; lane < lanes.length - 1; lane++) {
            const a = previous + lane, b = a + 1, c = current + lane, d = c + 1;
            // Winding faces the coat surface outward; the study viewer's toon
            // material uses FrontSide even when the GLB material is double-sided.
            indices.push(a, c, b, b, c, d);
          }
        }
      }
      accepted++;
      generated++;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData.layerCount = layers;
  geometry.userData.generatedClumps = generated;
  return geometry;
}

// Surface-following coat clumps for the exposed limb, sampled against the
// finished anatomical leg mesh so the fur never changes the leg underneath.
// Rows are placed from above the paw upward; each clump then flows back down
// the limb and stops at the explicit foot clearance boundary.
function layeredLimbFurGeometry(baseGeometry, curve, {
  layers = 5,
  countPerLayer = 5,
  length = 0.038,
  width = 0.008,
  overlap = 0.675,
  flowSpread = 0.275,
  rootShade = 0.2,
  tipHighlight = 0.1,
  tipSketchInk = 0.65,
  minY = 0.034,
  centerClearance = 0.004,
  topInset = 0.012,
  seed = 1,
  skipSurface,
  sampleNormal,
}) {
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  const colours = [];
  const indices = [];
  const rand = rng(seed * 7919 + layers * 41 + countPerLayer);
  const surfaceMesh = new THREE.Mesh(baseGeometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  surfaceMesh.updateMatrixWorld(true);
  const raycaster = new THREE.Raycaster();
  const divisions = 96;
  const frames = curve.computeFrenetFrames(divisions, false);
  const totalLength = curve.getLength();
  if (totalLength < 1e-5) return geometry;

  let upperU = 0;
  let lowerU = 0;
  let foundUpper = false;
  for (let i = 1; i <= divisions; i++) {
    const u = i / divisions;
    const center = curve.getPointAt(u);
    if (!foundUpper && center.y <= curve.getPointAt(0).y - topInset) {
      upperU = u;
      foundUpper = true;
    }
    if (center.y >= minY + centerClearance) lowerU = u;
  }
  if (!foundUpper || lowerU <= upperU + 0.06) return geometry;

  const surfaceSample = (u, angle) => {
    const center = curve.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
    const frameIndex = THREE.MathUtils.clamp(Math.round(u * divisions), 0, divisions);
    const radial = sampleNormal
      ? sampleNormal(center).normalize()
      : frames.normals[frameIndex].clone().multiplyScalar(Math.cos(angle))
        .addScaledVector(frames.binormals[frameIndex], Math.sin(angle)).normalize();
    raycaster.set(center.clone().addScaledVector(radial, 0.09), radial.clone().negate());
    const hit = raycaster.intersectObject(surfaceMesh, false)[0];
    if (!hit || hit.point.y < minY) return null;
    const normal = hit.face.normal.clone().normalize();
    if (normal.dot(radial) < 0) normal.negate();
    if (skipSurface && skipSurface(hit.point, normal)) return null;
    return { point: hit.point, normal, frameIndex };
  };

  const lanes = [-1, -0.7, -0.36, 0, 0.36, 0.7, 1];
  const ridge = [0, 0.44, 0.82, 1, 0.82, 0.44, 0];
  let generated = 0;
  for (let layer = 0; layer < layers; layer++) {
    const rowT = (layer + 0.5) / layers;
    const rowJitter = 0.34 * (lowerU - upperU) / layers;
    const rowU = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(lowerU, upperU, rowT) + (rand() - 0.5) * rowJitter,
      upperU,
      lowerU,
    );
    const rowOffset = 0.0012 + layer * 0.00045;
    let accepted = 0;
    for (let attempt = 0; accepted < countPerLayer && attempt < countPerLayer * 6; attempt++) {
      const slot = attempt % countPerLayer;
      const angle = 2 * Math.PI * (slot + 0.5 + (layer % 2) * 0.5 + (rand() - 0.5) * 0.3) / countPerLayer;
      const clumpLength = length * (0.74 + 0.3 * overlap) * (0.78 + 0.44 * rand());
      const available = (lowerU - rowU) * totalLength;
      const actualLength = Math.min(clumpLength, available);
      if (actualLength < 0.006) continue;
      const halfWidth = width * (0.72 + 0.52 * rand()) * 0.5;
      const stroke = [];
      const steps = 14;
      for (let step = 0; step <= steps; step++) {
        const s = step / steps;
        const u = rowU + (actualLength / totalLength) * s;
        const sample = surfaceSample(u, angle + flowSpread * s);
        if (!sample) break;
        const tangent = curve.getTangentAt(u).addScaledVector(
          sample.normal,
          -curve.getTangentAt(u).dot(sample.normal),
        );
        if (tangent.lengthSq() < 1e-8) break;
        tangent.normalize();
        stroke.push({ ...sample, tangent, s });
      }
      if (stroke.length < 5) continue;

      const base = positions.length / 3;
      for (let index = 0; index < stroke.length; index++) {
        const { point, normal, s } = stroke[index];
        const before = stroke[Math.max(0, index - 1)].point;
        const after = stroke[Math.min(stroke.length - 1, index + 1)].point;
        const tangent = after.clone().sub(before).normalize();
        const side = normal.clone().cross(tangent).normalize();
        const profile = (0.12 + 0.98 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.82)), 0.8))
          * (0.12 + 0.88 * Math.pow(1 - s, 0.42));
        const widthAt = halfWidth * profile;
        const liftProfile = Math.pow(Math.sin(Math.PI * s), 0.72);
        for (let lane = 0; lane < lanes.length; lane++) {
          const vertex = point.clone()
            .addScaledVector(side, lanes[lane] * widthAt)
            .addScaledVector(normal, rowOffset + Math.min(0.0035, width * 0.16) * liftProfile * ridge[lane]);
          positions.push(vertex.x, vertex.y, vertex.z);
          const rootTone = 1 - rootShade * Math.pow(1 - s, 1.15);
          const tipTone = tipHighlight * THREE.MathUtils.smoothstep(s, 0.58, 1);
          const shade = THREE.MathUtils.clamp(rootTone + tipTone + 0.035 * ridge[lane] * liftProfile, 0.78, 1.18);
          const edgeWeight = THREE.MathUtils.smoothstep(Math.abs(lanes[lane]), 0.58, 0.96);
          const tipWeight = THREE.MathUtils.smoothstep(s, 0.5, 0.76);
          const brokenPressure = 0.76 + 0.24 * Math.sin((generated + 1) * 13.17 + layer * 4.3 + s * 37.1);
          const pencilEdge = THREE.MathUtils.clamp(tipSketchInk, 0, 1.5)
            * 0.36 * edgeWeight * tipWeight * brokenPressure;
          const inkedShade = shade * (1 - pencilEdge);
          colours.push(inkedShade, inkedShade, inkedShade);
        }
        if (index > 0) {
          const previous = base + (index - 1) * lanes.length;
          const current = base + index * lanes.length;
          for (let lane = 0; lane < lanes.length - 1; lane++) {
            const a = previous + lane, b = a + 1, c = current + lane, d = c + 1;
            indices.push(a, c, b, b, c, d);
          }
        }
      }
      accepted++;
      generated++;
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.userData.layerCount = layers;
  geometry.userData.generatedClumps = generated;
  surfaceMesh.material.dispose();
  return geometry;
}

// Sparse chest tufts use the same swept, surface-sampled ribbon treatment as
// the legs. Their guide paths converge toward the lower bib so the imported
// leg-lock style sits naturally among the chest coat strokes.
function sparseChestLegFurGeometries(baseGeometry, spec, {
  trackCount = 6,
  countPerLayer = 2,
  length = 0.038,
  width = 0.006,
  overlap = 0.65,
  flowSpread = 0.5,
  rootShade = 0.2,
  tipHighlight = 0.1,
  minY = 0.06,
  seed = 1,
  skipSurface,
}) {
  const rand = rng(seed * 16127 + trackCount * 43 + countPerLayer * 7);
  const geometries = [];
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let track = 0; track < trackCount; track++) {
    const startX = (rand() * 2 - 1) * 0.68;
    const endX = startX * (0.36 + 0.18 * rand()) + (rand() - 0.5) * 0.08;
    const startY = 0.3 + rand() * 0.18;
    // Keep the guides on the bib and above the belly transition. Longer
    // downward guides were clipped by the leg-foot clearance on this shell.
    const endY = -0.32 - rand() * 0.1;
    const bend = (rand() - 0.5) * 0.16;
    const guidePoints = [];
    for (let sample = 0; sample <= 5; sample++) {
      const t = sample / 5;
      const x = THREE.MathUtils.lerp(startX, endX, t) + Math.sin(Math.PI * t) * bend;
      const y = THREE.MathUtils.lerp(startY, endY, t);
      const z = Math.sqrt(Math.max(0.005, 1 - x * x - y * y));
      blobPoint(spec, new THREE.Vector3(x, y, z), point, normal);
      guidePoints.push(point.clone().addScaledVector(normal, -0.042));
    }
    const curve = new THREE.CatmullRomCurve3(guidePoints, false, 'centripetal');
    const geometry = layeredLimbFurGeometry(baseGeometry, curve, {
      layers: 1,
      countPerLayer,
      length,
      width,
      overlap,
      flowSpread,
      rootShade,
      tipHighlight,
      minY,
      centerClearance: 0,
      topInset: 0.004,
      seed: seed + track * 97,
      skipSurface,
      // On the torso, the Frenet frame can aim through the shell because the
      // guide follows an almost vertical surface. Raycast along the ellipsoid
      // normal so every lock samples the visible front coat consistently.
      sampleNormal: (center) => {
        const unit = center.clone().sub(spec.center).divide(spec.radii);
        return new THREE.Vector3(unit.x / spec.radii.x, unit.y / spec.radii.y, unit.z / spec.radii.z);
      },
    });
    if (geometry.userData.generatedClumps > 0) geometries.push(geometry);
  }
  return geometries;
}

// Layered strands along a tube that sweep toward the tip and past it, so the
// tail reads as a feathery plume rather than a furry tube.
function tubeLocks({ curve, radiusAt, seed }, { count, length, radius, from = 0.0, to = 0.96, toneVariation = 0 }) {
  const steps = 200;
  const frames = curve.computeFrenetFrames(steps, false);
  const rand = rng(seed * 7919 + count);
  const locks = [];
  const P = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = from + (to - from) * Math.pow(rand(), 0.8); // a little denser toward the plume's end
    const k = Math.round(t * steps);
    const a = rand() * Math.PI * 2;
    curve.getPointAt(t, P);
    n.copy(frames.normals[k]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[k], Math.sin(a));
    const r = radiusAt(t);
    const size = Math.max(0.45, Math.min(1, r / 0.04));
    locks.push({
      root: P.clone().addScaledVector(n, r * 0.85),
      dir: frames.tangents[k].clone().multiplyScalar(0.82).addScaledVector(n, 0.28),
      normal: n.clone(),
      length: length * (0.7 + 0.6 * rand()) * size,
      radius: radius * (0.75 + 0.5 * rand()) * size,
      sweep: (rand() - 0.5) * 0.32,
      soft: true,
      droop: 0.24,
      ...(toneVariation > 0 ? { tone: 1 - toneVariation * rand() } : {}),
    });
  }
  return lockGeometry(locks);
}

// Tube with varying radius along a curve, with fur clumps that flare toward the tip.
function furTube({ curve, radiusAt, amp, freq, seed, tubular = 180, radial = 80, streaks }) {
  const frames = curve.computeFrenetFrames(tubular, false);
  const positions = [];
  const colours = streaks ? [] : null;
  const indices = [];
  const P = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    curve.getPointAt(t, P);
    const tangent = frames.tangents[i];
    const flow = tangent.clone().multiplyScalar(0.6).add(GRAVITY.clone().multiplyScalar(0.4)).normalize();
    const r = radiusAt(t);
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      n.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
      p.copy(P).addScaledVector(n, r);
      // fur depth follows tube thickness so the thin ends stay tidy
      displaceFur(p, n, amp * Math.min(1, r / 0.03), seed, freq, flow);
      positions.push(p.x, p.y, p.z);
      if (colours) {
        const c = coatStreakColour(streaks, new THREE.Vector3(Math.cos(a), Math.sin(a), t), p, n);
        colours.push(c.r, c.g, c.b);
      }
    }
  }
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
      indices.push(a, b, c, b, d, c);
    }
  }
  // caps
  for (const [ring, t, flip] of [[0, 0, true], [tubular, 1, false]]) {
    curve.getPointAt(t, P);
    const centre = positions.length / 3;
    positions.push(P.x, P.y, P.z);
    if (colours) colours.push(streaks.base.r, streaks.base.g, streaks.base.b);
    for (let j = 0; j < radial; j++) {
      const a = ring * radial + j, b = ring * radial + ((j + 1) % radial);
      if (flip) indices.push(centre, b, a);
      else indices.push(centre, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colours) g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- textures

function irisTexture(size = 1, pupilSize = 1, colour = '#d6be76', pupilSlit = 0.28, upperShadow = 0.45, glow = 0.55) {
  const W = 256, H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;

  // After rotateX(π/2) + default CanvasTexture flipY = true:
  // row 0 (v = 0) is the +Z front pole, and angle = u * 2π gives
  // dirX = -cos(angle), dirY = -sin(angle) (+Y = top, -Y = bottom).
  const k = (val) => Math.min(0.49, val * size);
  const pupilR = Math.min(k(0.115), 0.095 * pupilSize);
  const irisR = k(0.228);
  const slitX = Math.max(0.2, 1 - 0.62 * pupilSlit);
  const slitY = 1 + 0.14 * pupilSlit;

  const toRGB = (col) => {
    const h = col.getHex();
    return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  };
  const iris = new THREE.Color(colour);
  const irisDeep = toRGB(iris.clone().multiplyScalar(0.68));
  const irisMid = toRGB(iris);
  const irisShadow = toRGB(iris.clone().multiplyScalar(0.42));
  const irisCream = toRGB(iris.clone().lerp(new THREE.Color('#fbf1c7'), 0.58));
  const pupilRGB = [25, 17, 12];
  const limbalRGB = [35, 24, 17];
  const scleraLight = [250, 245, 234];
  const scleraShade = [235, 227, 213];

  const smoothstep = THREE.MathUtils.smoothstep;
  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;

  for (let py = 0; py < H; py++) {
    const v = (py + 0.5) / H;
    const irisT = clamp((v - pupilR * 0.85) / Math.max(0.01, irisR - pupilR * 0.85), 0, 1);
    const radialW = smoothstep(irisT, 0.0, 0.65);
    const limbalW = Math.exp(-(((v - irisR) / 0.0085) ** 2)) * 0.92;
    const scleraMask = smoothstep(v, irisR - 0.004, irisR + 0.014);
    const scleraT = smoothstep(v, 0.24, 0.55);
    const cresMid = smoothstep(irisT, 0.1, 0.75) * (1 - smoothstep(irisT, 0.84, 1.0));
    const shadMid = 0.45 + 0.55 * smoothstep(irisT, 0.15, 0.85);
    const fiberEnv = smoothstep(irisT, 0.1, 0.7) * (1 - smoothstep(irisT, 0.85, 1.0));

    for (let px = 0; px < W; px++) {
      const u = (px + 0.5) / W;
      const angle = u * Math.PI * 2;
      const dirX = -Math.cos(angle);
      const dirY = -Math.sin(angle);

      const dPupil = Math.hypot((v * dirX) / Math.max(1e-4, pupilR * slitX), (v * dirY) / Math.max(1e-4, pupilR * slitY));
      const pupilMask = 1 - smoothstep(dPupil, 0.90, 1.06);

      const fiber = Math.sin(angle * 28 + Math.sin(angle * 7) * 0.6) * 0.035 * fiberEnv;
      const lowerW = smoothstep(-dirY, -0.25, 0.85) * cresMid * glow;
      const upperW = smoothstep(dirY, 0.05, 0.92) * shadMid * upperShadow;
      const scleraTopShade = smoothstep(dirY, 0.0, 0.9) * upperShadow * 0.35;
      const scMix = clamp(scleraT + scleraTopShade, 0, 1);

      const idx = (py * W + px) * 4;
      for (let ch = 0; ch < 3; ch++) {
        let col = lerp(irisDeep[ch], irisMid[ch], radialW);
        col = lerp(col, irisCream[ch], lowerW);
        col = clamp(col * (1 + fiber), 0, 255);
        col = lerp(col, irisShadow[ch], upperW);
        const sc = lerp(scleraLight[ch], scleraShade[ch], scMix);
        col = lerp(col, sc, scleraMask);
        col = lerp(col, limbalRGB[ch], limbalW);
        col = lerp(col, pupilRGB[ch], pupilMask);
        data[idx + ch] = Math.round(col);
      }
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  tex.name = 'cat_eye';
  return tex;
}

// ---------------------------------------------------------------- build

function material(name, colour, extra = {}) {
  return new THREE.MeshStandardMaterial({ name, color: colour, roughness: 1, metalness: 0, ...extra });
}

function mesh(name, geometry, mat) {
  const m = new THREE.Mesh(geometry, mat);
  m.name = name;
  return m;
}

export function buildPersianCat(params = {}) {
  const P = { ...DEFAULTS, ...params };
  const seed = P.seed | 0;
  const root = new THREE.Group();
  root.name = 'PersianFurStudy';

  const furMat = material('fur', new THREE.Color(P.furColour));
  const furStreakMat = material('fur_streaks', 0xffffff, { vertexColors: true, roughness: 0.94 });
  const furStreakLockMat = material('fur_streak_lock', new THREE.Color(P.furColour), { vertexColors: true, side: THREE.DoubleSide, roughness: 0.96 });
  const earOuterMat = material('ear_pinna_vertex_colour', 0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 });
  const earFurColour = new THREE.Color(P.furColour);
  const earInnerColour = new THREE.Color(P.innerEarColour).lerp(new THREE.Color('#f4c9ca'), 0.28);
  const noseMat = material('nose', new THREE.Color(P.noseColour));
  const lineMat = material('line', COLOURS.line);
  const eyeMat = material('eye', 0xffffff, {
    map: irisTexture(P.irisSize, P.pupilSize, P.irisColour, P.pupilSlit, P.irisUpperShadow, P.irisGlow),
    roughness: 0.35,
  });
  const highlightMat = new THREE.MeshBasicMaterial({ name: 'eye_highlight', color: COLOURS.highlight });

  // Wispy locks on a fur part, merged into one mesh named <part>_Locks.
  const addLocks = (name, geometry) => {
    if (P.wisps > 0) root.add(mesh(`${name}_Locks`, geometry, furMat));
  };
  const wisps = (n) => Math.round(n * P.wisps);
  const regionalWisps = (n, amount) => Math.round(n * P.wisps * amount);
  const regionalFurScale = (amount) => Math.sqrt(Math.max(0, amount));
  const makeStreaks = (pattern, { frequency = 20, wrapAcross = false } = {}) => (
    P.furStreakAmount > 0 && P.furStreakContrast > 0
      ? {
          amount: P.furStreakAmount,
          length: P.furStreakLength,
          contrast: P.furStreakContrast,
          strengthScale: P.coatStreakStrengthScale ?? 1,
          base: new THREE.Color(P.furColour),
          seed,
          frequency,
          wrapAcross,
          pattern,
        }
      : null
  );
  const streakMaterial = (streaks) => (streaks ? furStreakMat : furMat);
  const strokeScale = (spec) => Math.min(spec.radii.x, spec.radii.y, spec.radii.z);
  const addDirectionalLocks = (name, spec, { count, length, radius, flowDir, skip, minAmp = 0.25, regionAmount = 1 }) => {
    const amountScale = P.furStreakAmount > 0 && regionAmount > 0
      ? Math.sqrt(P.furStreakAmount * regionAmount / 0.7)
      : 0;
    const streakCount = Math.round(count * amountScale * (P.coatDetailScale ?? 1));
    if (streakCount <= 0 || P.fluff <= 0 || P.furStreakContrast <= 0) return;
    const localRadius = strokeScale(spec);
    root.add(mesh(`${name}_SurfaceStreaks`, surfaceStrokeGeometry(spec, {
      count: streakCount,
      length: Math.min(length * P.fluff * P.furStreakLength, localRadius * 0.45),
      width: Math.min(radius * 2 * P.furStreakChunkSize, localRadius * 0.3),
      minAmp,
      minY: lift + 0.035,
      skip,
      flowDir,
      toneVariation: Math.min(0.12, P.furStreakContrast * 0.18),
    }), furStreakLockMat));
  };
  const addFlameStreaks = (name, spec, { count, length, radius, flowDir, skip, minAmp = 0.35, minY = lift + 0.035, minNormalY = -0.55, regionAmount = 1, widthScale = 0.52, reliefScale = 1, maxLength = 0.065, lengthRadiusScale = 0.56, surfaceOffset = 0.0015, seedOffset = 0 }) => {
    if (P.furStreakAmount <= 0 || regionAmount <= 0 || P.furStreakContrast <= 0 || P.fluff <= 0) return;
    const size = P.furStreakChunkSize;
    const localRadius = strokeScale(spec);
    const width = Math.min(radius * 2 * size, localRadius * widthScale);
    root.add(mesh(`${name}_FlameStreaks`, surfaceStrokeGeometry(spec, {
      count: Math.round(count * Math.sqrt(P.furStreakAmount * regionAmount / 0.7) * (P.coatDetailScale ?? 1)),
      length: Math.min(maxLength * 0.82, length * P.fluff * P.furStreakLength, localRadius * lengthRadiusScale * 0.82),
      width,
      relief: Math.min(0.0065, width * 0.18) * reliefScale,
      minAmp,
      minY,
      minNormalY,
      flowDir,
      skip,
      surfaceOffset,
      seedOffset,
      // The fur is white: keep broad raised locks readable through light and
      // shadow, while preventing their vertex colours from turning gray.
      toneVariation: Math.min(0.22, P.furStreakContrast * 0.34),
    }), furStreakLockMat));
  };
  const addFlameLayerStack = (name, spec, options) => {
    const { layers = 3, layerOffset = 0.0022, ...streakOptions } = options;
    const sizeFactors = [0.86, 1.0, 0.9];
    const baseFlow = streakOptions.flowDir;
    for (let layer = 0; layer < layers; layer++) {
      const size = sizeFactors[layer % sizeFactors.length];
      const layerSpec = { ...spec, seed: spec.seed + 97 * (layer + 1) };
      addFlameStreaks(`${name}_Layer${layer + 1}`, layerSpec, {
        ...streakOptions,
        count: Math.max(1, Math.round(streakOptions.count * size)),
        length: streakOptions.length * (0.88 + 0.12 * size),
        radius: streakOptions.radius * size,
        surfaceOffset: 0.0015 + layer * layerOffset,
        seedOffset: 6151 * (layer + 1),
        flowDir: (u, p, n) => {
          const preferred = typeof baseFlow === 'function' ? baseFlow(u, p, n) : baseFlow;
          return preferred.clone().add(new THREE.Vector3(
            Math.sign(p.x) * (layer - (layers - 1) * 0.5) * 0.14,
            0,
            (layer / Math.max(1, layers - 1) - 0.5) * 0.28,
          ));
        },
      });
    }
  };
  const applyLegStreaks = (geometry, centerX, centerZ, topY, lowY = 0.018) => {
    if (P.furStreakAmount <= 0 || P.furStreakContrast <= 0) return null;
    const streaks = makeStreaks((unit, point) => {
      const angle = Math.atan2(point.z - centerZ, point.x - centerX);
      const along = (point.y - lowY) / Math.max(0.01, topY - lowY);
      const capFade = THREE.MathUtils.smoothstep(along, 0.02, 0.18)
        * (1 - THREE.MathUtils.smoothstep(along, 0.82, 1.02));
      return {
        across: angle / (2 * Math.PI) + 0.5,
        along,
        mask: capFade,
        amountScale: P.feetFurAmount,
      };
    }, { frequency: 8, wrapAcross: true });
    if (!streaks) return null;
    const pos = geometry.attributes.position;
    const colours = [];
    const point = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      point.fromBufferAttribute(pos, i);
      const angle = Math.atan2(point.z - centerZ, point.x - centerX);
      const colour = coatStreakColour(streaks, new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0), point, null);
      colours.push(colour.r, colour.g, colour.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    return streaks;
  };
  const addLayeredLegFur = (name, legGeometry, legCurve, seedOffset) => {
    const legStreakAmount = P.legFurStreakAmount ?? P.furStreakAmount;
    const legFluff = P.legFurFluff ?? P.fluff;
    const legStreakLength = P.legFurStreakLength ?? P.furStreakLength;
    const legStreakChunkSize = P.legFurStreakChunkSize ?? P.furStreakChunkSize;
    const strength = P.legFurAmount * legStreakAmount;
    if (strength <= 0 || legFluff <= 0) return;
    const shoulderValue = THREE.MathUtils.clamp(P.legFurShoulderReach, 0, 4);
    // Keep value 2 at its previous two-thirds reach, then use the extended
    // range to finish the travel to the highest exposed shoulder/hip seam.
    const shoulderReach = shoulderValue <= 2
      ? shoulderValue / 3
      : 2 / 3 + (shoulderValue - 2) / 6;
    const footReach = THREE.MathUtils.clamp(P.legFurFootReach / 3, 0, 1);
    const legVerticalSpan = Math.max(0, legCurve.getPointAt(0).y - legCurve.getPointAt(1).y);
    const maxTopInset = Math.max(0.012, Math.min(0.085, legVerticalSpan * 0.45));
    // Reach 3 uses the first exposed samples on the limb curve; the body hides
    // any fur roots buried inside the torso or hip instead of imposing a cap.
    const topInset = THREE.MathUtils.lerp(maxTopInset, 0, shoulderReach);
    const pawTopY = 0.014 * ps * (1 + Math.max(P.pawFrontHeight, P.pawRearHeight));
    // Let max reach run just below the paw's top surface. The paw is drawn
    // afterward and occludes buried ribbon ends, so the visible coat finishes
    // at the natural leg-to-foot fold instead of stopping at a floating ring.
    const furBottomY = THREE.MathUtils.lerp(0.05 * ps, Math.max(0.006 * ps, pawTopY - 0.01 * ps), footReach);
    const clumps = layeredLimbFurGeometry(legGeometry, legCurve, {
      layers: Math.round(P.legFurLayerCount),
      countPerLayer: Math.max(3, Math.round(5 * Math.sqrt(strength))),
      length: Math.min(0.043, 0.027 * legStreakLength * legFluff),
      width: Math.min(0.0085, 0.003 * legStreakChunkSize) * Math.sqrt(strength),
      overlap: P.legFurOverlap,
      flowSpread: P.legFurFlowSpread,
      rootShade: P.legFurRootShade ?? P.furRootShade,
      tipHighlight: P.legFurTipHighlight ?? P.furTipHighlight,
      tipSketchInk: P.furTipSketchInk,
      minY: furBottomY,
      centerClearance: THREE.MathUtils.lerp(0.004, 0, footReach),
      topInset,
      seed: seed + seedOffset,
    });
    if (clumps.userData.generatedClumps <= 0) return;
    const coat = mesh(name, clumps, furStreakLockMat);
    coat.userData.groomingTechnique = 'surface-following layered limb clumps';
    coat.userData.layerCount = clumps.userData.layerCount;
    coat.userData.clumpCount = clumps.userData.generatedClumps;
    coat.userData.excludesFeet = true;
    root.add(coat);
  };

  // Realism morph: 0 = round cartoon ball, 1 = semi-realistic side profile
  // (longer, lower barrel with a level back, more leg showing, head carried
  // forward, tail leaning back from the rump).
  const real = P.bodyRealism;
  const gauss = (v, w) => Math.exp(-((v / w) ** 2));
  const chestFlowMask = (u) => {
    const drop = P.ruffDrop - 1;
    return THREE.MathUtils.smoothstep(u.z, 0.28, 0.85)
      * gauss(u.y + 0.12 * drop, 0.68 + 0.12 * drop);
  };
  // The fur bib wraps across the front shoulders, while the separate anatomy
  // mask keeps its volume and strokes clear of the belly and hind legs.
  const chestFurMask = (u) => {
    const drop = P.ruffDrop - 1;
    const lowerEdge = -0.12 - 0.1 * drop;
    return THREE.MathUtils.smoothstep(u.z, 0.18, 0.78)
      * THREE.MathUtils.smoothstep(u.y, lowerEdge - 0.34, lowerEdge)
      * gauss(u.y - (0.12 - 0.15 * drop), 0.6 + 0.05 * drop);
  };
  const chestBibLowerEdge = (x) => -0.24 - 0.6 * P.chestFurVDepth
    * (1 - THREE.MathUtils.smoothstep(Math.abs(x), 0, 1));
  const chestBibMask = (u) => THREE.MathUtils.smoothstep(u.z, 0.18, 0.78)
    * THREE.MathUtils.smoothstep(u.y, chestBibLowerEdge(u.x) - 0.3, chestBibLowerEdge(u.x));
  const bellyFlowMask = (u) => THREE.MathUtils.smoothstep(-u.y, 0.22, 0.88);
  const bodyCoatAmountAt = (u) => {
    const chest = chestFurMask(u);
    const belly = bellyFlowMask(u) * (1 - chest);
    const body = Math.max(0, 1 - chest - belly);
    return body * P.bodyFurAmount
      + chest * P.chestShoulderFurAmount
      + belly * P.bellyFurAmount;
  };

  // Everything above the legs is raised by `lift` so the legs show.
  const lift = 0.05 * P.legLength * Math.max(P.frontLegLength, P.hindLegLength) * (1 + 0.45 * real);
  // Taller bodies grow upward from the ground; the head and tail ride along.
  const bh = P.bodyHeight;
  const rise = (bh - 1) * 0.118;
  const bodyR = new THREE.Vector3(
    0.13 * P.bodyWidth * (1 + 0.04 * real),
    0.118 * bh * (1 - 0.06 * real),
    0.14 * P.bodyLength * (1 + 0.22 * real),
  );
  // `bodyR` defines the underlying anatomy; this small outer offset is the
  // Persian coat shell, so fluff thickens fur without changing the skeleton.
  const bodyCoatR = new THREE.Vector3(
    bodyR.x + 0.009 * P.fluff,
    bodyR.y + 0.014 * P.fluff,
    bodyR.z + 0.01 * P.fluff,
  );
  const bodyC = new THREE.Vector3(0, 0.007 + bodyR.y + lift, -0.03 - 0.035 * real);

  // --- body: a front-heavy egg; its fur skirt hangs just above the paws
  const cartoon = 1 - 0.7 * real; // egg and pear shaping fade out as realism rises
  const bodySpec = {
    center: bodyC,
    radii: bodyCoatR,
    // Keep torso texture shallow. The fur shell adds coat volume; broad noisy
    // displacement here made cloudy patches instead of the concept's strokes.
    amp: 0.00055 * P.fluff, freq: 30, seed,
    ampAt: (u) => 1 + 2.8 * P.ruffSize * chestFurMask(u),
    furFlow: (p) => {
      const u = new THREE.Vector3(
        (p.x - bodyC.x) / bodyCoatR.x,
        (p.y - bodyC.y) / bodyCoatR.y,
        (p.z - bodyC.z) / bodyCoatR.z,
      );
      return new THREE.Vector3(0, -0.72, -0.69)
        .lerp(new THREE.Vector3(Math.sign(p.x) * 0.18, -1, 0.04), chestFurMask(u));
    },
    streaks: makeStreaks((u) => {
      const bib = chestFurMask(u);
      const bodyAcross = 0.69 * u.y - 0.72 * u.z;
      const bodyAlong = -0.72 * u.y - 0.69 * u.z;
      const bibAlong = -u.y - 0.18 * Math.abs(u.x);
      return {
        across: THREE.MathUtils.lerp(bodyAcross, u.x, bib),
        along: THREE.MathUtils.lerp(bodyAlong, bibAlong, bib),
        frequency: THREE.MathUtils.lerp(20, 14, bib),
        amountScale: bodyCoatAmountAt(u),
        mask: THREE.MathUtils.lerp(
          0.24 + 0.76 * THREE.MathUtils.smoothstep(Math.abs(u.x), 0.12, 0.72),
          1,
          bib,
        ),
      };
    }),
    shape: (u) => {
      // fuller toward the chest, wider low down (cartoon shaping)
      const k = (1 + 0.14 * P.eggShape * cartoon * u.z) * (1 - P.pearShape * cartoon * 0.5 * u.y);
      u.x *= k;
      u.y *= 1 + 0.08 * P.eggShape * cartoon * u.z;
      // semi-real: a barrel with a level back and flatter belly instead of a ball
      u.y = Math.sign(u.y) * Math.abs(u.y) ** (1 - 0.35 * real);
      u.x = Math.sign(u.x) * Math.abs(u.x) ** (1 - 0.15 * real);
      u.x *= 1 + 0.1 * real * gauss(u.z - 0.45, 0.45); // broad shoulders behind the ruff
      u.x *= Math.max(
        0.55,
        1
          + (P.shoulderWidth - 1) * gauss(u.z - 0.45, 0.35)
          + (P.chestWidth - 1) * gauss(u.z - 0.65, 0.4)
          - 0.22 * P.flankTuck * gauss(u.z + 0.12, 0.35)
          + (P.rumpWidth - 1) * gauss(u.z + 0.55, 0.38),
      );
      if (u.y > 0) {
        // slight shoulder and hip masses along the topline + spine/rump morphs
        u.y *= 1 + real * (0.05 * gauss(u.z - 0.5, 0.3) + 0.07 * gauss(u.z + 0.55, 0.3));
        u.y *= Math.max(
          0.55,
          1
            + 0.14 * P.spineArch * gauss(u.z, 0.48)
            + 0.12 * P.shoulderHeight * gauss(u.z - 0.48, 0.28)
            + 0.12 * P.rumpHeight * gauss(u.z + 0.55, 0.3)
            - 0.16 * P.rumpSlope * THREE.MathUtils.smoothstep(-u.z, 0.45, 0.98),
        );
      } else {
        // belly rises a little toward the hind legs (the flank tuck) + chest/belly/pouch morphs
        u.y *= 1 - 0.12 * real * THREE.MathUtils.smoothstep(-u.z, 0.2, 0.9);
        u.y *= Math.max(
          0.45,
          1
            + (P.chestDepth - 1) * 0.28 * gauss(u.z - 0.55, 0.4)
            + 0.22 * P.bellyDepth * gauss(u.z, 0.5)
            + 0.18 * P.bellyPouch * gauss(u.z + 0.32, 0.26)
            - 0.12 * P.flankTuck * gauss(u.z + 0.15, 0.35),
        );
        // Smooth lower shoulder/hip fullness into the hidden upper limbs. The
        // lateral falloff keeps the belly center rounded instead of adding a skirt.
        const lowerRootBand = THREE.MathUtils.smoothstep(-u.y, 0.12, 0.82) * gauss(Math.abs(u.x) - 0.36, 0.24);
        const foreRoot = P.frontLegRootVolume * gauss(u.z - 0.66, 0.32);
        const hindRoot = P.hindLegRootVolume * gauss(u.z + 0.55, 0.34);
        u.y *= 1 + 0.22 * lowerRootBand * (foreRoot + hindRoot);
      }
      // Puff the outer coat at the chest and shoulder line. This is confined
      // to the coat shell so the underlying limb and torso anatomy stays put.
      u.z *= 1 + 0.12 * P.ruffSize * chestFlowMask(u);
      const bibPuff = 0.06 * P.chestShoulderFurAmount * Math.min(1.25, P.fluff) * chestFurMask(u);
      u.x *= 1 + bibPuff;
      u.y *= 1 + bibPuff * 0.65;
      u.z *= 1 + bibPuff * 0.9;
    },
  };
  const bodyGeometry = furBlob(bodySpec);
  root.add(mesh('Body', bodyGeometry, streakMaterial(bodySpec.streaks)));
  addDirectionalLocks('Body', bodySpec, {
    count: 32, length: 0.026, radius: 0.0025,
    regionAmount: P.bodyFurAmount,
    flowDir: (u) => new THREE.Vector3(0, -0.72, -0.69)
      .lerp(new THREE.Vector3(0, -1, 0.04), chestFurMask(u)),
    skip: (u, n, p) => chestFurMask(u) > 0.35
      || bellyFlowMask(u) > 0.7
      || (Math.abs(u.x) < 0.06 && u.z < 0.8)
      || (u.z < -0.48 && Math.abs(u.x) > 0.34 && p.y < lift + 0.12),
  });
  addFlameStreaks('Body', bodySpec, {
    count: 20, length: 0.1, radius: 0.008,
    maxLength: 0.085, lengthRadiusScale: 0.78, widthScale: 0.6,
    regionAmount: P.bodyFurAmount,
    minAmp: 0.55,
    flowDir: (u, p) => new THREE.Vector3(Math.sign(p.x) * 0.24, -0.68, -0.72),
    skip: (u, n, p) => chestFurMask(u) > 0.32
      || bellyFlowMask(u) > 0.62
      || (Math.abs(u.x) < 0.22 && u.z < 0.65)
      || (u.z < -0.48 && Math.abs(u.x) > 0.34 && p.y < lift + 0.12),
  });
  if (P.furStreakAmount > 0 && P.chestShoulderFurAmount > 0 && P.fluff > 0) {
    const chestLayers = Math.round(P.chestFurLayerCount);
    const chestClumpsPerLayer = Math.round(16 * Math.sqrt(P.furStreakAmount * P.chestShoulderFurAmount / 0.7));
    const chestClumpGeometry = layeredChestFurGeometry(bodySpec, {
      layers: chestLayers,
      countPerLayer: chestClumpsPerLayer,
      length: Math.min(0.075, 0.046 * P.fluff * P.furStreakLength * P.ruffDrop),
      width: Math.min(0.016 * (P.chestFurChunkSize ?? P.furStreakChunkSize), strokeScale(bodySpec) * 0.32),
      overlap: P.chestFurOverlap,
      flowSpread: P.chestFurFlowSpread,
      rootShade: P.furRootShade,
      tipHighlight: P.furTipHighlight,
      minY: lift + 0.008,
      vDepth: P.chestFurVDepth,
      flowDir: (u, p) => new THREE.Vector3(-Math.sign(p.x) * P.chestFurFlowSpread, -1, 0.04),
      skip: (u, n) => Math.max(chestFurMask(u), chestBibMask(u)) < 0.25
        || Math.max(n.z, Math.abs(n.x)) < 0.14
        || Math.abs(u.x) < 0.035,
    });
    const chestLocks = mesh('BodyBib_LayeredClumps', chestClumpGeometry, furStreakLockMat);
    chestLocks.userData.groomingTechnique = 'bottom-up layered surface clumps';
    chestLocks.userData.layerCount = chestLayers;
    chestLocks.userData.clumpCount = chestClumpGeometry.userData.generatedClumps;
    root.add(chestLocks);
    if (P.maneFurStyle === 'leg-sparse') {
      const strength = Math.max(0, P.furStreakAmount * P.chestShoulderFurAmount);
      const sparseMane = sparseChestLegFurGeometries(bodyGeometry, bodySpec, {
        trackCount: 7,
        countPerLayer: 2,
        length: Math.min(0.043, 0.027 * P.furStreakLength * P.fluff),
        width: Math.min(0.0085, 0.003 * P.furStreakChunkSize) * Math.sqrt(strength),
        overlap: P.legFurOverlap,
        flowSpread: P.legFurFlowSpread,
        rootShade: P.furRootShade,
        tipHighlight: P.furTipHighlight,
        minY: lift + 0.028,
        seed: P.seed + 4871,
        // The guide paths are already confined to the chest bib. Avoid the
        // torso mask here: its soft edge was rejecting every sampled ribbon
        // on the small Persian shell, leaving a smooth chest with no locks.
        skipSurface: (point, normal) => normal.z < 0.02
          || point.y < lift + 0.005
          || Math.abs(point.x) > bodyCoatR.x * 0.99,
      });
      sparseMane.forEach((geometry, index) => {
        const tufts = mesh(`BodyBib_LegLockTufts_${index + 1}`, geometry, furStreakLockMat);
        tufts.userData.groomingTechnique = 'sparse leg-style chest locks';
        tufts.userData.layerCount = geometry.userData.layerCount;
        tufts.userData.clumpCount = geometry.userData.generatedClumps;
        root.add(tufts);
      });
    }
  }
  addDirectionalLocks('BodyBelly', bodySpec, {
    count: 10, length: 0.022, radius: 0.0024,
    regionAmount: P.bellyFurAmount,
    flowDir: new THREE.Vector3(0, -1, -0.08),
    minAmp: 0.45,
    skip: (u, n, p) => bellyFlowMask(u) < 0.32
      || chestFurMask(u) > 0.45
      || Math.max(-n.y, Math.abs(n.x)) < 0.2
      || (u.z < -0.48 && Math.abs(u.x) > 0.34 && p.y < lift + 0.12),
  });
  addFlameStreaks('BodyBelly', bodySpec, {
    count: 5, length: 0.05, radius: 0.006,
    maxLength: 0.045, lengthRadiusScale: 0.54, widthScale: 0.48,
    regionAmount: P.bellyFurAmount,
    minAmp: 0.55,
    minY: lift + 0.005,
    minNormalY: -0.99,
    flowDir: (u, p) => new THREE.Vector3(Math.sign(p.x) * 0.22, -0.94, -0.08),
    skip: (u, n, p) => bellyFlowMask(u) < 0.5
      || chestFurMask(u) > 0.4
      || (u.z < -0.48 && Math.abs(u.x) > 0.34 && p.y < lift + 0.12),
  });
  addLocks('Body', blobLocks(bodySpec, {
    count: regionalWisps(140, P.bodyFurAmount), length: 0.014 * P.fluff * regionalFurScale(P.bodyFurAmount), radius: 0.0036, minY: lift + 0.05,
    soft: true,
    skip: (u, n, p) => n.y > 0.35
      || (p.z > 0.1 && n.y > -0.1)
      || (u.z < -0.48 && Math.abs(u.x) > 0.34 && p.y < lift + 0.12),
  }));
  // --- head: big, wide and flat-topped, set at the front, flat-faced
  // fs scales the whole head and everything on it; fw widens it.
  const fs = P.headSize, fw = P.headWidth;
  const neckExtY = 0.045 * fs * (P.neckLength - 1) + 0.018 * fs * P.neckArch;
  const neckExtZ = 0.025 * fs * (P.neckLength - 1) + 0.022 * fs * P.neckArch;
  const head = {
    c: new THREE.Vector3(
      0,
      0.236 + lift + rise + 0.03 * P.headRaise + (fs - 1) * 0.06 - 0.01 * real + neckExtY,
      0.112 + 0.02 * real + neckExtZ,
    ),
    r: new THREE.Vector3(0.118 * fs * fw, 0.1 * fs, 0.106 * fs * P.skullDepth),
  };
  const hy = head.c.y;
  const crownScaleAt = (uy) => (uy > 0
    ? P.crownHeight * (1 - 0.16 * P.crownFlatness * THREE.MathUtils.smoothstep(uy, 0.25, 0.95))
    : 1);
  // Local face proportions are independent of the overall skull width. These
  // smooth bands widen the midface and jaw while leaving the crown untouched.
  const faceWidthAt = (uy) => {
    const faceBand = Math.max(
      0.45,
      1
        + (P.midfaceWidth - 1) * gauss(uy + 0.12, 0.48)
        + (P.jawWidth - 1) * gauss(uy + 0.55, 0.3)
        + 0.12 * P.cheekboneProminence * gauss(uy + 0.14 - 0.16 * P.cheekboneHeight, 0.2)
        - 0.22 * P.jawTaper * THREE.MathUtils.smoothstep(-uy, 0.2, 0.9),
    );
    const cheekFillY = uy > 0 ? uy * 0.9 : uy;
    return faceBand * (1 + 0.06 * (1 - Math.abs(cheekFillY)));
  };
  const faceCoordinates = (x, y) => {
    const uy = (y - head.c.y) / head.r.y;
    const ux = (x - head.c.x) / (head.r.x * faceWidthAt(uy));
    return { ux, uy, uz: Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)) };
  };
  // The face is a nearly flat front on the head sphere, not a squashed sphere:
  // past `faceCut` the surface eases smoothly to a flat plane (no crease).
  const hr = P.headRealism;
  const faceCut = 1 - 0.75 * P.faceFlatness * (1 - 0.7 * hr); // realism keeps the face rounder
  const shapeZ = (z, ux, uy) => {
    // Width and height expand the flattened patch independently of skull size.
    const side = THREE.MathUtils.smoothstep(Math.abs(ux), 0.12, 0.9);
    const vertical = THREE.MathUtils.smoothstep(Math.abs(uy), 0.12, 0.9);
    const localCut = THREE.MathUtils.clamp(
      faceCut - 0.3 * ((P.facePlaneWidth - 1) * side + (P.facePlaneHeight - 1) * vertical),
      0.02,
      0.98,
    );
    if (z <= localCut) return z;
    const t = (z - localCut) / (1 - localCut);
    return localCut + (1 - localCut) * (t - 0.5 * t * t);
  };
  // Semi-realistic profile on the front of the head (unit-sphere offsets in z):
  // a short muzzle, the 'stop' dip between the eyes, brow ridges and a chin
  // that sits back under the muzzle.
  // Anchor brow, cheekbone, and cheek contours cleanly to the 3D eye placement and size.
  const eyeR = 0.022 * P.eyeSize * fs;
  const eyeAspect = Math.max(0.2, P.eyeAspect);
  const eyeWidth = Math.sqrt(eyeAspect);
  const eyeHeight = 1 / eyeWidth;
  const globeRx = eyeR * eyeWidth;
  const globeRy = eyeR * eyeHeight;
  const globeRz = eyeR * Math.max(0.75, P.eyeDepth * 0.92);
  const eyeY = hy + (0.006 + 0.015 * P.eyeRaise) * fs;
  const eyeRawX = (0.03 + 0.008 * P.eyeSize) * fs * fw * P.eyeSpacing;
  const eyeUX = eyeRawX / head.r.x;
  const eyeUY = (eyeY - hy) / head.r.y;
  const eyeURY = globeRy / head.r.y;

  const isStandardMuzzle = P.muzzleType === 'standard';
  const faceBumps = (ux, uy) => {
    const browX = Math.abs(ux);
    const browSpan = 0.22 * P.browLength;
    // Brow surface footprint (hair-bearing area) is separate from the narrow
    // bony ridge, so width changes the band area without changing ridge depth.
    const browSurfaceWidth = 0.02 + 0.025 * P.browWidth;
    const browCenterX = eyeUX * (0.98 + 0.08 * P.eyeYaw);
    const browAlong = THREE.MathUtils.clamp((browX - browCenterX) / Math.max(browSpan, 1e-4), -1, 1);
    const browEndWeight = Math.pow(Math.abs(browAlong), 1.35);
    const browRegionalGain = 1 + (P.browInnerProminence - 1) * (1 - browEndWeight) * (browAlong < 0 ? 1 : 0)
      + (P.browOuterProminence - 1) * (1 - browEndWeight) * (browAlong > 0 ? 1 : 0);
    const browCenterY = eyeUY + eyeURY * 1.35 + 0.16 + 0.15 * P.browHeight
      + 0.045 * P.browArch * (1 - 2 * browEndWeight)
      + 0.035 * P.browRaise * browAlong;
    const cheekboneX = Math.min(0.82, eyeUX + 0.24 + 0.06 * P.eyeYaw);
    const cheekboneY = eyeUY - eyeURY * 0.92 + 0.14 * P.cheekboneHeight;
    const cheekboneRoundX = 0.18 * (1 + 0.18 * P.cheekboneRoundness);
    const cheekboneRoundY = 0.15 * (1 + 0.55 * P.cheekboneRoundness);
    const cheekFullX = Math.min(0.78, (eyeUX + 0.14) * P.cheekSpread);
    const cheekFullY = eyeUY - eyeURY * 1.25 + 0.1 * P.cheekRaise;
    const snoutBump = isStandardMuzzle
      ? 0.19 * P.snoutLength * gauss(ux, 0.22 * P.snoutWidth) * gauss(uy + 0.04, 0.22)
          * (1 - 0.18 * P.snoutSlope * THREE.MathUtils.clamp((uy + 0.12) / 0.3, 0, 1))
        + 0.22 * P.snoutLength * P.muzzleProjection * gauss(ux, 0.34 * P.snoutWidth) * gauss(uy + 0.24, 0.22)
      : 0;
    const persianStopMerge = !isStandardMuzzle
      ? 0.065 * P.muzzleStopBlend * gauss(ux, 0.16) * gauss(uy + 0.06, 0.16)
      : 0;
    return (
    0.2 * hr * P.muzzleProjection * gauss(ux, 0.3) * gauss(uy + 0.28, 0.2) // short muzzle
    + snoutBump
    + persianStopMerge
    - 0.1 * P.noseStopDepth * gauss(ux, 0.2 * P.noseStopWidth) * gauss(uy - (0.01 + 0.14 * P.noseStopRaise), 0.17 * P.noseStopHeight) // independent nasal stop depth and shape reaching down to cup the nose
    + 0.085 * P.browProminence * P.browDepth * browRegionalGain * gauss(browX - browCenterX, browSpan) * gauss(uy - browCenterY, 0.055) // narrow anatomical supraorbital ridge
    + 0.035 * P.browProminence * P.browDepth * browRegionalGain * gauss(browX - browCenterX, browSpan) * gauss(uy - browCenterY, browSurfaceWidth) // broader brow surface footprint, independent of ridge depth
    - 0.025 * P.browForeheadGapDepth * gauss(browX - browCenterX, browSpan)
      * gauss(uy - (browCenterY + P.browForeheadGapOffset), 0.045 * P.browForeheadGapWidth) // independently shaped separation groove between brow and forehead
    + 0.065 * P.foreheadBulge * gauss(ux, 0.72) * gauss(uy - 0.58, 0.32) // upper forehead bone volume
    - 0.14 * P.foreheadSlope * gauss(ux, 0.52) * gauss(uy - 0.62, 0.28) // upright vs sloped forehead
    + 0.1 * P.noseBridge * (1 + 0.35 * P.noseBridgeSlope * THREE.MathUtils.clamp((0.28 - uy) / 0.4, -0.5, 1)) * gauss(ux, 0.16 * P.noseBridgeWidth) * gauss(uy - 0.18, 0.3) // central nasal bridge blends the glabella through the stop into the nose
    + 0.075 * P.cheekboneProminence * gauss(Math.abs(ux) - cheekboneX, cheekboneRoundX) * gauss(uy - cheekboneY, cheekboneRoundY) // zygomatic cheekbone projection with independent roundness
    - 0.075 * P.whiskerPinchDepth * gauss(Math.abs(ux) - 0.34, 0.14) * gauss(uy + 0.18 - 0.14 * P.whiskerPinchHeight, 0.15) // whisker break pinch between cheekbones and muzzle pads
    + 0.08 * P.cheekFullness * gauss(Math.abs(ux) - cheekFullX, 0.27 * P.cheekSize) * gauss(uy - cheekFullY, 0.28 * P.cheekSize) // padded cheeks belong to the face, not just overlapping blobs
    + 0.12 * (P.jawDepth - 1) * gauss(ux, 0.42) * gauss(uy + 0.62, 0.22) // lower jaw depth
    - 0.09 * hr * gauss(ux, 0.45) * gauss(uy - 0.68, 0.22) // forehead slopes back to the crown
    - 0.1 * hr * gauss(ux, 0.35) * gauss(uy + 0.7, 0.16) // chin sits back under the muzzle
    );
  };
  const frontWeight = (uz) => THREE.MathUtils.smoothstep(uz, 0.35, 0.85);
  const faceSurfaceZ = (ux, uy, uz) => shapeZ(uz, ux, uy) + frontWeight(uz) * faceBumps(ux, uy);
  // z of the face before eye sockets, at a given x, y (metres)
  const faceZBase = (x, y) => {
    const { ux, uy, uz } = faceCoordinates(x, y);
    return head.c.z + faceSurfaceZ(ux, uy, uz) * head.r.z;
  };

  // --- eye layout (meshes are built further down)
  const sink = THREE.MathUtils.clamp(1 - 0.65 * P.eyeBulge, 0.05, 0.9); // larger eyeBulge values move the eyeball farther out of its socket
  const eyeLayout = [-1, 1].map((side) => {
    const y = eyeY;
    const rawX = side * eyeRawX;
    const x = rawX * faceWidthAt((y - hy) / head.r.y);
    const angle = side * P.eyeTilt * 0.16;
    const yaw = side * P.eyeYaw * 0.65;
    return {
      side, x, y,
      globeRx, globeRy, globeRz,
      angle, yaw,
      cosAngle: Math.cos(angle), sinAngle: Math.sin(angle),
      cosYaw: Math.cos(yaw), sinYaw: Math.sin(yaw),
      z: faceZBase(x, y) - eyeR * (0.42 + 0.45 * sink) - 0.015 * fs * P.socketDepth - eyeR * 0.22 * Math.sin(Math.abs(yaw)),
    };
  });
  // Eye sockets (true 3D): transform skull vertices into each eye's yawed+tilted
  // frame so the orbital cavity cradles the 3D globe and eyelid skirts seamlessly.
  const toEyeLocal = (e, px, py, pz) => {
    const dx = px - e.x, dy = py - e.y, dz = pz - e.z;
    const rx = dx * e.cosYaw - dz * e.sinYaw;
    const rz = dx * e.sinYaw + dz * e.cosYaw;
    return {
      lx: rx * e.cosAngle + dy * e.sinAngle,
      ly: -rx * e.sinAngle + dy * e.cosAngle,
      lz: rz,
    };
  };
  const eyeLocalToWorld = (e, lx, ly, lz) => {
    const rx = lx * e.cosAngle - ly * e.sinAngle;
    const ry = lx * e.sinAngle + ly * e.cosAngle;
    return {
      x: e.x + rx * e.cosYaw + lz * e.sinYaw,
      y: e.y + ry,
      z: e.z - rx * e.sinYaw + lz * e.cosYaw,
    };
  };
  const carveSocket3D = (px, py, pz) => {
    let x = px, y = py, z = pz;
    const outerR = 0.85 + 0.59 * P.socketBlend;
    for (const e of eyeLayout) {
      const { lx, ly, lz } = toEyeLocal(e, x, y, z);
      const outerSide = Math.max(0, lx * Math.sign(e.x || 1) / e.globeRx);
      const outerWeight = THREE.MathUtils.smoothstep(outerSide, 0.15, 1.1);
      const outerScale = THREE.MathUtils.lerp(1, P.outerOrbitWidth, outerWeight);
      const r2 = Math.hypot(lx / (e.globeRx * outerScale), ly / e.globeRy);
      const nz = lz / e.globeRz;
      if (nz <= -0.4) continue;
      let cavityW = (1 - THREE.MathUtils.smoothstep(r2, 0.85, outerR))
        * THREE.MathUtils.smoothstep(nz, -0.4, 0.05);
      cavityW = Math.pow(cavityW, THREE.MathUtils.lerp(1, 2.2, P.eyeSocketSmoothness));
      if (cavityW <= 0) continue;
      const cavityLz = -P.socketCavity * e.globeRz * THREE.MathUtils.lerp(1, P.outerOrbitDepth, outerWeight);
      const nextLz = lz + cavityW * (Math.min(lz, cavityLz) - lz);
      const w = eyeLocalToWorld(e, lx, ly, nextLz);
      x = w.x; y = w.y; z = w.z;
    }
    return { x, y, z };
  };
  const socketRimFactor = (px, py, pz) => {
    let minDamp = 1;
    const rimOuterR = 0.88 + 0.52 * P.socketBlend;
    for (const e of eyeLayout) {
      const { lx, ly, lz } = toEyeLocal(e, px, py, pz);
      const nz = lz / e.globeRz;
      if (nz <= -0.4) continue;
      const r2 = Math.hypot(lx / e.globeRx, ly / e.globeRy);
      const w = (1 - THREE.MathUtils.smoothstep(r2, 0.88, rimOuterR))
        * THREE.MathUtils.smoothstep(nz, -0.4, 0.05);
      minDamp = Math.min(minDamp, 1 - 0.85 * w);
    }
    return minDamp;
  };
  const headSpec = {
    center: head.c, radii: head.r,
    amp: 0.0008 * P.fluff, freq: 30, seed: seed + 23,
    furFlow: new THREE.Vector3(0, -1, 0.08),
    streaks: makeStreaks((u) => {
      const side = Math.abs(u.x);
      return {
        across: (side * 0.55 + u.y) / 1.12,
        along: (side * 0.55 - u.y) / 1.12,
        amountScale: P.cheekFurAmount,
        mask: THREE.MathUtils.smoothstep(side, 0.28, 0.72)
          * (1 - 0.78 * THREE.MathUtils.smoothstep(u.z, 0.08, 0.56)),
      };
    }),
    shape: (u) => {
      const front = u.z > 0;
      const ux = u.x, uy = u.y, uz = u.z;
      const width = faceWidthAt(uy);
      u.z = faceSurfaceZ(ux, uy, uz);
      u.x = ux * width;
      if (u.y > 0) u.y *= crownScaleAt(u.y);
      if (front) {
        // Translate the upper forehead patch vertically in world space; do
        // not add this control to faceSurfaceZ, which would change depth.
        u.y += (0.025 * P.foreheadRaise * gauss(ux, 0.62) * gauss(uy - 0.58, 0.3)) / head.r.y;
        const p = carveSocket3D(
          head.c.x + u.x * head.r.x,
          head.c.y + u.y * head.r.y,
          head.c.z + u.z * head.r.z,
        );
        u.x = (p.x - head.c.x) / head.r.x;
        u.y = (p.y - head.c.y) / head.r.y;
        u.z = (p.z - head.c.z) / head.r.z;
      }
    },
    // short fur on the face, damped around eye sockets, fluffier toward the sides and back
    ampAt: (u) => {
      const base = (1 - 0.9 * THREE.MathUtils.smoothstep(u.z, 0.2, 0.75) * (1 - Math.abs(u.x)))
        * (1 - 0.65 * THREE.MathUtils.smoothstep(u.y, 0.25, 0.85)); // smooth, round crown
      if (u.z <= 0) return base;
      return base * socketRimFactor(
        head.c.x + u.x * head.r.x,
        head.c.y + u.y * head.r.y,
        head.c.z + u.z * head.r.z,
      );
    },
  };
  root.add(mesh('Head', furBlob(headSpec), streakMaterial(headSpec.streaks)));
  addDirectionalLocks('Head', headSpec, {
    count: 24, length: 0.016, radius: 0.0018,
    regionAmount: P.cheekFurAmount,
    flowDir: (u, p) => new THREE.Vector3(Math.sign(p.x || u.x) * 0.5, -1, 0.08),
    skip: (u) => Math.abs(u.x) < 0.42 || u.z > 0.18,
  });

  // --- neck and chin fill: fur that bridges head and body, so there is no
  // crease behind the head or under the chin and the head flows into the body
  const neckSpec = {
    center: new THREE.Vector3(0, hy - 0.035 * fs - neckExtY * 0.45, head.c.z - 0.07 * fs - neckExtZ * 0.45),
    radii: new THREE.Vector3(0.108 * P.bodyWidth * fw * P.neckThickness, 0.088 * fs * (0.5 + 0.5 * P.neckLength), 0.1 * fs * P.neckThickness),
    amp: 0.0012 * P.fluff, freq: 28, seed: seed + 61,
    furFlow: new THREE.Vector3(0, -1, 0.08),
    streaks: makeStreaks((u) => ({
      across: u.x,
      along: -u.y,
      amountScale: P.neckFurAmount,
      mask: 0.35 + 0.65 * THREE.MathUtils.smoothstep(u.z, -0.35, 0.55),
    })),
  };
  root.add(mesh('Neck', furBlob(neckSpec), streakMaterial(neckSpec.streaks)));
  addDirectionalLocks('Neck', neckSpec, {
    count: 12, length: 0.02, radius: 0.0022,
    regionAmount: P.neckFurAmount,
    flowDir: new THREE.Vector3(0, -1, 0.08),
    skip: (u) => u.y > 0.5,
  });
  addFlameStreaks('Neck', neckSpec, {
    count: 7, length: 0.075, radius: 0.012,
    maxLength: 0.07, lengthRadiusScale: 0.72, widthScale: 0.8,
    regionAmount: P.neckFurAmount,
    minAmp: 0.6,
    flowDir: (u) => new THREE.Vector3(Math.sign(u.x) * 0.2, -0.92, 0.05),
    skip: (u) => u.y > 0.3,
  });
  addLocks('Neck', blobLocks(neckSpec, {
    count: regionalWisps(55, P.neckFurAmount), length: 0.017 * P.fluff * regionalFurScale(P.neckFurAmount), radius: 0.0034,
    minAmp: 0.25, minY: lift + 0.05, soft: true,
    // Keep the fur clean where the neck disappears under the jaw, then let
    // the bib strands flow down into the chest ruff.
    skip: (u) => u.y > 0.5,
  }));
  const chinFillSpec = {
    center: new THREE.Vector3(0, hy - 0.092 * fs, head.c.z - 0.02 * fs + 0.015 * fs * (P.jawDepth - 1)), // tucked under the face, behind the mouth
    radii: new THREE.Vector3(0.09 * P.bodyWidth * fw, 0.05 * fs, 0.062 * fs),
    amp: 0.0045 * P.fluff, freq: 28, seed: seed + 67,
    furFlow: new THREE.Vector3(0, -1, 0.06),
    streaks: makeStreaks((u) => ({
      across: u.x,
      along: -u.y,
      amountScale: P.neckFurAmount,
      mask: 1 - 0.6 * THREE.MathUtils.smoothstep(u.z, 0.2, 0.8),
    })),
    segments: [64, 48],
  };
  root.add(mesh('ChinFill', furBlob(chinFillSpec), streakMaterial(chinFillSpec.streaks)));
  addLocks('Head', blobLocks(headSpec, {
    count: wisps(70), length: 0.01 * P.fluff, radius: 0.0028, minAmp: 0.3, soft: true,
    // tufts around the crown edge, cheeks and back of the head; the top centre,
    // the face and the ears stay clear
    skip: (u) => (u.y > 0.6 && Math.abs(u.x) < 0.45)
      || (u.y > 0.35 && Math.abs(u.x) > 0.3 && Math.abs(u.x) < 0.8 && u.z > -0.3),
  }));

  // z of the flattened face surface at a given x, y (metres).
  const faceZ = (x, y) => carveSocket3D(x, y, faceZBaseInner(x, y)).z;
  const faceZBaseInner = (x, y) => {
    const { ux, uy, uz } = faceCoordinates(x, y);
    return head.c.z + faceSurfaceZ(ux, uy, uz) * head.r.z;
  };

  // Tiny paired supraorbital foramina at the medial upper orbital rim.
  // Kept subtle so the skull landmark reads as an anatomical detail, not a spot.
  if (P.supraorbitalForamen > 0) {
    const foramenMat = material('supraorbital_foramen', 0x75635d);
    for (const eye of eyeLayout) {
      const x = eye.x - eye.side * eye.globeRx * 0.38;
      const y = eye.y + eye.globeRy * 0.86;
      const radius = 0.00135 * fs * P.supraorbitalForamen;
      const opening = new THREE.SphereGeometry(1, 12, 8);
      opening.scale(radius * 1.1, radius * 1.55, radius * 0.28);
      opening.translate(x, y, faceZ(x, y) + radius * 0.12);
      root.add(mesh(eye.side < 0 ? 'Supraorbital_Foramen_R' : 'Supraorbital_Foramen_L', opening, foramenMat));
    }
  }

  // --- cheek puffs at the sides of the face
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Cheek_R' : 'Cheek_L';
    const cheekY = eyeY - globeRy * 1.3 + 0.01 * fs * P.cheekRaise;
    const cheekX = side * 0.07 * fs * fw * P.cheekSpread
      * faceWidthAt((cheekY - hy) / head.r.y);
    const cheekSpec = {
      center: new THREE.Vector3(
        cheekX,
        cheekY,
        head.c.z - 0.004 * fs + 0.035 * fs * P.cheekProjection,
      ),
      radii: new THREE.Vector3(0.044, 0.04, 0.036).multiplyScalar(fs * P.cheekSize),
      amp: 0.001 * P.fluff, freq: 32, seed: seed + 31 + side,
      furFlow: new THREE.Vector3(side * 0.65, -0.76, 0),
      segments: [96, 72],
      streaks: makeStreaks((u) => ({
      across: (side * u.x + u.y) / 1.4142,
      along: (side * u.x - u.y) / 1.4142,
      frequency: 10,
        amountScale: P.cheekFurAmount,
        mask: 1 - 0.5 * THREE.MathUtils.smoothstep(u.z, 0.18, 0.72),
      })),
    };
    root.add(mesh(name, furBlob(cheekSpec), streakMaterial(cheekSpec.streaks)));
    addDirectionalLocks(name, cheekSpec, {
      count: 36, length: 0.013, radius: 0.0018,
      regionAmount: P.cheekFurAmount,
      flowDir: new THREE.Vector3(side * 0.65, -0.76, 0),
      skip: (u, n) => (n.z > 0.5 && n.y > -0.22) || n.x * side < 0.05,
    });
    // wisps fan out sideways and down from the cheeks, never across the face
    addLocks(name, blobLocks(cheekSpec, {
      count: regionalWisps(80, P.cheekFurAmount), length: 0.024 * P.fluff * regionalFurScale(P.cheekFurAmount), radius: 0.004,
      soft: true,
      skip: (u, n) => (n.z > 0.45 && n.y > -0.22) || n.x * side < 0.1,
    }));
    addFlameStreaks(name, cheekSpec, {
      count: 5, length: 0.04, radius: 0.006,
      maxLength: 0.04, lengthRadiusScale: 0.65,
      widthScale: 0.4,
      reliefScale: 0.45,
      regionAmount: P.cheekFurAmount,
      minAmp: 0.55,
      flowDir: new THREE.Vector3(side * 0.72, -0.68, 0.05),
      skip: (u, n) => n.x * side < 0.08 || n.y > -0.08 || n.z < -0.25,
    });
  }

  // --- ears: small, rounded triangles, set wide, pink inside facing forward
  const earTaper = 0.35 + 0.6 * P.earTipSharpness - 0.12 * P.earRoundness; // tip taper separates pointed shape from roundness
  const earShape = (w, h, d, isInner = false) => {
    const g = new THREE.SphereGeometry(1, 64, 48);
    const pos = g.attributes.position;
    const colours = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const t = (y + 1) / 2; // 0 at the base, 1 at the tip
      // rounded tip: narrows more slowly, then closes over
      const tipProfile = THREE.MathUtils.lerp(t * t, t, P.earTipSharpness);
      const narrow = THREE.MathUtils.lerp(tipProfile, t * t, Math.min(1, P.earRoundness)); // round tips narrow late
      const ex = x * w * (1 - earTaper * narrow);
      let ey = (y + 1) * 0.5 * h;
      let ez = z * d * (1 - 0.5 * t);
      if (!isInner && z > 0 && t > 0.12 && t < 0.88) {
        const cupWeight = (1 - Math.min(1, x * x)) * Math.sin(Math.PI * (t - 0.12) / 0.76);
        ez -= 0.28 * (P.earCupDepth - 1) * d * cupWeight;
        ez -= 0.004 * P.innerEarCupDepth * cupWeight;
        // Build a raised cartilage roll around the cup perimeter. This is a
        // localized rim control, not a global thickness multiplier on the ear.
        const cupEdge = Math.exp(-(((Math.abs(x) - 0.66) / 0.2) ** 2))
          * Math.sin(Math.PI * (t - 0.12) / 0.76);
        ez += 0.0022 * (P.earRimThickness - 1) * cupEdge;
      }
      if (t > 0.45) {
        const tipT = ((t - 0.45) / 0.55) ** 2;
        ez += 0.42 * P.earTipCurve * h * tipT;
        ey -= 0.22 * Math.max(0, P.earTipCurve) * h * tipT;
      }
      pos.setXYZ(i, ex, ey, ez);
      if (!isInner) {
        const cross = Math.abs(x) / Math.max(0.12, 0.76 * P.innerEarSize * (1 - 0.34 * t));
        const along = (t - 0.5) / (0.43 * P.innerEarSize);
        const radius = Math.hypot(cross, along);
        const pinnaMask = 1 - THREE.MathUtils.smoothstep(radius, 0.78, 1.05);
        const baseFade = THREE.MathUtils.smoothstep(t, 0.12, 0.24)
          * (1 - THREE.MathUtils.smoothstep(t, 0.84, 0.94));
        const innerMask = z > 0 ? pinnaMask * baseFade : 0;
        const conchaShade = 1 - 0.25 * Math.exp(-((x / 0.32) ** 2 + ((t - 0.32) / 0.18) ** 2));
        const antihelix = Math.exp(-(((Math.abs(x) - (0.1 + 0.16 * (t - 0.45))) / 0.055) ** 2))
          * THREE.MathUtils.smoothstep(t, 0.24, 0.42) * (1 - THREE.MathUtils.smoothstep(t, 0.72, 0.84));
        const cartilageRim = Math.exp(-(((radius - 0.82) / 0.14) ** 2));
        const cartilage = earInnerColour.clone().multiplyScalar(conchaShade * (1 - 0.12 * antihelix)
          * (1 + 0.08 * P.innerEarRim * cartilageRim));
        const vertexColour = earFurColour.clone().lerp(cartilage, innerMask);
        colours.push(vertexColour.r, vertexColour.g, vertexColour.b);
      }
    }
    if (!isInner) g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  };
  for (const side of [-1, 1]) {
    const s = P.earSize * fs;
    const hOuter = 0.047 * s * P.earHeight;
    const outerWidth = 0.029 * s * P.earWidth * P.earBaseWidth;
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'Ear_R' : 'Ear_L';
    ear.add(mesh(ear.name + '_Outer', earShape(outerWidth, hOuter, 0.01 * s, false), earOuterMat));
    // soft white tufts sprouting from inside the ear
    if (P.earTuftLength > 0) {
      const tufts = [-0.6, -0.2, 0.2, 0.6].map((k, i) => ({
        root: new THREE.Vector3(k * 0.009 * s * P.earWidth, 0.003 * s, 0.007 * s),
        dir: new THREE.Vector3(k * 0.5 + side * 0.25, 1, 0.55),
        normal: new THREE.Vector3(0, 0, 1),
        length: (0.028 + 0.006 * (i % 2)) * s * P.earTuftLength,
        radius: 0.0045 * s,
        sketchInk: P.furTipSketchInk,
      }));
      ear.add(mesh(ear.name + '_Tufts', lockGeometry(tufts), furStreakLockMat));
    }
    if (P.lynxTuftLength > 0) {
      const lynxCount = Math.max(2, Math.round(3 * P.lynxTuftDensity));
      const tipZ = 0.42 * P.earTipCurve * hOuter;
      const tipY = 0.045 * s - 0.22 * Math.max(0, P.earTipCurve) * hOuter;
      const lynx = [];
      for (let i = 0; i < lynxCount; i++) {
        const k = lynxCount === 1 ? 0 : (i / (lynxCount - 1)) - 0.5;
        lynx.push({
          root: new THREE.Vector3(k * 0.004 * s * P.earWidth, tipY, tipZ),
          dir: new THREE.Vector3(k * 0.35 + side * 0.18, 1, 0.15 + 0.25 * P.earTipCurve),
          normal: new THREE.Vector3(0, 0, 1),
          length: 0.024 * s * P.lynxTuftLength * (0.85 + 0.3 * (1 - Math.abs(k))),
          radius: 0.0022 * s,
          sketchInk: P.furTipSketchInk,
        });
      }
      ear.add(mesh(ear.name + '_LynxTufts', lockGeometry(lynx), furStreakLockMat));
    }
    ear.position.set(
      side * 0.076 * fs * fw * P.earSpacing,
      hy + (0.054 * (crownScaleAt(0.54) / 0.97) + 0.015 * P.earRaise) * fs,
      head.c.z - 0.004 * fs,
    );
    ear.rotation.set(-0.15 + 0.55 * P.earForwardTilt, side * 0.3, -side * 0.45 * P.earTilt + side * P.earRoll);
    root.add(ear);
  }

  // --- eyes: big, round and bulging, no lids (as in the concept and the Meshy
  // reference). The ball turns with gaze; the glints stay put so they keep
  // catching the light. Gaze is the first facial control a rig will drive.
  for (const side of [-1, 1]) {
    const eyeSpec = eyeLayout[side < 0 ? 0 : 1];
    const { x, y, z: eyeZ, angle, yaw, globeRx, globeRy, globeRz } = eyeSpec;
    const eye = new THREE.Group();
    eye.name = side < 0 ? 'Eye_R' : 'Eye_L';
    eye.position.set(x, y, eyeZ);
    eye.rotation.order = 'YXZ';
    eye.rotation.y = yaw;
    eye.rotation.z = angle;

    const globeGroup = new THREE.Group();
    globeGroup.name = eye.name + '_Globe';
    globeGroup.scale.set(globeRx, globeRy, globeRz);
    eye.add(globeGroup);

    const ballGeo = new THREE.SphereGeometry(1, 48, 32);
    ballGeo.rotateX(Math.PI / 2); // put the texture's pole (pupil) on +Z
    const ball = mesh(eye.name + '_Ball', ballGeo, eyeMat);
    ball.rotation.set(-P.gazeY, P.gazeX + side * P.eyeSplay - yaw, side * P.irisTilt);
    globeGroup.add(ball);

    // catchlights sit neatly near the pupil edge when glintSize > 0
    if (P.glintSize > 0.01) {
      const glint = new THREE.SphereGeometry(0.11 * P.glintSize, 16, 12);
      glint.scale(1, 1, 0.45);
      glint.translate(0.15, 0.16, 0.96);
      const glint2 = new THREE.SphereGeometry(0.045 * P.glintSize, 12, 8);
      glint2.scale(1, 1, 0.45);
      glint2.translate(-0.15, -0.17, 0.96);
      ball.add(mesh(eye.name + '_Glint', mergeGeometries([glint, glint2]), highlightMat));
    }

    const spherePoint = (theta, phi, scale = 1, zPush = 0) => new THREE.Vector3(
      globeRx * scale * Math.cos(phi) * Math.sin(theta),
      globeRy * scale * Math.sin(phi),
      globeRz * scale * Math.cos(phi) * Math.cos(theta) + zPush,
    );

    const widthAvg = 0.5 * (P.eyeUpperWidth + P.eyeLowerWidth);
    const thetaInner = -side * THREE.MathUtils.clamp(0.78 * widthAvg, 0.40, 1.25);
    const thetaOuter = side * THREE.MathUtils.clamp(0.96 * widthAvg, 0.50, 1.38);
    const phiInner = -0.18 * P.innerCornerDrop;
    const phiOuter = 0.04 * (1 - Math.min(1, P.outerCornerPinch)) + 0.06 * P.eyeTilt + 0.25 * P.outerCornerRaise;

    const upperMargin = (t) => {
      const tc = THREE.MathUtils.clamp(t, 0, 1);
      const tArch = tc > 0 && tc < 1 ? Math.pow(tc, Math.pow(2, P.eyelidArchShift * 0.65)) : tc;
      const arch = Math.max(0, Math.sin(Math.PI * tArch));
      const flatExp = Math.max(0.15, 1 - 0.55 * P.eyeUpperHood);
      const flatTop = arch > 0 ? Math.pow(arch, flatExp) : 0;
      const pinch = Math.max(0.2, 1 - 0.38 * P.outerCornerPinch * tc * tc);
      const hoodDrop = Math.max(0.22, 1 - 0.45 * P.eyeUpperHood);
      const peak = THREE.MathUtils.clamp(0.74 * P.eyeUpperHeight * hoodDrop, 0.12, 1.25);
      const basePhi = THREE.MathUtils.lerp(phiInner, phiOuter, tc);
      return {
        theta: THREE.MathUtils.lerp(thetaInner, thetaOuter, t),
        phi: basePhi + flatTop * peak * pinch,
      };
    };

    const lowerMargin = (t) => {
      const tc = THREE.MathUtils.clamp(t, 0, 1);
      const arch = Math.max(0, Math.sin(Math.PI * tc));
      const flatExp = Math.max(0.15, 1 - 0.55 * P.eyeLowerHood);
      const flatBottom = arch > 0 ? Math.pow(arch, flatExp) : 0;
      const pinch = Math.max(0.2, 1 - 0.35 * P.outerCornerPinch * tc * tc);
      const hoodLift = Math.max(0.22, 1 - 0.45 * P.eyeLowerHood);
      const dip = THREE.MathUtils.clamp(0.72 * P.eyeLowerHeight * hoodLift, 0.12, 1.25);
      const basePhi = THREE.MathUtils.lerp(phiInner, phiOuter, tc);
      return {
        theta: THREE.MathUtils.lerp(thetaInner, thetaOuter, t),
        phi: basePhi - flatBottom * dip * pinch,
      };
    };

    const buildEyelidShell = (isUpper) => {
      const uSegs = 32, vSegs = 12;
      const positions = [];
      const indices = [];
      const dirY = isUpper ? 1 : -1;
      const flip = (side > 0) !== isUpper;
      const eb = THREE.MathUtils.clamp(P.eyelidBlend, 0, 1.6);
      const lipLift = 0.08 * P.eyelidThickness;
      const tuckMax = 0.0004 + 0.0020 * eb;
      const blendStart = THREE.MathUtils.clamp(0.55 - 0.43 * eb, 0.02, 0.55);
      const blendEnd = THREE.MathUtils.clamp(0.98 - 0.20 * eb, 0.55, 0.98);
      for (let iu = 0; iu <= uSegs; iu++) {
        const t = iu / uSegs;
        for (let iv = 0; iv <= vSegs; iv++) {
          const s = iv / vSegs;
          const m = isUpper ? upperMargin(t) : lowerMargin(t);
          const thetaEnd = -side * 1.62 * Math.cos(Math.PI * t);
          const phiEnd = dirY * 1.54 * Math.sin(Math.PI * t);
          const sCurve = Math.pow(s, 0.9);
          const theta = THREE.MathUtils.lerp(m.theta, thetaEnd, sCurve);
          const phi = THREE.MathUtils.lerp(m.phi, phiEnd, sCurve);
          const rScale = 1.02 + lipLift * Math.sin(Math.PI * Math.min(1, s * 1.4)) + 0.08 * s * s;
          const zPush = isUpper
            ? eyeR * 0.14 * P.eyelidOverhang * Math.sin(Math.PI * Math.min(1, s / 0.45)) * Math.sin(Math.PI * t)
            : 0;
          const v = spherePoint(theta, phi, rScale, zPush);
          const w = eyeLocalToWorld(eyeSpec, v.x, v.y, v.z);
          const dir = new THREE.Vector3(
            (w.x - head.c.x) / head.r.x,
            (w.y - head.c.y) / head.r.y,
            (w.z - head.c.z) / head.r.z,
          ).normalize();
          const hu = dir.clone();
          const hWidth = faceWidthAt(hu.y);
          hu.z = faceSurfaceZ(hu.x, hu.y, hu.z);
          hu.x *= hWidth;
          if (hu.y > 0) hu.y *= crownScaleAt(hu.y);
          const headSurf = hu.multiply(head.r).add(head.c);
          if (dir.z > 0) {
            const carved = carveSocket3D(headSurf.x, headSurf.y, headSurf.z);
            headSurf.set(carved.x, carved.y, carved.z);
          }
          // Tuck outer rim gently along -dir inside Head's smooth surface so
          // the skirt glides tangentially into Head with matching normals.
          const tuck = tuckMax * THREE.MathUtils.smoothstep(s, 0.6, 1.0);
          headSurf.addScaledVector(dir, -tuck);
          const blendBase = THREE.MathUtils.smoothstep(s, blendStart, blendEnd);
          const blend = Math.pow(blendBase, THREE.MathUtils.lerp(1.8, 0.65, P.eyelidBlendSmoothness));
          const wx = THREE.MathUtils.lerp(w.x, headSurf.x, blend);
          const wy = THREE.MathUtils.lerp(w.y, headSurf.y, blend);
          const wz = THREE.MathUtils.lerp(w.z, headSurf.z, blend);
          let { lx, ly, lz } = toEyeLocal(eyeSpec, wx, wy, wz);
          const rEllip = Math.hypot(lx / globeRx, ly / globeRy, lz / globeRz);
          if (rEllip < 1.022 && rEllip > 1e-6) {
            const k = 1.022 / rEllip;
            lx *= k; ly *= k; lz *= k;
          }
          positions.push(lx, ly, lz);
        }
      }
      const stride = vSegs + 1;
      for (let iu = 0; iu < uSegs; iu++) {
        for (let iv = 0; iv < vSegs; iv++) {
          const a = iu * stride + iv;
          const b = (iu + 1) * stride + iv;
          const c = iu * stride + iv + 1;
          const d = (iu + 1) * stride + iv + 1;
          if (!flip) indices.push(a, b, d, a, d, c);
          else indices.push(a, d, b, a, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    eye.add(mesh(eye.name + '_UpperLid', buildEyelidShell(true), furMat));
    eye.add(mesh(eye.name + '_LowerLid', buildEyelidShell(false), furMat));

    const makeMarginCurve = (fn, isUpper, fromT = 0, toT = 1, steps = 40) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = THREE.MathUtils.lerp(fromT, toT, i / steps);
        const tc = THREE.MathUtils.clamp(t, 0, 1);
        const m = fn(t);
        const zPush = isUpper ? eyeR * 0.055 * P.eyelidOverhang * Math.sin(Math.PI * tc) : 0;
        pts.push(spherePoint(m.theta, m.phi, 1.038, zPush));
      }
      return new THREE.CatmullRomCurve3(pts, false);
    };

    const upperRim = new THREE.TubeGeometry(makeMarginCurve(upperMargin, true, 0, 1, 40), 40, 0.0013 * fs * P.eyeLinerWeight * P.eyeUpperLidWeight, 6, false);
    const lowerRim = new THREE.TubeGeometry(makeMarginCurve(lowerMargin, false, 0, 1, 40), 40, 0.0013 * fs * P.eyeLinerWeight * P.eyeLowerLidWeight, 6, false);
    const lash = new THREE.TubeGeometry(makeMarginCurve(upperMargin, true, 0.08, 1.0 + 0.10 * P.lashWing, 40), 40, 0.0021 * fs * P.eyeLinerWeight * P.eyeUpperLidWeight, 6, false);
    eye.add(mesh(eye.name + '_Ring', mergeGeometries([upperRim, lowerRim, lash]), lineMat));

    root.add(eye);
  }

  // --- muzzle: Persian arched pads or standard projecting feline muzzle, plus chin, nose and mouth
  const ms = fs * P.muzzleSize;
  const noseY = hy - 0.012 * fs + 0.012 * fs * P.noseRaise;
  const muzzleY = isStandardMuzzle
    ? noseY - (0.012 + 0.004 * P.philtrumLength) * fs + 0.006 * fs * P.cheekRaise
    : hy - 0.023 * fs + 0.01 * fs * P.cheekRaise + 0.004 * fs * P.muzzlePadSplay;
  const whiskerSpotGeometries = [];
  const muzzlePads = [];
  for (const side of [-1, 1]) {
    const rawX = side * 0.0125 * ms * P.muzzleSpread;
    const x = rawX * faceWidthAt((muzzleY - hy) / head.r.y);
    const puffRadius = 0.013 * ms;
    const puffZ = faceZ(x, muzzleY) + 0.004 + 0.006 * (P.muzzleProjection - 1);
    const puff = new THREE.SphereGeometry(puffRadius, 24, 16);
    const rotZ = isStandardMuzzle ? 0 : side * 0.42 * P.muzzlePadSplay;
    const padXScale = isStandardMuzzle
      ? P.muzzleWidth * (0.95 + 0.15 * P.padRoundness)
      : P.muzzleWidth;
    const padYScale = isStandardMuzzle
      ? P.muzzleHeight * (0.88 + 0.18 * P.padRoundness)
      : P.muzzleHeight * (1 + 0.18 * P.muzzlePadSplay);
    const padZScale = isStandardMuzzle
      ? 0.58 * P.muzzleProjection * (0.85 + 0.2 * P.padRoundness)
      : 0.85 * P.muzzleProjection;
    muzzlePads.push({
      cx: x, cy: muzzleY, cz: puffZ,
      rx: puffRadius * padXScale * (isStandardMuzzle ? 1 : Math.max(
        P.muzzleLowerWidth * (1 + 0.28 * P.muzzlePadTaper),
        P.muzzleUpperWidth * (1 - 0.38 * P.muzzlePadTaper),
      )),
      ry: puffRadius * padYScale * (isStandardMuzzle ? 1 : Math.max(P.muzzleUpperHeight, P.muzzleLowerHeight)),
      rz: puffRadius * padZScale * (isStandardMuzzle ? 1 : Math.max(P.muzzleLowerProjection, P.muzzleUpperProjection)),
      rotZ,
    });

    if (!isStandardMuzzle) {
      const puffPos = puff.attributes.position;
      for (let i = 0; i < puffPos.count; i++) {
        const py = puffPos.getY(i);
        const normalizedY = py / puffRadius;
        const upperWeight = THREE.MathUtils.smoothstep(normalizedY, -0.5, 0.5);
        const widthScale = THREE.MathUtils.lerp(P.muzzleLowerWidth, P.muzzleUpperWidth, upperWeight);
        const depthScale = THREE.MathUtils.lerp(P.muzzleLowerProjection, P.muzzleUpperProjection, upperWeight);
        const heightScale = THREE.MathUtils.lerp(P.muzzleLowerHeight, P.muzzleUpperHeight, upperWeight);
        const taperX = THREE.MathUtils.lerp(1 + 0.28 * P.muzzlePadTaper, 1 - 0.38 * P.muzzlePadTaper, upperWeight);
        const verticalShift = 0.004 * fs * (
          (1 - upperWeight) * P.muzzleLowerRaise + upperWeight * P.muzzleUpperRaise
        ) / padYScale;
        const localX = puffPos.getX(i);
        const medial = THREE.MathUtils.smoothstep(-side * localX / puffRadius, 0.1, 0.9);
        // Keep the defined upper muzzle cleft, but let the drooping lower pads
        // meet beneath it so the lower outline reads as one connected muzzle.
        const lowerJoin = THREE.MathUtils.smoothstep(normalizedY, -0.35, 0.55);
        const separationAtHeight = P.muzzlePadSeparation * lowerJoin;
        const medialTaper = 1 - 0.32 * separationAtHeight * medial;
        puffPos.setX(i, localX * widthScale * taperX * medialTaper + side * 0.0025 * fs * separationAtHeight * medial / padXScale);
        puffPos.setY(i, py * heightScale + verticalShift);
        puffPos.setZ(i, puffPos.getZ(i) * depthScale);
      }
      puff.computeVertexNormals();
    }
    puff.scale(padXScale, padYScale, padZScale);
    if (rotZ !== 0) puff.rotateZ(rotZ);
    puff.translate(x, muzzleY, puffZ);
    if (!isStandardMuzzle) {
      const eye = eyeLayout.find((e) => e.side === side);
      const puffPos = puff.attributes.position;
      const stopBlend = Math.min(1, P.muzzleStopBlend);
      const eyeBlend = Math.min(1, P.muzzleEyeContour);
      const contourMargin = 1.05 + 0.08 * P.muzzleEyeContour;
      const targetTopY = noseY + 0.002 * fs;
      for (let i = 0; i < puffPos.count; i++) {
        let wx = puffPos.getX(i), wy = puffPos.getY(i), wz = puffPos.getZ(i);
        if (P.muzzleStopBlend > 0 && wy > muzzleY && Math.abs(wx) < Math.abs(x)) {
          const innerT = THREE.MathUtils.smoothstep(Math.abs(x) - Math.abs(wx), 0, Math.abs(x));
          const upperT = THREE.MathUtils.smoothstep(wy - muzzleY, 0, puffRadius * padYScale);
          const liftAmt = innerT * upperT * stopBlend * 0.55;
          wy = THREE.MathUtils.lerp(wy, Math.max(wy, targetTopY), liftAmt);
        }
        if (eye && P.muzzleEyeContour > 0) {
          const { lx, ly, lz } = toEyeLocal(eye, wx, wy, wz);
          const d = Math.hypot(lx / eye.globeRx, ly / eye.globeRy);
          if (d > 1e-4 && d < contourMargin + 0.18) {
            if (d < contourMargin) {
              const push = THREE.MathUtils.lerp(1, contourMargin / d, eyeBlend);
              const pushed = eyeLocalToWorld(eye, lx * push, ly * push, lz);
              wx = pushed.x;
              wy = pushed.y;
              wz = pushed.z;
            }
            const edgeT = 1 - THREE.MathUtils.smoothstep(d, contourMargin, contourMargin + 0.18);
            wz = THREE.MathUtils.lerp(wz, faceZ(wx, wy) + 0.001, edgeT * eyeBlend * 0.65);
          }
        }
        puffPos.setXYZ(i, wx, wy, wz);
      }
      puff.computeVertexNormals();
    }
    root.add(mesh(side < 0 ? 'Muzzle_R' : 'Muzzle_L', puff, furMat));

    // Small, muted whisker follicles sit flush on the transformed pad surface.
    if (P.whiskerSpots > 0) {
      const cosR = Math.cos(rotZ), sinR = Math.sin(rotZ);
      for (const [u, v, size] of [[-0.3, 0.05, 0.9], [0.02, 0.2, 0.75], [0.31, -0.03, 1]]) {
        const radius = 0.0011 * fs * P.whiskerSpots * size;
        const spot = new THREE.SphereGeometry(1, 10, 8);
        const surface = Math.sqrt(Math.max(0, 1 - u * u - v * v));
        let widthScale = 1, depthScale = 1, heightScale = 1, taperX = 1;
        if (!isStandardMuzzle) {
          const upperWeight = THREE.MathUtils.smoothstep(v, -0.5, 0.5);
          widthScale = THREE.MathUtils.lerp(P.muzzleLowerWidth, P.muzzleUpperWidth, upperWeight);
          depthScale = THREE.MathUtils.lerp(P.muzzleLowerProjection, P.muzzleUpperProjection, upperWeight);
          heightScale = THREE.MathUtils.lerp(P.muzzleLowerHeight, P.muzzleUpperHeight, upperWeight);
          taperX = THREE.MathUtils.lerp(1 + 0.28 * P.muzzlePadTaper, 1 - 0.38 * P.muzzlePadTaper, upperWeight);
        }
        const medial = THREE.MathUtils.smoothstep(-side * u, 0.1, 0.9);
        const lowerJoin = THREE.MathUtils.smoothstep(v, -0.35, 0.55);
        const separationAtHeight = P.muzzlePadSeparation * lowerJoin;
        const medialTaper = 1 - 0.32 * separationAtHeight * medial;
        const lx = side * u * puffRadius * widthScale * taperX * medialTaper * padXScale;
        const verticalShift = isStandardMuzzle ? 0 : 0.004 * fs * (
          (1 - THREE.MathUtils.smoothstep(v, -0.5, 0.5)) * P.muzzleLowerRaise
          + THREE.MathUtils.smoothstep(v, -0.5, 0.5) * P.muzzleUpperRaise
        );
        const medialShift = isStandardMuzzle ? 0 : side * 0.0025 * fs * separationAtHeight * medial;
        const ly = v * puffRadius * padYScale * heightScale + verticalShift;
        const lz = puffRadius * padZScale * depthScale * surface + radius * 0.2;
        const spotX = x + ((lx + medialShift) * cosR - ly * sinR);
        const spotY = muzzleY + ((lx + medialShift) * sinR + ly * cosR);
        const spotZ = puffZ + lz;
        spot.scale(radius, radius * 0.78, radius * 0.25);
        if (rotZ !== 0) spot.rotateZ(rotZ);
        spot.translate(spotX, spotY, spotZ);
        whiskerSpotGeometries.push(spot);
      }
    }
  }
  if (whiskerSpotGeometries.length) {
    const spotMat = new THREE.MeshStandardMaterial({ color: 0x85786f, roughness: 0.92 });
    root.add(mesh('Muzzle_WhiskerSpots', mergeGeometries(whiskerSpotGeometries), spotMat));
  }
  const stdPadRy = 0.013 * ms * P.muzzleHeight * (0.88 + 0.18 * P.padRoundness);
  const peakY = noseY - 0.0048 * fs + 0.0018 * fs * (P.muzzleArchHeight - 1);
  const lowerMouthY = peakY - 0.0068 * fs + 0.005 * fs * P.lowerMouthRaise;
  const lowerMouthZ = faceZ(0, lowerMouthY) + 0.0042 + 0.0045 * (P.lowerMouthProjection - 1);
  const lowerMouthRx = 0.0082 * ms * P.lowerMouthWidth;
  const lowerMouthRy = 0.0046 * ms * P.lowerMouthHeight * (0.7 + 0.3 * P.lowerMouthFullness);
  const lowerMouthRz = 0.004 * ms * P.lowerMouthProjection;
  if (!isStandardMuzzle && P.lowerMouthFullness > 0) {
    const lowerMouth = new THREE.SphereGeometry(1, 20, 14);
    lowerMouth.scale(lowerMouthRx, lowerMouthRy, lowerMouthRz);
    lowerMouth.translate(0, lowerMouthY, lowerMouthZ);
    const lowerMouthMat = material(
      'lowerMouth',
      new THREE.Color(P.furColour).lerp(new THREE.Color(P.noseColour), 0.32 * Math.min(1, P.lowerMouthFullness)),
    );
    root.add(mesh('Lower_Mouth', lowerMouth, lowerMouthMat));
  }
  const chinY = (isStandardMuzzle ? muzzleY - stdPadRy * 1.18 : lowerMouthY - 0.0085 * ms) + 0.008 * fs * P.chinRaise;
  const chinZ = faceZ(0, chinY) + 0.004 * (P.chinProjection - 1);
  const chinRx = 0.0075 * ms * 1.1 * P.chinWidth;
  const chinRy = 0.0075 * ms * 0.75 * P.chinHeight;
  const chinRz = 0.0075 * ms * 0.52 * P.chinProjection;
  const chin = new THREE.SphereGeometry(0.0075 * ms, 20, 14);
  chin.scale(1.1 * P.chinWidth, 0.75 * P.chinHeight, 0.52 * P.chinProjection);
  chin.translate(0, chinY, chinZ);
  root.add(mesh('Chin', chin, furMat));

  // nose: a soft, upside-down triangle
  const noseHeightScale = isStandardMuzzle ? P.noseHeight : 1.0;
  const ns = fs * P.noseSize;
  const nose = new THREE.SphereGeometry(1, 24, 16);
  {
    const pos = nose.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const t = (1 - y) / 2; // 0 at the top edge, 1 at the bottom point
      pos.setXYZ(i, x * 0.0072 * ns * P.noseWidth * (1 - 0.7 * t), y * 0.0052 * ns * noseHeightScale, z * 0.0045 * ns);
    }
    nose.computeVertexNormals();
  }
  const noseTiltRad = -0.45 * P.noseTilt;
  if (noseTiltRad !== 0) nose.rotateX(noseTiltRad);
  const noseZ = faceZ(0, noseY) + 0.0045 + 0.006 * (P.noseProjection - 1);
  nose.translate(0, noseY, noseZ);
  root.add(mesh('Nose', nose, noseMat));
  if (P.nostrilDefinition > 0) {
    const nostrils = [-1, 1].map((side) => {
      const n = new THREE.SphereGeometry(1, 10, 8);
      const nr = 0.0011 * ns * P.nostrilDefinition;
      n.scale(nr * 1.25, nr * 0.75, nr * 0.65);
      n.rotateZ(side * -0.4);
      n.translate(side * 0.0029 * ns * P.noseWidth, -0.0012 * ns * noseHeightScale, 0.0036 * ns);
      if (noseTiltRad !== 0) n.rotateX(noseTiltRad);
      n.translate(0, noseY, noseZ);
      return n;
    });
    root.add(mesh('Nose_Nostrils', mergeGeometries(nostrils), lineMat));
  }

  // Fake Mouth and Philtrum tube outlines removed until interior outlines match the concept artstyle.

  // --- cheek frame: soft locks fanning out around the lower edge of the face
  if (P.wisps > 0 && P.cheekRuff > 0 && P.cheekFurAmount > 0) {
    const frame = [];
    const rand = rng(seed * 31 + 5);
    const frameScale = Math.sqrt(P.wisps * P.cheekFurAmount);
    const frameCount = Math.max(1, Math.round(36 * frameScale));
    for (let i = 0; i < frameCount; i++) {
      const a = THREE.MathUtils.lerp(-Math.PI * 1.12, Math.PI * 0.12, (i + rand() * 0.6) / frameCount);
      const fx = Math.cos(a) * head.r.x * 0.9, fy = Math.sin(a) * head.r.y * 0.78;
      const x = head.c.x + fx, y = hy + fy - 0.008;
      frame.push({
        root: new THREE.Vector3(x, y, faceZ(x, y) - 0.002),
        dir: new THREE.Vector3(Math.cos(a), Math.sin(a) - 0.55, 0.16),
        normal: new THREE.Vector3(0, 0, 1),
        length: (0.032 + 0.01 * rand()) * P.fluff * P.cheekRuff * frameScale,
        radius: 0.0044 * frameScale,
        soft: true,
        droop: 0.25,
        sweep: (rand() - 0.5) * 0.4,
      });
    }
    root.add(mesh('Face_Frame_Locks', lockGeometry(frame), furMat));
  }

  // --- whiskers
  const whiskers = [];
  const wl = fs * P.whiskerLength;
  for (const side of [-1, 1]) {
    if (wl <= 0) break;
    for (const [baseDy, baseDroop] of [[0.004, 0.004], [-0.002, -0.006], [-0.008, -0.018]]) {
      const dy = baseDy * P.whiskerSpread;
      const droop = baseDroop - 0.018 * P.whiskerDroop;
      const sx = 0.02 * ms;
      const start = new THREE.Vector3(side * sx, muzzleY + dy * fs, faceZ(sx, muzzleY) + 0.004);
      const mid = new THREE.Vector3(side * (sx + 0.055 * wl), muzzleY + (0.002 + dy + droop * 0.3) * fs, start.z - 0.004 * wl);
      const end = new THREE.Vector3(side * (sx + 0.09 * wl), muzzleY + (0.004 + dy + droop) * fs, start.z - 0.02 * wl);
      whiskers.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, mid, end), 16, 0.00035, 5));
    }
  }
  const whiskerMat = material('whisker', new THREE.Color(P.whiskerColour));
  whiskers.forEach((g, i) => root.add(mesh(`Whisker_${i}`, g, whiskerMat)));

  // --- legs: articulated front and hind limbs, paws, toes, claws, pads, and tufts
  const legTopBase = 0.075 * P.legLength + lift; // overall limb length scales the buried shoulder/hip anchor
  const frontLegTop = legTopBase * P.frontLegLength;
  const hindLegTop = legTopBase * P.hindLegLength;
  const frontZ = bodyC.z + bodyR.z * 0.7, backZ = bodyC.z - bodyR.z * 0.55;
  const ps = P.pawSize;
  const clawMat = material('claw', 0xdfd8cc);
  const padMat = material('paw_pad', 0x5c4743);

  const addPawDetails = (id, x, pawZ, pw, pl, isFront) => {
    const paw = new THREE.SphereGeometry(1, 48, 32);
    const pawPos = paw.attributes.position;
    const pawUnits = [];
    const pawStreaks = makeStreaks((unit) => ({
      across: unit.x,
      along: 0.78 * unit.z - 0.2 * unit.y,
      amountScale: P.feetFurAmount,
      mask: THREE.MathUtils.smoothstep(unit.z, 0.12, 0.72)
        * THREE.MathUtils.smoothstep(unit.y, -0.62, 0.12),
    }), { frequency: 7 });
    const toeCenters = [-0.6, -0.2, 0.2, 0.6];
    const cleftCenters = [-0.4, 0, 0.4];
    for (let i = 0; i < pawPos.count; i++) {
      const px = pawPos.getX(i), py = pawPos.getY(i);
      let pz = pawPos.getZ(i);
      if (P.toeDefinition > 0) {
        const frontSurface = THREE.MathUtils.smoothstep(pz, 0.05, 0.82);
        const lowerToeBand = Math.exp(-(((py + 0.2) / 0.55) ** 2));
        const lobes = toeCenters.reduce((sum, center) => sum + Math.exp(-(((px - center) / 0.17) ** 2)), 0);
        const clefts = cleftCenters.reduce((sum, center) => sum + Math.exp(-(((px - center) / 0.09) ** 2)), 0);
        pz += 0.1 * P.toeDefinition * frontSurface * lowerToeBand * (lobes - 0.42 * clefts);
      }
      const frontT = THREE.MathUtils.smoothstep(pz, -0.35, 0.35);
      const wScale = THREE.MathUtils.lerp(P.pawRearWidth, P.pawFrontWidth, frontT);
      const lScale = THREE.MathUtils.lerp(P.pawRearLength, P.pawFrontLength, frontT);
      const hScale = THREE.MathUtils.lerp(P.pawRearHeight, P.pawFrontHeight, frontT);
      pawUnits.push(px, py, pz);
      pawPos.setXYZ(i, px * pw * wScale, py * 0.014 * ps * hScale, pz * pl * lScale);
    }
    if (pawStreaks) {
      const colours = [];
      const point = new THREE.Vector3();
      const unit = new THREE.Vector3();
      for (let i = 0; i < pawPos.count; i++) {
        point.fromBufferAttribute(pawPos, i);
        unit.set(pawUnits[i * 3], pawUnits[i * 3 + 1], pawUnits[i * 3 + 2]);
        const colour = coatStreakColour(pawStreaks, unit, point, null);
        colours.push(colour.r, colour.g, colour.b);
      }
      paw.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    }
    paw.computeVertexNormals();
    paw.translate(x, 0.014 * ps, pawZ); // bottom sits exactly on the ground (y = 0)
    root.add(mesh(`Paw_${id}`, paw, streakMaterial(pawStreaks)));
    if (P.toeDefinition > 0) {
      const lineRadius = 0.00042 * ps * P.toeDefinition;
      const pawFrontPoint = (xNorm, yNorm) => {
        const zNorm = Math.sqrt(Math.max(0, 1 - xNorm ** 2 - yNorm ** 2));
        const front = THREE.MathUtils.smoothstep(zNorm, 0.05, 0.82);
        const lowerBand = Math.exp(-(((yNorm + 0.2) / 0.55) ** 2));
        const lobes = [-0.6, -0.2, 0.2, 0.6].reduce((sum, center) => sum + Math.exp(-(((xNorm - center) / 0.17) ** 2)), 0);
        const clefts = [-0.4, 0, 0.4].reduce((sum, center) => sum + Math.exp(-(((xNorm - center) / 0.09) ** 2)), 0);
        const sculptedZ = zNorm + 0.1 * P.toeDefinition * front * lowerBand * (lobes - 0.42 * clefts);
        const normal = new THREE.Vector3(xNorm / pw, yNorm / (0.014 * ps), sculptedZ / pl).normalize();
        return new THREE.Vector3(
          x + pw * xNorm,
          0.014 * ps + 0.014 * ps * yNorm,
          pawZ + pl * sculptedZ,
        ).addScaledVector(normal, lineRadius * 0.7);
      };
      const toes = [-0.0084, 0, 0.0084].map((d) => {
        const xNorm = d / 0.021;
        const points = Array.from({ length: 9 }, (_, i) => {
          const yNorm = THREE.MathUtils.lerp(-0.68, 0.68, i / 8);
          return pawFrontPoint(xNorm, yNorm);
        });
        const crease = new THREE.CatmullRomCurve3(points, false, 'centripetal');
        return new THREE.TubeGeometry(crease, 16, lineRadius, 6, false);
      });
      root.add(mesh(`Toes_${id}`, mergeGeometries(toes), lineMat));
    }

    if (isFront && P.clawExtend > 0) {
      const claws = [-0.0126, -0.0042, 0.0042, 0.0126].map((d) => {
        const dx = d * ps * (pw / (0.021 * ps)), tx = x + dx;
        const xNorm = dx / pw;
        const surfaceAtY = (y) => {
          const yNorm = (y - 0.014 * ps) / (0.014 * ps);
          return pawZ + pl * Math.sqrt(Math.max(0, 1 - xNorm ** 2 - yNorm ** 2));
        };
        const cLen = 0.0065 * ps * P.clawExtend;
        const rootY = 0.009 * ps, midY = 0.0075 * ps, tipY = 0.005 * ps;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(tx, rootY, surfaceAtY(rootY) + 0.0002 * ps),
          new THREE.Vector3(tx, midY, surfaceAtY(midY) + cLen * 0.45 + 0.0002 * ps),
          new THREE.Vector3(tx, tipY, surfaceAtY(tipY) + cLen + 0.0002 * ps),
        );
        return new THREE.TubeGeometry(curve, 6, 0.0008 * ps, 6, false);
      });
      root.add(mesh(`Claws_${id}`, mergeGeometries(claws), clawMat));
    }

    if (P.pawPadDepth > 0) {
      const pads = [];
      const mainPad = new THREE.SphereGeometry(1, 12, 8);
      mainPad.scale(pw * 0.42, 0.0028 * ps * P.pawPadDepth, pl * 0.28);
      mainPad.translate(x, 0.0024 * ps, pawZ + pl * 0.12);
      pads.push(mainPad);
      for (const d of [-0.0126, -0.0042, 0.0042, 0.0126]) {
        const dx = d * ps * (pw / (0.021 * ps));
        const xNorm = dx / pw, zNorm = 0.68;
        const undersideY = 0.014 * ps * (1 - Math.sqrt(Math.max(0, 1 - xNorm ** 2 - zNorm ** 2)));
        const toePad = new THREE.SphereGeometry(1, 10, 8);
        toePad.scale(0.0032 * ps, 0.0024 * ps * P.pawPadDepth, 0.0038 * ps);
        toePad.translate(x + dx, undersideY - 0.0012 * ps * P.pawPadDepth, pawZ + pl * zNorm);
        pads.push(toePad);
      }
      root.add(mesh(`PawPad_${id}`, mergeGeometries(pads), padMat));
    }

    if (P.pawTuftLength > 0) {
      const tufts = [-0.0084, 0, 0.0084].map((d) => {
        const dx = d * ps * (pw / (0.021 * ps)), tx = x + dx;
        const front = pawZ + pl * Math.sqrt(Math.max(0, 1 - (dx / pw) ** 2)) * 0.85;
        return {
          root: new THREE.Vector3(tx, 0.0085 * ps, front - 0.002 * ps),
          dir: new THREE.Vector3(dx * 12, 0.22, 1),
          normal: new THREE.Vector3(0, 1, 0),
          length: 0.015 * ps * P.pawTuftLength,
          radius: 0.0024 * ps,
          soft: true,
          droop: 0.15,
        };
      });
      root.add(mesh(`PawTufts_${id}`, lockGeometry(tufts), furMat));
    }
  };

  for (const side of [1, -1]) {
    // Front leg
    const fid = side > 0 ? 'FL' : 'FR';
    const fx = side * 0.05 * P.frontStanceWidth;
    const fR = 0.018 * P.legThickness * P.frontLegThickness;
    const fSimple = Math.abs(P.elbowTuck) < 0.01
      && Math.abs(P.pasternAngle) < 0.01
      && Math.abs(P.pasternLength - 1) < 0.01
      && Math.abs(P.frontUpperLegThickness - 1) < 0.01
      && Math.abs(P.frontLowerLegThickness - 1) < 0.01;
    const wristY = Math.min(frontLegTop * 0.48, Math.max(0.024, 0.032 * P.pasternLength));
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx, frontLegTop, frontZ),
      new THREE.Vector3(fx, frontLegTop * 0.62, frontZ - 0.022 * P.elbowTuck),
      new THREE.Vector3(fx, wristY, frontZ - 0.01 * P.pasternAngle),
      new THREE.Vector3(fx, 0.014 * ps, frontZ + 0.006 + 0.008 * P.pasternAngle),
    ]);
    let fLeg;
    if (fSimple) {
      fLeg = new THREE.CapsuleGeometry(fR, Math.max(0.004, frontLegTop - fR * 2), 6, 20);
      fLeg.translate(fx, frontLegTop / 2, frontZ);
    } else {
      fLeg = furTube({
        curve: fCurve,
        radiusAt: (t) => {
          const upperBlend = 1 - THREE.MathUtils.smoothstep(t, 0.42, 0.62);
          const regionalScale = THREE.MathUtils.lerp(P.frontLowerLegThickness, P.frontUpperLegThickness, upperBlend);
          return fR * (1.28 - 0.48 * t) * regionalScale;
        },
        amp: 0, freq: 1, seed: 0, tubular: 24, radial: 20,
      });
    }
    const frontLegStreaks = applyLegStreaks(fLeg, fx, frontZ, frontLegTop);
    root.add(mesh(`Leg_${fid}`, fLeg, streakMaterial(frontLegStreaks)));
    addLayeredLegFur(`LegFur_${fid}`, fLeg, fCurve, side > 0 ? 101 : 103);
    addPawDetails(fid, fx, frontZ + 0.006 + 0.008 * P.pasternAngle, 0.021 * ps * P.frontPawWidth, 0.025 * ps * P.frontPawLength, true);

    // Hind leg
    const bid = side > 0 ? 'BL' : 'BR';
    const bx = side * 0.064 * P.hindStanceWidth;
    const hR = 0.018 * P.legThickness * P.hindLegThickness;
    const hSimple = Math.abs(P.thighWidth - 1) < 0.01
      && Math.abs(P.thighDepth - 1) < 0.01
      && Math.abs(P.kneeForward) < 0.01
      && Math.abs(P.hockAngle) < 0.01
      && Math.abs(P.hockHeight - 1) < 0.01
      && Math.abs(P.hindLowerLegThickness - 1) < 0.01
      && P.thighFluff <= 0;
    const hockY = THREE.MathUtils.clamp(hindLegTop * 0.42 * P.hockHeight, 0.022, hindLegTop * 0.72);
    const kneeY = THREE.MathUtils.lerp(hockY, hindLegTop, 0.52);
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, hindLegTop, backZ),
      new THREE.Vector3(bx, kneeY, backZ + 0.028 * P.kneeForward),
      new THREE.Vector3(bx, hockY, backZ - 0.03 * P.hockAngle),
      new THREE.Vector3(bx, 0.014 * ps, backZ + 0.006),
    ]);
    let hLeg;
    if (hSimple) {
      hLeg = new THREE.CapsuleGeometry(hR, Math.max(0.004, hindLegTop - hR * 2), 6, 20);
      hLeg.translate(bx, hindLegTop / 2, backZ);
    } else {
      const limbTube = furTube({
        curve: hCurve,
        radiusAt: (t) => hR * (1.12 - 0.3 * t) * THREE.MathUtils.lerp(
          1,
          P.hindLowerLegThickness,
          THREE.MathUtils.smoothstep(t, 0.4, 0.68),
        ),
        amp: 0, freq: 1, seed: 0, tubular: 24, radial: 20,
      });
      const thighRx = hR * 1.35 * P.thighWidth;
      const thighRy = hindLegTop * 0.34;
      const thighRz = hR * 1.45 * P.thighDepth;
      const thighCy = hindLegTop * 0.78;
      const thighCz = backZ + 0.008 * P.kneeForward;
      const thigh = new THREE.SphereGeometry(1, 20, 16);
      thigh.deleteAttribute('uv');
      thigh.scale(thighRx, thighRy, thighRz);
      thigh.translate(bx, thighCy, thighCz);
      hLeg = mergeGeometries([limbTube, thigh]);
    }
    const hindLegStreaks = applyLegStreaks(hLeg, bx, backZ, hindLegTop);
    root.add(mesh(`Leg_${bid}`, hLeg, streakMaterial(hindLegStreaks)));
    addLayeredLegFur(`LegFur_${bid}`, hLeg, hCurve, side > 0 ? 107 : 109);
    addPawDetails(bid, bx, backZ + 0.006, 0.021 * ps * P.hindPawWidth, 0.025 * ps * P.hindFootLength, false);

    if (P.thighFluff > 0) {
      const rand = rng(seed * 41 + (side > 0 ? 7 : 13));
      const locks = [];
      const thighRx = hR * 1.35 * P.thighWidth;
      const thighRy = hindLegTop * 0.34;
      const thighRz = hR * 1.45 * P.thighDepth;
      const thighCy = hindLegTop * 0.78;
      const thighCz = backZ + 0.008 * P.kneeForward;
      for (let i = 0; i < 12; i++) {
        const frac = i / 11;
        const ly = THREE.MathUtils.lerp(hindLegTop * 0.54, hindLegTop * 0.96, frac);
        const lx = bx + side * thighRx * (0.5 + 0.12 * rand());
        const nx = (lx - bx) / thighRx;
        const ny = (ly - thighCy) / thighRy;
        const surface = Math.sqrt(Math.max(0.08, 1 - nx * nx - ny * ny));
        // Keep optional breeching locks close to the coat surface: longer
        // outward spikes read as warped hind-leg anatomy at this scale.
        const lz = thighCz - thighRz * surface + 0.001;
        locks.push({
          root: new THREE.Vector3(lx, ly, lz),
          dir: new THREE.Vector3(side * 0.04, -0.96, -0.2),
          normal: new THREE.Vector3(0, 0, -1),
          length: (0.005 + 0.003 * rand()) * P.thighFluff,
          radius: 0.0014 * Math.sqrt(P.thighFluff),
          soft: true,
          droop: 0.35,
          sweep: side * (0.1 + 0.2 * rand()),
        });
      }
      root.add(mesh(`Thigh_Fluff_${side > 0 ? 'L' : 'R'}`, lockGeometry(locks), furMat));
    }
  }

  // --- tail: a big plume that rises from the rump and curls backward at the top
  // Tail control points; tailLength scales them from the root, tailCurl blends
  // the top between a straight plume (0) and the full backward curl (1+).
  const tailBase = [
    [0.15, -0.15], [0.24, -0.17], [0.32, -0.178], [0.39, -0.2],
    [0.43, -0.258], [0.415, -0.33], [0.365, -0.352],
  ].map(([y, z]) => new THREE.Vector3(0, y + lift + rise * 0.8, z));
  {
    const rootShift = new THREE.Vector3(0, -0.04 * real + 0.06 * P.tailRootHeight, (bodyC.z - bodyR.z * 0.92) - (-0.178));
    const lean = new THREE.Matrix4().makeRotationX(-0.45 * real + 0.65 * P.tailCarriage);
    const root0 = tailBase[0].clone();
    for (const p of tailBase) p.sub(root0).applyMatrix4(lean).add(root0).add(rootShift);
  }
  const tailPts = [tailBase[0].clone()];
  const straightDir = tailBase[3].clone().sub(tailBase[2]).normalize();
  let straight = null;
  for (let i = 1; i < tailBase.length; i++) {
    const seg = tailBase[i].clone().sub(tailBase[i - 1]).multiplyScalar(P.tailLength);
    let next = tailPts[i - 1].clone().add(seg);
    if (i >= 4) {
      straight = (straight ?? tailPts[3].clone()).addScaledVector(straightDir, seg.length());
      next = straight.clone().lerp(next, P.tailCurl);
    }
    if (i >= 5 && P.tailTipCurl !== 0) {
      const tipRot = new THREE.Matrix4().makeRotationX(-0.55 * P.tailTipCurl * (i - 4));
      const rel = next.clone().sub(tailPts[4]).applyMatrix4(tipRot);
      next.copy(tailPts[4]).add(rel);
    }
    tailPts.push(next);
  }
  for (let i = 1; i < tailPts.length; i++) {
    const t = i / (tailPts.length - 1);
    tailPts[i].x += Math.sin(t * Math.PI * 1.4) * 0.075 * P.tailSway;
  }
  // a strong curl on a leaning tail can swing the tip down to the floor: keep
  // the tail's path well clear of the ground (its plume is ~6 cm thick)
  for (const p of tailPts) p.y = Math.max(p.y, lift + 0.09);
  const tailCurve = new THREE.CatmullRomCurve3(tailPts);
  // widest in the middle, tapering toward the curled tip so the curl can't fold into itself
  const tailR = (t) => {
    const baseR = 0.005 + 0.057 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.8);
    const endScale = THREE.MathUtils.lerp(P.tailBaseThickness, P.tailTipThickness, t);
    const taperScale = Math.pow(Math.max(0.25, 1 - t * 0.65), P.tailTaper - 0.5);
    return baseR * endScale * taperScale;
  };
  const tailSpec = {
    curve: tailCurve, radiusAt: (t) => tailR(t) * (0.75 + 0.25 * P.tailFluff),
    amp: 0.0018 * P.tailFluff, freq: 30, seed: seed + 47,
    streaks: makeStreaks((u) => ({
      across: Math.atan2(u.y, u.x) / (2 * Math.PI) + 0.5,
      along: u.z,
      frequency: 12,
      amountScale: P.tailFurAmount,
      mask: 1,
    }), { frequency: 24, wrapAcross: true }),
  };
  root.add(mesh('Tail', furTube(tailSpec), streakMaterial(tailSpec.streaks)));
  if (P.furStreakAmount > 0 && P.tailFurAmount > 0 && P.furStreakContrast > 0 && P.fluff > 0) {
    root.add(mesh('Tail_StreakLocks', tubeLocks(tailSpec, {
      count: Math.round(80 * Math.sqrt(P.furStreakAmount * P.tailFurAmount / 0.7)),
      // Keep coat accents hugged to the plume so high streak settings add
      // surface flow without lengthening the already-approved tail silhouette.
      length: Math.min(0.022, 0.016 * P.tailFluff * P.fluff * P.furStreakLength),
      radius: 0.0018,
      toneVariation: Math.min(0.25, P.furStreakContrast * 0.55),
    }), furStreakLockMat));
  }
  addLocks('Tail', tubeLocks(tailSpec, {
    count: Math.round(30 * P.tailFurAmount),
    length: 0.04 * P.tailFluff,
    radius: 0.006,
  }));

  return root;
}
