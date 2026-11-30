// Procedural Persian "floof" base cat (DEC-032).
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
  bodyWidth: { value: 1.1, min: 0.7, max: 1.3, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyLength: { value: 1.2, min: 0.7, max: 1.3, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyHeight: { value: 0.95, min: 0.75, max: 1.25, step: 0.01, group: 'Body', subgroup: 'Torso & Spine' },
  bodyRealism: { value: 0.4, min: 0, max: 1, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: '0 = round compact Persian body, 1 = longer low barrel with a level back' },
  eggShape: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: '0 = even loaf, 1 = fuller chest' },
  pearShape: { value: 0.25, min: 0, max: 0.6, step: 0.05, group: 'Body', subgroup: 'Torso & Spine', hint: 'wider toward the bottom, like a sitting floof' },
  spineArch: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Torso & Spine', hint: 'positive = arched/roached back, negative = swayed back' },
  flankTuck: { value: 0.0, min: -0.4, max: 1.2, step: 0.025, group: 'Body', subgroup: 'Torso & Spine', hint: 'narrows the waist/flanks between ribcage and hips' },
  neckLength: { value: 1.0, min: 0.6, max: 1.8, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'lengthens or shortens the neck between chest and skull' },
  neckThickness: { value: 1.0, min: 0.6, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'thickens or slims the neck cylinder' },
  neckArch: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Neck', hint: 'arches the neck forward/up (+) or tucks it back (-)' },
  shoulderWidth: { value: 1.0, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'widens or narrows the shoulder blades' },
  shoulderHeight: { value: 0.0, min: -0.5, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'raises or softens the shoulder blade prominence along the topline' },
  chestWidth: { value: 1.0, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'widens or narrows the front ribcage and chest' },
  chestDepth: { value: 1.0, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Shoulders & Chest', hint: 'deepens or flattens the lower chest keel' },
  bellyDepth: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'positive = fuller rounded belly, negative = lean tucked belly' },
  bellyPouch: { value: 0.0, min: 0.0, max: 1.2, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'adds lower-rear primordial pouch fullness ahead of the hind legs' },
  rumpWidth: { value: 1.0, min: 0.7, max: 1.4, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'widens or narrows the hind quarters' },
  rumpHeight: { value: 0.0, min: -0.6, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'raises or lowers the rump/hips relative to the shoulders' },
  rumpSlope: { value: 0.0, min: -0.6, max: 1.0, step: 0.025, group: 'Body', subgroup: 'Belly & Rump', hint: 'slopes the croup downward toward the tail base' },
  // Head (Section 1/9: Skull & Face)
  headSize: { value: 1.0, min: 0.75, max: 1.4, step: 0.01, group: 'Head', subgroup: 'Skull' },
  headWidth: { value: 1.04, min: 0.8, max: 1.25, step: 0.01, group: 'Head', subgroup: 'Skull' },
  skullDepth: { value: 1.0, min: 0.75, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Skull', hint: 'front-to-back cranium length (higher = longer domestic/oriental skull)' },
  crownHeight: { value: 1.0, min: 0.7, max: 1.35, step: 0.025, group: 'Head', subgroup: 'Skull', hint: 'vertical height of the upper skull / cranium dome' },
  crownFlatness: { value: 0.35, min: 0.0, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Skull', hint: '0 = domed scalp, 1 = flat-topped Persian crown' },
  headRaise: { value: -0.7, min: -1.5, max: 1, step: 0.05, group: 'Head', subgroup: 'Skull', hint: '-1 = head held low against the chest, 1 = held high' },
  headRealism: { value: 0.35, min: 0, max: 1, step: 0.05, group: 'Head', subgroup: 'Skull', hint: 'adds forehead taper and chin recession to the anatomical skull shape' },
  foreheadBulge: { value: 0.8, min: 0, max: 1.8, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'adds anatomical fullness to the forehead above the brow ridges' },
  foreheadSlope: { value: 0.0, min: -0.6, max: 1.2, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: '0 = upright Persian forehead, positive = sloped-back feline forehead, negative = steep dome' },
  faceFlatness: { value: 1.0, min: 0, max: 1, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: '0 = rounded, 1 = Persian flat face' },
  facePlaneWidth: { value: 1.3, min: 0.7, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'widens the flattened facial area without widening the whole head' },
  facePlaneHeight: { value: 1.15, min: 0.7, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Forehead', hint: 'extends the flattened facial area from forehead toward chin' },
  noseBridge: { value: 1.4, min: 0, max: 3.0, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: 'projects the central bridge as a smooth continuation from forehead and brow to the nose stop' },
  noseBridgeWidth: { value: 1.0, min: 0.45, max: 2.2, step: 0.025, group: 'Head', subgroup: 'Forehead', hint: 'narrows or broadens the nasal bridge independently of its projection' },
  browProminence: { value: 1.0, min: 0, max: 2.0, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'projects the supraorbital brow ridge above each eye socket' },
  browWidth: { value: 1.0, min: 0.6, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'broadens or narrows each anatomical brow ridge' },
  browArch: { value: 0.2, min: -1, max: 1, step: 0.05, group: 'Head', subgroup: 'Eye Brows', hint: 'raises or lowers the center of each brow ridge relative to its ends' },
  browHeight: { value: 0, min: -0.6, max: 0.6, step: 0.025, group: 'Head', subgroup: 'Eye Brows', hint: 'moves both brow ridges up or down on the skull' },
  midfaceWidth: { value: 1.08, min: 0.8, max: 1.35, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'widens the cheek and eye band without widening the crown' },
  cheekboneHeight: { value: 0.0, min: -1.0, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'raises or lowers the zygomatic cheekbone arch beneath the outer eyes' },
  cheekboneProminence: { value: 0.0, min: -0.6, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Cheekbones', hint: 'projects the bony zygomatic arch outward and forward under the outer eye corners' },
  cheekSize: { value: 0.9, min: 0.5, max: 1.6, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls' },
  cheekSpread: { value: 1.05, min: 0.7, max: 1.5, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'moves the cheek pads farther apart without widening the skull' },
  cheekProjection: { value: 0.75, min: 0, max: 1.8, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'brings the cheek pads forward from inside the head' },
  cheekFullness: { value: 1.1, min: 0, max: 2, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'adds soft cheek volume directly to the face surface' },
  cheekRaise: { value: 0, min: -1, max: 1, step: 0.05, group: 'Head', subgroup: 'Cheeks & Jowls', hint: 'raises or lowers the padded cheeks and smile line' },
  jawWidth: { value: 1.08, min: 0.75, max: 1.4, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: 'widens or tapers the lower face independently of the skull' },
  jawDepth: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: 'front-to-back lower jaw projection under the muzzle and chin' },
  jawTaper: { value: 0.0, min: -0.6, max: 1.0, step: 0.025, group: 'Head', subgroup: 'Jaws', hint: '0 = neutral, positive = tapered wedge/V-shaped jaw, negative = broad square jaw' },
  // Eyes (Section 3/9)
  eyeSize: { value: 1.25, min: 0.7, max: 1.8, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeSpacing: { value: 0.98, min: 0.8, max: 1.3, step: 0.01, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeRaise: { value: 0.0, min: -1, max: 1, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe' },
  eyeBulge: { value: 0.65, min: 0.2, max: 1.4, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'how far the eyes stand out of the face' },
  eyeTilt: { value: 0.0, min: -1, max: 1, step: 0.05, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'tilts the outer eye corners up or down' },
  socketDepth: { value: 0.0, min: -0.6, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Placement & Globe', hint: 'recesses the eye socket deeper into the skull (+) or brings it shallower (-)' },
  eyeAspect: { value: 1.0, min: 0.65, max: 1.45, step: 0.05, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'below 1 = taller eye, above 1 = wider eye' },
  eyeUpperHeight: { value: 1.0, min: 0.55, max: 1.55, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'changes the height and curve of the upper half of each eye' },
  eyeLowerHeight: { value: 1.0, min: 0.55, max: 1.55, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'changes the height and curve of the lower half of each eye' },
  eyeLinerWeight: { value: 0.75, min: 0.4, max: 1.5, step: 0.05, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'thickness of the dark eye outline and upper lash' },
  innerCornerDrop: { value: 0.0, min: -0.5, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: 'pulls the inner eye corner downward into a feline slant' },
  outerCornerPinch: { value: 0.0, min: 0.0, max: 1.0, step: 0.025, group: 'Eyes', subgroup: 'Eye Aperture', hint: '0 = round eye, 1 = pinched almond outer corner' },
  irisSize: { value: 1.5, min: 0.6, max: 1.9, step: 0.05, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'the reference iris fills most of the eye' },
  pupilSize: { value: 0.85, min: 0.5, max: 1.5, step: 0.05, group: 'Eyes', subgroup: 'Iris & Pupil', hint: 'adjusts the dark pupil without changing the amber iris' },
  // Muzzle (Section 4/9: Nose, Muzzle & Mouth)
  muzzleType: {
    value: 'persian',
    options: { 'Persian (flat arched)': 'persian', 'Standard (most cats)': 'standard' },
    group: 'Muzzle',
    subgroup: 'Type & Overall',
    hint: 'switches between the flat arched Persian muzzle and a standard projecting feline muzzle, updating mapped sliders',
  },
  muzzleSize: { value: 0.95, min: 0.6, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall' },
  muzzleWidth: { value: 1.05, min: 0.6, max: 1.7, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'widens the paired muzzle puffs without lengthening the snout' },
  muzzleHeight: { value: 0.92, min: 0.45, max: 1.1, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'flattens or rounds the paired muzzle pads vertically' },
  muzzleSpread: { value: 1.0, min: 0.6, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'moves the paired muzzle puffs apart without changing their size' },
  muzzleProjection: { value: 1.1, min: 0.25, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Type & Overall', hint: 'controls how far the muzzle projects from the flat face' },
  noseStopDepth: { value: 0.35, min: -3.0, max: 3.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'negative = protrudes, positive = deepens the dip between the eyes and nose' },
  noseStopWidth: { value: 1.0, min: 0.45, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'widens or narrows the stop across the face' },
  noseStopHeight: { value: 1.0, min: 0.5, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'controls how vertically broad or tight the nose stop is' },
  noseStopRaise: { value: 0.0, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'moves the nose stop vertically up or down between the eyes' },
  noseBridgeSlope: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', hint: 'negative = dished/concave bridge, positive = straight/Roman bridge' },
  snoutLength: { value: 1.15, min: 0.2, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'projects the feline snout and nasal dorsum forward from the face' },
  snoutWidth: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'widens or narrows the forward snout bridge' },
  snoutSlope: { value: 0.55, min: -0.5, max: 1.5, step: 0.025, group: 'Muzzle', subgroup: 'Break & Bridge', muzzleTypes: ['standard'], hint: 'slopes the snout down from the bridge toward the nose tip' },
  noseSize: { value: 0.95, min: 0.6, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather' },
  noseWidth: { value: 1.45, min: 0.6, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'widens the small Persian nose without making it taller' },
  noseHeight: { value: 1.2, min: 0.6, max: 1.7, step: 0.025, group: 'Muzzle', subgroup: 'Nose Leather', muzzleTypes: ['standard'], hint: 'makes the nose leather taller and more triangular' },
  noseRaise: { value: 0.1, min: -1, max: 1, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'raises or lowers the nose on the face' },
  noseProjection: { value: 0.75, min: 0.2, max: 1.8, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'sets the nose forward or back relative to the face plane' },
  noseTilt: { value: 0.0, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'tilts the nose tip upward (+) or downward (-)' },
  nostrilDefinition: { value: 0.0, min: 0.0, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Nose Leather', hint: 'adds subtle dark nostril slits on the nose leather (0 = hidden)' },
  whiskerPinchDepth: { value: 0.0, min: -0.4, max: 1.2, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', hint: 'carves the whisker break indentation between cheekbones and whisker pads' },
  whiskerPinchHeight: { value: 0.0, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', hint: 'raises or lowers the whisker break indentation' },
  muzzleUpperWidth: { value: 0.85, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'widens or narrows the upper half of both muzzle pads' },
  muzzleLowerWidth: { value: 1.2, min: 0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'widens or narrows the lower half of both muzzle pads' },
  muzzleUpperProjection: { value: 0.95, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'projects or recesses the upper half of both muzzle pads' },
  muzzleLowerProjection: { value: 1.05, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'projects or recesses the lower half of both muzzle pads' },
  muzzlePadSplay: { value: 1.0, min: 0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'angles the Persian muzzle pads outward in an inverted-V flanking the nose' },
  muzzlePadTaper: { value: 1.0, min: 0, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'narrows the top of each pad beside the nose and widens the lower outer corner' },
  muzzleStopBlend: { value: 1.0, min: 0.0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'blends the upper center of the Persian muzzle smoothly into the nose stop' },
  muzzleEyeContour: { value: 1.0, min: 0.0, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['persian'], hint: 'curves the upper-outer Persian muzzle contour to follow the lower eye rims' },
  padRoundness: { value: 1.1, min: 0.4, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Whisker Break & Pads', muzzleTypes: ['standard'], hint: 'plumps the horizontal round whisker pads beneath the nose' },
  mouthWidth: { value: 1.05, min: 0.6, max: 1.5, step: 0.05, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth' },
  muzzleArchHeight: { value: 1.0, min: 0, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'raises the central inverted-V mouth arch toward the nose' },
  muzzleCornerDroop: { value: 0.45, min: -0.5, max: 1.5, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'sweeps the outer mouth corners downward along the splayed pads' },
  mouthSmile: { value: 1.05, min: -0.5, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['standard'], hint: 'curves the outer corners of the :3 mouth upward around the whisker pads' },
  philtrumLength: { value: 0.75, min: 0.2, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['standard'], hint: 'vertical distance between the nose tip and the center of the :3 mouth' },
  lowerMouthWidth: { value: 1.0, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'widens or narrows the lower mouth inside the inverted-V arch' },
  lowerMouthHeight: { value: 1.0, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'adjusts the vertical height of the lower mouth' },
  lowerMouthProjection: { value: 1.0, min: 0.3, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'projects or recesses the lower mouth relative to the upper lip and chin' },
  lowerMouthRaise: { value: 0.0, min: -1.0, max: 1.0, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'moves the lower mouth up into the inverted-V notch or down toward the chin' },
  lowerMouthFullness: { value: 1.0, min: 0.0, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Mouth & Lower Mouth', muzzleTypes: ['persian'], hint: 'rounds out the soft rosy lower mouth cushion (0 hides it)' },
  chinWidth: { value: 0.95, min: 0.5, max: 2.2, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'widens or narrows the lower chin beneath the mouth' },
  chinHeight: { value: 0.85, min: 0.5, max: 1.6, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'adjusts the vertical fullness of the chin' },
  chinProjection: { value: 0.9, min: 0.4, max: 2.0, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'projects or tucks the chin forward under the lower lip' },
  chinRaise: { value: 0.0, min: -0.8, max: 0.8, step: 0.025, group: 'Muzzle', subgroup: 'Chin', hint: 'moves the chin vertically closer to or farther below the mouth' },
  whiskerLength: { value: 1.0, min: 0, max: 1.6, step: 0.05, group: 'Muzzle', subgroup: 'Whiskers' },
  whiskerSpots: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Muzzle', subgroup: 'Whiskers', hint: 'size of the subtle whisker follicles on each muzzle pad; 0 hides them' },
  whiskerDroop: { value: 0.0, min: -0.8, max: 1.2, step: 0.025, group: 'Muzzle', subgroup: 'Whiskers', hint: 'droops whiskers downward (+) or perks them upward (-)' },
  whiskerSpread: { value: 1.0, min: 0.4, max: 1.8, step: 0.025, group: 'Muzzle', subgroup: 'Whiskers', hint: 'vertical fan spread between whisker rows' },
  // Ears (Section 2/9)
  earSize: { value: 0.95, min: 0.6, max: 1.8, step: 0.05, group: 'Ears', subgroup: 'Placement' },
  earSpacing: { value: 1.0, min: 0.75, max: 1.2, step: 0.01, group: 'Ears', subgroup: 'Placement' },
  earRaise: { value: 0.0, min: -1, max: 1, step: 0.05, group: 'Ears', subgroup: 'Placement' },
  earTilt: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Ears', subgroup: 'Placement', hint: '0 = upright, 2 = splayed out' },
  earForwardTilt: { value: 0.0, min: -0.8, max: 1.0, step: 0.025, group: 'Ears', subgroup: 'Placement', hint: 'pitches the ears forward (+) or pins them back (-)' },
  earRoundness: { value: 1.2, min: 0, max: 1.5, step: 0.05, group: 'Ears', subgroup: 'Pinna', hint: '0 = pointed, 1.5 = very round' },
  earWidth: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'widens or narrows the ear base' },
  earCupDepth: { value: 1.0, min: 0.4, max: 1.8, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'deepens or flattens the inner ear cup hollow' },
  earTipCurve: { value: 0.0, min: -0.4, max: 1.2, step: 0.025, group: 'Ears', subgroup: 'Pinna', hint: 'curls or folds the ear tip forward (+) or slightly back (-)' },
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
  legLength: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Legs', subgroup: 'Overall', hint: 'shortens or lengthens the anatomical legs independently of body height' },
  legThickness: { value: 1.0, min: 0.7, max: 1.4, step: 0.05, group: 'Legs', subgroup: 'Overall' },
  pawSize: { value: 1.0, min: 0.7, max: 1.5, step: 0.05, group: 'Legs', subgroup: 'Overall' },
  frontLegLength: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'scales front leg length independently' },
  frontLegThickness: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'scales front leg thickness independently' },
  frontStanceWidth: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'widens or narrows the front leg stance' },
  elbowTuck: { value: 0.0, min: -0.6, max: 1.0, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'bends the front elbow backward under the chest' },
  pasternLength: { value: 1.0, min: 0.5, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'adjusts the metacarpus / wrist segment length' },
  pasternAngle: { value: 0.0, min: -0.5, max: 1.0, step: 0.025, group: 'Legs', subgroup: 'Front Legs', hint: 'slopes the metacarpus / pastern forward into the paw' },
  frontPawWidth: { value: 1.0, min: 0.7, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Front Feet', hint: 'widens or narrows the front paws' },
  frontPawLength: { value: 1.0, min: 0.7, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Front Feet', hint: 'lengthens or shortens the front paws' },
  toeDefinition: { value: 1.0, min: 0.0, max: 2.0, step: 0.05, group: 'Legs', subgroup: 'Front Feet', hint: 'visibility/thickness of toe divider lines (0 hides them)' },
  clawExtend: { value: 0.0, min: 0.0, max: 1.0, step: 0.05, group: 'Legs', subgroup: 'Front Feet', hint: 'extends subtle curved front claws (0 = retracted)' },
  hindLegLength: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'scales hind leg length independently' },
  hindLegThickness: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'scales hind leg thickness independently' },
  hindStanceWidth: { value: 1.0, min: 0.6, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'widens or narrows the hind leg stance' },
  thighWidth: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'widens or slims the upper thigh' },
  thighDepth: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'front-to-back muscular depth of the upper thigh' },
  kneeForward: { value: 0.0, min: -0.5, max: 1.2, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'pushes the knee / patella forward' },
  hockHeight: { value: 1.0, min: 0.5, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'raises or lowers the ankle / hock joint' },
  hockAngle: { value: 0.0, min: -0.4, max: 1.2, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'angles the ankle / hock backward' },
  hindFootLength: { value: 1.0, min: 0.7, max: 1.6, step: 0.025, group: 'Legs', subgroup: 'Hind Legs', hint: 'lengthens the plantar / hind foot' },
  hindPawWidth: { value: 1.0, min: 0.7, max: 1.5, step: 0.025, group: 'Legs', subgroup: 'Hind Feet', hint: 'widens or narrows the hind paws' },
  pawPadDepth: { value: 0.0, min: 0.0, max: 1.5, step: 0.05, group: 'Legs', subgroup: 'Hind Feet', hint: 'adds subtle dark paw pad cushions under the feet (0 = hidden)' },
  // Fur (Section 9/9: Coat / Fur Derivatives)
  fluff: { value: 0.9, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: 'depth of the fur clumps' },
  wisps: { value: 0.1, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat', hint: '0 = smooth coat, 1 = layered fur locks, 2 = dense fur locks' },
  seed: { value: 18, min: 0, max: 99, step: 1, group: 'Fur', subgroup: 'Overall Coat', hint: 'varies the fur clump pattern' },
  tailFluff: { value: 1.0, min: 0, max: 2, step: 0.05, group: 'Fur', subgroup: 'Overall Coat' },
  ruffSize: { value: 1.05, min: 0.6, max: 1.4, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'how far the chest coat puffs forward' },
  ruffDrop: { value: 1.0, min: 0.6, max: 1.6, step: 0.025, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'vertical length/drop of the chest ruff bib' },
  cheekRuff: { value: 1.0, min: 0.0, max: 2.0, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'scales the cheek frame fur locks (0 hides them)' },
  thighFluff: { value: 0.0, min: 0.0, max: 1.8, step: 0.05, group: 'Fur', subgroup: 'Ruff & Breeching', hint: 'adds soft rear-thigh breeching fur locks (0 = none)' },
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
  noseColour: '#e39aa2',
  irisColour: '#956e38',
  whiskerColour: '#ece6df',
};

export const DEFAULTS = {
  ...Object.fromEntries(Object.entries(MORPHS).map(([k, m]) => [k, m.value])),
  ...COLOUR_DEFAULTS,
};

export const MUZZLE_PRESETS = {
  persian: {
    muzzleSize: 0.95,
    muzzleWidth: 1.05,
    muzzleHeight: 0.92,
    muzzleUpperWidth: 0.85,
    muzzleLowerWidth: 1.2,
    muzzleUpperProjection: 0.95,
    muzzleLowerProjection: 1.05,
    muzzleSpread: 1.0,
    muzzleProjection: 1.1,
    muzzlePadSplay: 1.0,
    muzzlePadTaper: 1.0,
    muzzleArchHeight: 1.0,
    muzzleCornerDroop: 0.45,
    muzzleStopBlend: 1.0,
    muzzleEyeContour: 1.0,
    noseStopDepth: 0.35,
    noseStopWidth: 1.0,
    noseStopHeight: 1.0,
    noseSize: 0.95,
    noseWidth: 1.45,
    noseRaise: 0.1,
    noseProjection: 0.75,
    mouthWidth: 1.05,
    lowerMouthWidth: 1.0,
    lowerMouthHeight: 1.0,
    lowerMouthProjection: 1.0,
    lowerMouthRaise: 0.0,
    lowerMouthFullness: 1.0,
    chinWidth: 0.95,
    chinHeight: 0.85,
    chinProjection: 0.9,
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
  iris: 0x956e38,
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

// 0..1 "lock of fur" pattern. Noise is stretched vertically so clumps read as
// hanging locks, and the ridge is softened so they look soft rather than rocky.
function tuft(p, seed, freq) {
  const n = fbm(p.x * freq, p.y * freq * 0.22, p.z * freq, seed); // long vertical streaks = combed strands
  const r = 1 - (n * 2 - 1) * (n * 2 - 1); // rounded crest, no sharp crease
  return r * r;
}

// ---------------------------------------------------------------- fur shapes

const GRAVITY = new THREE.Vector3(0, -1, -0.35).normalize();
const GROUND = 0.004;

// Push a point out along its normal into fur clumps that droop with gravity.
function displaceFur(p, n, amp, seed, freq, flowDir = GRAVITY) {
  if (amp <= 0) return;
  const t = tuft(p, seed, freq);
  const flow = flowDir.clone().addScaledVector(n, -flowDir.dot(n));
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

// Ellipsoid with fur clumps. `shape(unit)` may reshape the unit-sphere point first;
// `ampAt(unit, normal)` scales fur depth across the surface (e.g. short fur on the face).
function furBlob(spec) {
  const segments = spec.segments ?? [96, 72];
  const g = new THREE.SphereGeometry(1, segments[0], segments[1]);
  const pos = g.attributes.position;
  const u = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    u.fromBufferAttribute(pos, i);
    blobPoint(spec, u, p, n);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  return finishGeometry(g);
}

// Surface point and normal of a fur blob for a unit-sphere direction.
// Returns the fur depth used there (0 where ampAt switches fur off).
function blobPoint({ center, radii, amp, freq, seed, shape, ampAt }, unit, outP, outN) {
  const u = unit.clone();
  if (shape) shape(u);
  outN.set(u.x / radii.x, u.y / radii.y, u.z / radii.z).normalize();
  outP.copy(u).multiply(radii).add(center);
  const a = amp * (ampAt ? ampAt(u, outN) : 1);
  displaceFur(outP, outN, a, seed, freq);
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
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0);
  const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), c = new THREE.Vector3();
  const centre = (s, root, d, length, sweep, droop) => c.copy(root)
    .addScaledVector(d, length * s)
    .addScaledVector(GRAVITY, length * droop * s * s)
    .addScaledVector(t1, length * sweep * s * s);
  for (const { root, dir, normal, length, radius, sweep = 0, soft = false, droop = LOCK_DROOP } of locks) {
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
      }
    }
    centre(soft ? 0.93 : 1, root, d, length, sweep, droop); // soft locks end blunt
    const tip = positions.length / 3;
    positions.push(c.x, Math.max(c.y, GROUND), c.z);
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
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Scatter strands over a fur blob (same spec as furBlob). Strands lie close to
// the surface and sweep down with gravity. They only grow where fur depth is at
// least `minAmp` of the blob's amp, so short-furred areas such as the face stay clean.
function blobLocks(spec, { count, length, radius, minAmp = 0.35, minY = 0.06, skip, soft, lie = 0.32 }) {
  const rand = rng(spec.seed * 9973 + count);
  const locks = [];
  const u = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let tries = 0; locks.length < count && tries < count * 8; tries++) {
    const z = rand() * 2 - 1, phi = rand() * Math.PI * 2, rr = Math.sqrt(1 - z * z);
    u.set(rr * Math.cos(phi), rr * Math.sin(phi), z);
    const a = blobPoint(spec, u, p, n);
    const weight = spec.amp > 0 ? a / spec.amp : 0;
    if (weight < minAmp || p.y < minY || n.y < -0.55 || (skip && skip(u, n, p))) continue;
    const flow = GRAVITY.clone().addScaledVector(n, -GRAVITY.dot(n)).normalize();
    const isSoft = typeof soft === 'function' ? soft(p, n) : !!soft;
    const standOff = isSoft ? 0.08 : lie;
    locks.push({
      root: p.clone().addScaledVector(n, -radius * 0.5),
      dir: n.clone().multiplyScalar(standOff).addScaledVector(flow, 1 - standOff),
      normal: n.clone(),
      length: length * (0.65 + 0.7 * rand()) * Math.min(1, weight),
      radius: radius * (0.6 + 0.7 * rand()) * (isSoft ? 1.05 : 1), // varied widths read as fur, not feathers
      // soft locks curl gently in toward the chest's centre line, so they overlap like a bib
      sweep: isSoft ? -Math.sign(p.x) * (0.15 + 0.2 * rand()) : (rand() - 0.5) * 0.7,
      soft: isSoft,
      droop: isSoft ? 0.3 : LOCK_DROOP,
    });
  }
  return lockGeometry(locks);
}

// Layered strands along a tube that sweep toward the tip and past it, so the
// tail reads as a feathery plume rather than a furry tube.
function tubeLocks({ curve, radiusAt, seed }, { count, length, radius, from = 0.0, to = 0.96 }) {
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
    });
  }
  return lockGeometry(locks);
}

// Tube with varying radius along a curve, with fur clumps that flare toward the tip.
function furTube({ curve, radiusAt, amp, freq, seed, tubular = 140, radial = 56 }) {
  const frames = curve.computeFrenetFrames(tubular, false);
  const positions = [];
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
    for (let j = 0; j < radial; j++) {
      const a = ring * radial + j, b = ring * radial + ((j + 1) % radial);
      if (flip) indices.push(centre, b, a);
      else indices.push(centre, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- textures

function irisTexture(size = 1, pupilSize = 1, colour = '#6b4529') {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const ctx = c.getContext('2d');
  // Row 0 is the sphere pole, which we point forward: pupil, iris, rim, sclera.
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  // (v measured from the pole: 0.5 is the eye's equator). Keep pupil and
  // iris radii independent; scaling every stop together made the dark pupil
  // swallow nearly all of the amber at the reference eye size.
  const k = (v) => Math.min(0.46, v * size);
  const iris = new THREE.Color(colour);
  const irisDark = iris.clone().multiplyScalar(0.6);
  grad.addColorStop(0.0, '#120c09');
  grad.addColorStop(Math.min(k(0.11), 0.09 * pupilSize), '#1d130d');
  grad.addColorStop(k(0.13), '#' + irisDark.getHexString());
  grad.addColorStop(k(0.19), '#' + iris.getHexString());
  grad.addColorStop(k(0.205), '#1d130d');
  grad.addColorStop(k(0.225), '#fcfaf6'); // clean white sclera, as in the reference
  grad.addColorStop(0.45, '#f3efe8');
  grad.addColorStop(1.0, '#e6dfd4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  root.name = 'PersianBase';

  const furMat = material('fur', new THREE.Color(P.furColour));
  const innerEarMat = material('inner_ear', new THREE.Color(P.innerEarColour));
  const noseMat = material('nose', new THREE.Color(P.noseColour));
  const lineMat = material('line', COLOURS.line);
  const eyeMat = material('eye', 0xffffff, { map: irisTexture(P.irisSize, P.pupilSize, P.irisColour), roughness: 0.35 });
  const highlightMat = new THREE.MeshBasicMaterial({ name: 'eye_highlight', color: COLOURS.highlight });

  // Wispy locks on a fur part, merged into one mesh named <part>_Locks.
  const addLocks = (name, geometry) => {
    if (P.wisps > 0) root.add(mesh(`${name}_Locks`, geometry, furMat));
  };
  const wisps = (n) => Math.round(n * P.wisps);

  // Realism morph: 0 = round cartoon ball, 1 = semi-realistic side profile
  // (longer, lower barrel with a level back, more leg showing, head carried
  // forward, tail leaning back from the rump).
  const real = P.bodyRealism;
  const gauss = (v, w) => Math.exp(-((v / w) ** 2));

  // Everything above the legs is raised by `lift` so the legs show.
  const lift = 0.03 * P.legLength * Math.max(P.frontLegLength, P.hindLegLength) * (1 + 0.45 * real);
  // Taller bodies grow upward from the ground; the head and tail ride along.
  const bh = P.bodyHeight;
  const rise = (bh - 1) * 0.118;
  const bodyR = new THREE.Vector3(
    0.13 * P.bodyWidth * (1 + 0.04 * real),
    0.118 * bh * (1 - 0.06 * real),
    0.14 * P.bodyLength * (1 + 0.22 * real),
  );
  const bodyC = new THREE.Vector3(0, 0.007 + bodyR.y + lift, -0.03 - 0.035 * real);

  // --- body: a front-heavy egg; its fur skirt hangs just above the paws
  const cartoon = 1 - 0.7 * real; // egg and pear shaping fade out as realism rises
  const bodySpec = {
    center: bodyC,
    radii: bodyR,
    amp: 0.024 * P.fluff, freq: 26, seed,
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
      }
    },
  };
  root.add(mesh('Body', furBlob(bodySpec), furMat));
  addLocks('Body', blobLocks(bodySpec, {
    count: wisps(150), length: 0.024 * P.fluff, radius: 0.0052, minY: lift + 0.05,
    soft: true,
    skip: (u, n, p) => n.y > 0.35 || (p.z > 0.1 && n.y > -0.1),
  }));

  // --- chest ruff: puffed forward under the chin and filling the neck, so the
  // head flows straight into the body with no neck line
  const ruffSpec = {
    center: new THREE.Vector3(0, 0.018 + 0.108 * bh + lift - 0.025 * bh * (P.ruffDrop - 1), 0.06),
    radii: new THREE.Vector3(0.13 * P.bodyWidth, 0.108 * bh * (1 - 0.06 * real) * P.ruffDrop, 0.092 * P.ruffSize),
    amp: 0.034 * P.fluff, freq: 22, seed: seed + 11,
  };
  root.add(mesh('Ruff', furBlob(ruffSpec), furMat));
  addLocks('Ruff', blobLocks(ruffSpec, {
    count: wisps(230), length: 0.028 * P.fluff, radius: 0.0058, soft: true,
    skip: (u, n, p) => p.y > 0.19 + lift + rise && n.z > 0.3, // keep the chin and muzzle clear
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
  const isStandardMuzzle = P.muzzleType === 'standard';
  const faceBumps = (ux, uy) => {
    const browX = Math.abs(ux);
    const browSpan = 0.18 * P.browWidth;
    const browCenterY = 0.4 + 0.16 * P.browHeight + 0.045 * P.browArch * gauss(browX - 0.36, browSpan);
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
    + 0.085 * P.browProminence * gauss(browX - 0.36, browSpan) * gauss(uy - browCenterY, 0.13) // anatomical brow ridge above each socket
    + 0.065 * P.foreheadBulge * gauss(ux, 0.72) * gauss(uy - 0.58, 0.32) // upper forehead bone volume
    - 0.14 * P.foreheadSlope * gauss(ux, 0.52) * gauss(uy - 0.62, 0.28) // upright vs sloped forehead
    + 0.1 * P.noseBridge * (1 + 0.35 * P.noseBridgeSlope * THREE.MathUtils.clamp((0.28 - uy) / 0.4, -0.5, 1)) * gauss(ux, 0.16 * P.noseBridgeWidth) * gauss(uy - 0.18, 0.3) // central nasal bridge blends the glabella through the stop into the nose
    + 0.075 * P.cheekboneProminence * gauss(Math.abs(ux) - 0.64, 0.18) * gauss(uy + 0.15 - 0.14 * P.cheekboneHeight, 0.15) // zygomatic cheekbone projection
    - 0.075 * P.whiskerPinchDepth * gauss(Math.abs(ux) - 0.34, 0.14) * gauss(uy + 0.18 - 0.14 * P.whiskerPinchHeight, 0.15) // whisker break pinch between cheekbones and muzzle pads
    + 0.08 * P.cheekFullness * gauss(Math.abs(ux) - 0.48 * P.cheekSpread, 0.27 * P.cheekSize) * gauss(uy + 0.25 - 0.1 * P.cheekRaise, 0.28 * P.cheekSize) // padded cheeks belong to the face, not just overlapping blobs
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
  const eyeR = 0.022 * P.eyeSize * fs;
  const eyeAspect = Math.max(0.2, P.eyeAspect);
  const eyeWidth = Math.sqrt(eyeAspect);
  const eyeHeight = 1 / eyeWidth;
  const sink = THREE.MathUtils.clamp(1 - 0.65 * P.eyeBulge, 0.05, 0.9); // larger eyeBulge values move the eyeball farther out of its socket
  const eyeLayout = [-1, 1].map((side) => {
    const y = hy + (0.006 + 0.015 * P.eyeRaise) * fs;
    const rawX = side * (0.03 + 0.008 * P.eyeSize) * fs * fw * P.eyeSpacing;
    const x = rawX * faceWidthAt((y - hy) / head.r.y);
    return {
      side, x, y,
      rx: eyeR * eyeWidth,
      ryUpper: eyeR * eyeHeight * P.eyeUpperHeight,
      ryLower: eyeR * eyeHeight * P.eyeLowerHeight,
      angle: side * P.eyeTilt * 0.16,
      z: faceZBase(x, y) - eyeR * sink - 0.012 * fs * P.socketDepth,
    };
  });
  const eyeApertureD = (e, localX, localY) => {
    const outFrac = THREE.MathUtils.clamp((localX * e.side) / e.rx, 0, 1);
    const inFrac = THREE.MathUtils.clamp((-localX * e.side) / e.rx, 0, 1);
    const adjY = localY + 0.006 * fs * P.innerCornerDrop * (inFrac * inFrac);
    const pinch = 1 - 0.42 * P.outerCornerPinch * (outFrac * outFrac);
    const eyeRy = (adjY >= 0 ? e.ryUpper : e.ryLower) * Math.max(0.35, pinch);
    return Math.hypot(localX / e.rx, adjY / eyeRy);
  };
  // Eye sockets: around each eye, lift the face up to the height where it would
  // meet the eyeball at the same radius all the way round. Without this the
  // rounded head falls away above the eyes and exposes their tops.
  const openRho = Math.sqrt(1 - sink * sink); // fraction of eyeR where the eye meets a flat face
  const socketZ = (x, y, z) => {
    let out = z;
    for (const e of eyeLayout) {
      const dx = x - e.x, dy = y - e.y;
      const localX = Math.cos(e.angle) * dx + Math.sin(e.angle) * dy;
      const localY = -Math.sin(e.angle) * dx + Math.cos(e.angle) * dy;
      const d = eyeApertureD(e, localX, localY);
      const f = 1 - THREE.MathUtils.smoothstep(d, 1.05, 1.95);
      if (f <= 0) continue;
      const target = e.z + eyeR * sink; // same height as the face at the eye's centre
      // raise the face where it falls away and lower it where the muzzle or
      // cheeks would cover the eye, so the opening is a clean circle
      const shaped = z + f * (target - z);
      out = out === z ? shaped : Math.max(out, shaped);
    }
    return out;
  };
  const headSpec = {
    center: head.c, radii: head.r,
    amp: 0.014 * P.fluff, freq: 30, seed: seed + 23,
    shape: (u) => {
      const front = u.z > 0;
      const ux = u.x, uy = u.y, uz = u.z;
      const width = faceWidthAt(uy);
      u.z = faceSurfaceZ(ux, uy, uz);
      if (front) {
        const z = head.c.z + u.z * head.r.z;
        const x = head.c.x + ux * width * head.r.x;
        u.z = (socketZ(x, head.c.y + uy * head.r.y, z) - head.c.z) / head.r.z;
      }
      u.x = ux * width;
      if (u.y > 0) u.y *= crownScaleAt(u.y);
    },
    // short fur on the face, fluffier toward the sides and back
    ampAt: (u) => (1 - 0.9 * THREE.MathUtils.smoothstep(u.z, 0.2, 0.75) * (1 - Math.abs(u.x)))
      * (1 - 0.65 * THREE.MathUtils.smoothstep(u.y, 0.25, 0.85)), // smooth, round crown
  };
  root.add(mesh('Head', furBlob(headSpec), furMat));

  // --- neck and chin fill: fur that bridges head and body, so there is no
  // crease behind the head or under the chin and the head flows into the body
  const neckSpec = {
    center: new THREE.Vector3(0, hy - 0.035 * fs - neckExtY * 0.45, head.c.z - 0.07 * fs - neckExtZ * 0.45),
    radii: new THREE.Vector3(0.108 * P.bodyWidth * fw * P.neckThickness, 0.088 * fs * (0.5 + 0.5 * P.neckLength), 0.1 * fs * P.neckThickness),
    amp: 0.02 * P.fluff, freq: 26, seed: seed + 61,
  };
  root.add(mesh('Neck', furBlob(neckSpec), furMat));
  addLocks('Neck', blobLocks(neckSpec, {
    count: wisps(90), length: 0.022 * P.fluff, radius: 0.0046,
    minAmp: 0.25, minY: lift + 0.05, soft: true,
    // Keep the fur clean where the neck disappears under the jaw, then let
    // the bib strands flow down into the chest ruff.
    skip: (u, n, p) => u.y > 0.5 || (u.z > 0.55 && p.y > hy - 0.055 * fs),
  }));
  root.add(mesh('ChinFill', furBlob({
    center: new THREE.Vector3(0, hy - 0.092 * fs, head.c.z - 0.02 * fs + 0.015 * fs * (P.jawDepth - 1)), // tucked under the face, behind the mouth
    radii: new THREE.Vector3(0.09 * P.bodyWidth * fw, 0.05 * fs, 0.062 * fs),
    amp: 0.018 * P.fluff, freq: 28, seed: seed + 67,
    segments: [64, 48],
  }), furMat));
  addLocks('Head', blobLocks(headSpec, {
    count: wisps(100), length: 0.017 * P.fluff, radius: 0.004, minAmp: 0.3, soft: true,
    // tufts around the crown edge, cheeks and back of the head; the top centre,
    // the face and the ears stay clear
    skip: (u) => (u.y > 0.6 && Math.abs(u.x) < 0.45)
      || (u.y > 0.35 && Math.abs(u.x) > 0.3 && Math.abs(u.x) < 0.8 && u.z > -0.3),
  }));

  // z of the flattened face surface at a given x, y (metres).
  const faceZ = (x, y) => socketZ(x, y, faceZBaseInner(x, y));
  const faceZBaseInner = (x, y) => {
    const { ux, uy, uz } = faceCoordinates(x, y);
    return head.c.z + faceSurfaceZ(ux, uy, uz) * head.r.z;
  };

  // --- cheek puffs at the sides of the face
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'Cheek_R' : 'Cheek_L';
    const cheekY = hy - 0.026 * fs + 0.01 * fs * P.cheekRaise;
    const cheekX = side * 0.07 * fs * fw * P.cheekSpread
      * faceWidthAt((cheekY - hy) / head.r.y);
    const cheekSpec = {
      center: new THREE.Vector3(
        cheekX,
        cheekY,
        head.c.z - 0.004 * fs + 0.035 * fs * P.cheekProjection,
      ),
      radii: new THREE.Vector3(0.044, 0.04, 0.036).multiplyScalar(fs * P.cheekSize),
      amp: 0.02 * P.fluff, freq: 34, seed: seed + 31 + side,
      segments: [64, 48],
    };
    root.add(mesh(name, furBlob(cheekSpec), furMat));
    // wisps fan out sideways and down from the cheeks, never across the face
    addLocks(name, blobLocks(cheekSpec, {
      count: wisps(60), length: 0.018 * P.fluff, radius: 0.0045,
      soft: true,
      skip: (u, n) => n.z > 0.45 || n.x * side < 0.1,
    }));
  }

  // --- ears: small, rounded triangles, set wide, pink inside facing forward
  const earTaper = 0.75 - 0.13 * P.earRoundness; // how much the ear narrows toward its tip
  const earShape = (w, h, d, isInner = false) => {
    const g = new THREE.SphereGeometry(1, 32, 24);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const t = (y + 1) / 2; // 0 at the base, 1 at the tip
      // rounded tip: narrows more slowly, then closes over
      const narrow = THREE.MathUtils.lerp(t, t * t, Math.min(1, P.earRoundness)); // round tips narrow late
      const ex = x * w * (1 - earTaper * narrow);
      let ey = (y + 1) * 0.5 * h;
      let ez = z * d * (1 - 0.5 * t);
      if (!isInner && z > 0 && t > 0.12 && t < 0.88) {
        const cupWeight = (1 - Math.min(1, x * x)) * Math.sin(Math.PI * (t - 0.12) / 0.76);
        ez -= 0.28 * (P.earCupDepth - 1) * d * cupWeight;
      }
      if (t > 0.45) {
        const tipT = ((t - 0.45) / 0.55) ** 2;
        ez += 0.42 * P.earTipCurve * h * tipT;
        ey -= 0.22 * Math.max(0, P.earTipCurve) * h * tipT;
      }
      pos.setXYZ(i, ex, ey, ez);
    }
    g.computeVertexNormals();
    return g;
  };
  for (const side of [-1, 1]) {
    const s = P.earSize * fs;
    const hOuter = 0.047 * s;
    const ear = new THREE.Group();
    ear.name = side < 0 ? 'Ear_R' : 'Ear_L';
    ear.add(mesh(ear.name + '_Outer', earShape(0.029 * s * P.earWidth, hOuter, 0.01 * s, false), furMat));
    const inner = earShape(0.021 * s * P.earWidth, 0.037 * s, 0.004 * s, true);
    inner.translate(0, 0.003 * s, (0.0068 - 0.0018 * (P.earCupDepth - 1)) * s);
    ear.add(mesh(ear.name + '_Inner', inner, innerEarMat));
    // soft white tufts sprouting from inside the ear
    if (P.earTuftLength > 0) {
      const tufts = [-0.6, -0.2, 0.2, 0.6].map((k, i) => ({
        root: new THREE.Vector3(k * 0.009 * s * P.earWidth, 0.003 * s, 0.007 * s),
        dir: new THREE.Vector3(k * 0.5 + side * 0.25, 1, 0.55),
        normal: new THREE.Vector3(0, 0, 1),
        length: (0.028 + 0.006 * (i % 2)) * s * P.earTuftLength,
        radius: 0.0045 * s,
      }));
      ear.add(mesh(ear.name + '_Tufts', lockGeometry(tufts), furMat));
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
        });
      }
      ear.add(mesh(ear.name + '_LynxTufts', lockGeometry(lynx), furMat));
    }
    ear.position.set(
      side * 0.076 * fs * fw * P.earSpacing,
      hy + (0.054 * (crownScaleAt(0.54) / 0.97) + 0.015 * P.earRaise) * fs,
      head.c.z - 0.004 * fs,
    );
    ear.rotation.set(-0.15 + 0.55 * P.earForwardTilt, side * 0.3, -side * 0.45 * P.earTilt);
    root.add(ear);
  }

  // --- eyes: big, round and bulging, no lids (as in the concept and the Meshy
  // reference). The ball turns with gaze; the glints stay put so they keep
  // catching the light. Gaze is the first facial control a rig will drive.
  for (const side of [-1, 1]) {
    const eyeSpec = eyeLayout[side < 0 ? 0 : 1];
    const { x, y, z: eyeZ, angle } = eyeSpec;
    const eye = new THREE.Group();
    eye.name = side < 0 ? 'Eye_R' : 'Eye_L';
    // set back into the face so only a shallow cap shows, even from the side
    eye.position.set(x, y, eyeZ);
    eye.rotation.z = angle;

    const ballGeo = new THREE.SphereGeometry(eyeR, 48, 32);
    ballGeo.scale(eyeWidth, 1, eyeHeight);
    ballGeo.rotateX(Math.PI / 2); // put the texture's pole (pupil) on +Z
    const ballPos = ballGeo.attributes.position;
    for (let i = 0; i < ballPos.count; i++) {
      const px = ballPos.getX(i);
      const py = ballPos.getY(i);
      const outFrac = THREE.MathUtils.clamp((px * side) / eyeSpec.rx, 0, 1);
      const inFrac = THREE.MathUtils.clamp((-px * side) / eyeSpec.rx, 0, 1);
      const pinch = Math.max(0.35, 1 - 0.42 * P.outerCornerPinch * (outFrac * outFrac));
      const drop = -0.006 * fs * P.innerCornerDrop * (inFrac * inFrac);
      ballPos.setY(i, py * (py >= 0 ? P.eyeUpperHeight : P.eyeLowerHeight) * pinch + drop);
    }
    ballGeo.computeVertexNormals();
    const ball = mesh(eye.name + '_Ball', ballGeo, eyeMat);
    ball.rotation.set(-P.gazeY, P.gazeX + side * P.eyeSplay, 0);
    eye.add(ball);

    // a big glint up-right and a small one down-left make the eye look wet and alive
    const glint = new THREE.SphereGeometry(eyeR * 0.14, 16, 12);
    glint.scale(eyeWidth, eyeHeight, 0.5);
    glint.translate(eyeR * 0.3 * eyeWidth, eyeR * 0.38 * eyeHeight * P.eyeUpperHeight, eyeR * 0.92);
    const glint2 = new THREE.SphereGeometry(eyeR * 0.065, 12, 8);
    glint2.scale(eyeWidth, eyeHeight, 0.5);
    glint2.translate(-eyeR * 0.28 * eyeWidth, -eyeR * 0.3 * eyeHeight * P.eyeLowerHeight, eyeR * 0.95);
    eye.add(mesh(eye.name + '_Glint', mergeGeometries([glint, glint2]), highlightMat));

    root.add(eye);

    // Dark outline where the eye meets the face. It is traced over the face
    // surface (not a flat ring), so it stays visible all the way round, and it
    // is heavier along the top like the reference's eyeliner.
    // For each direction round the eye, find where the eyeball's surface meets
    // the face (bisection on the radius); if the face falls away behind the
    // eye, use the eyeball's widest point instead.
    const eyeC = eye.position;
    const cosTilt = Math.cos(angle), sinTilt = Math.sin(angle);
    const ray = (a, rho) => ({
      x: (Math.cos(a) * cosTilt - Math.sin(a) * sinTilt) * rho,
      y: (Math.cos(a) * sinTilt + Math.sin(a) * cosTilt) * rho,
    });
    const meet = (a) => {
      const localX = Math.cos(a), localY = Math.sin(a);
      let rLo = 0, rHi = Math.max(eyeSpec.rx, eyeSpec.ryUpper, eyeSpec.ryLower) * 2.2;
      for (let i = 0; i < 18; i++) {
        const rMid = (rLo + rHi) * 0.5;
        if (eyeApertureD(eyeSpec, localX * rMid, localY * rMid) < 1) rLo = rMid;
        else rHi = rMid;
      }
      const rhoMax = (rLo + rHi) * 0.5;
      let hi = rhoMax;
      const gap = (rho) => {
        const offset = ray(a, rho);
        const radial = rho / rhoMax;
        return eyeC.z + eyeR * Math.sqrt(Math.max(0, 1 - radial * radial))
          - faceZ(x + offset.x, y + offset.y);
      };
      let lo = 0;
      if (gap(hi) > 0) {
        return { rho: hi, rhoMax };
      }
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (gap(mid) > 0) lo = mid; else hi = mid;
      }
      return { rho: lo, rhoMax };
    };
    const rim = (from, to) => {
      const pts = [];
      const closed = from === 0 && to === Math.PI * 2;
      const count = closed ? 48 : 49;
      for (let i = 0; i < count; i++) {
        const a = from + (to - from) * (i / 48);
        const { rho, rhoMax } = meet(a);
        const r2 = rho * 1.03 + 0.0008; // just outside the eye, so it frames it
        const offset = ray(a, r2);
        const px = x + offset.x, py = y + offset.y;
        const eyeZ = eyeC.z + eyeR * Math.sqrt(Math.max(0, 1 - (r2 / rhoMax) ** 2));
        // Lift each point over both the eye and face; using only the face
        // intersection left parts of the rim buried beneath the eyeball.
        pts.push(new THREE.Vector3(px, py, Math.max(faceZ(px, py), eyeZ) + 0.006));
      }
      return new THREE.CatmullRomCurve3(pts, closed);
    };
    const outline = new THREE.TubeGeometry(rim(0, Math.PI * 2), 96, 0.0013 * fs * P.eyeLinerWeight, 6, true);
    const lash = new THREE.TubeGeometry(rim(Math.PI * 0.12, Math.PI * 0.88), 48, 0.0021 * fs * P.eyeLinerWeight, 6, false);
    root.add(mesh(eye.name + '_Ring', mergeGeometries([outline, lash]), lineMat));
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
      : 0.55 * P.muzzleProjection;
    muzzlePads.push({
      cx: x, cy: muzzleY, cz: puffZ,
      rx: puffRadius * padXScale * (isStandardMuzzle ? 1 : Math.max(1, P.muzzleLowerWidth * (1 + 0.2 * P.muzzlePadTaper))),
      ry: puffRadius * padYScale,
      rz: puffRadius * padZScale * (isStandardMuzzle ? 1 : Math.max(1, P.muzzleLowerProjection)),
      rotZ,
    });

    if (!isStandardMuzzle) {
      const puffPos = puff.attributes.position;
      for (let i = 0; i < puffPos.count; i++) {
        const py = puffPos.getY(i);
        const upperWeight = THREE.MathUtils.smoothstep(py / puffRadius, -0.5, 0.5);
        const widthScale = THREE.MathUtils.lerp(P.muzzleLowerWidth, P.muzzleUpperWidth, upperWeight);
        const depthScale = THREE.MathUtils.lerp(P.muzzleLowerProjection, P.muzzleUpperProjection, upperWeight);
        const taperX = THREE.MathUtils.lerp(1 + 0.28 * P.muzzlePadTaper, 1 - 0.38 * P.muzzlePadTaper, upperWeight);
        puffPos.setX(i, puffPos.getX(i) * widthScale * taperX);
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
      const cosE = eye ? Math.cos(eye.angle) : 1;
      const sinE = eye ? Math.sin(eye.angle) : 0;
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
          const dx = wx - eye.x, dy = wy - eye.y;
          const ex = cosE * dx + sinE * dy;
          const ey = -sinE * dx + cosE * dy;
          const eyeRy = ey >= 0 ? eye.ryUpper : eye.ryLower;
          const d = Math.hypot(ex / eye.rx, ey / eyeRy);
          if (d > 1e-4 && d < contourMargin + 0.18) {
            if (d < contourMargin) {
              const push = THREE.MathUtils.lerp(1, contourMargin / d, eyeBlend);
              const exNew = ex * push, eyNew = ey * push;
              wx = eye.x + cosE * exNew - sinE * eyNew;
              wy = eye.y + sinE * exNew + cosE * eyNew;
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
        let widthScale = 1, depthScale = 1, taperX = 1;
        if (!isStandardMuzzle) {
          const upperWeight = THREE.MathUtils.smoothstep(v, -0.5, 0.5);
          widthScale = THREE.MathUtils.lerp(P.muzzleLowerWidth, P.muzzleUpperWidth, upperWeight);
          depthScale = THREE.MathUtils.lerp(P.muzzleLowerProjection, P.muzzleUpperProjection, upperWeight);
          taperX = THREE.MathUtils.lerp(1 + 0.28 * P.muzzlePadTaper, 1 - 0.38 * P.muzzlePadTaper, upperWeight);
        }
        const lx = side * u * puffRadius * widthScale * taperX * padXScale;
        const ly = v * puffRadius * padYScale;
        const lz = puffRadius * padZScale * depthScale * surface + radius * 0.2;
        const spotX = x + (lx * cosR - ly * sinR);
        const spotY = muzzleY + (lx * sinR + ly * cosR);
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

  const ellipsoidFrontZ = (x, y, cx, cy, cz, rx, ry, rz, rotZ = 0) => {
    const dx = x - cx, dy = y - cy;
    const c = Math.cos(rotZ), s = Math.sin(rotZ);
    const lx = c * dx + s * dy;
    const ly = -s * dx + c * dy;
    const nx = lx / rx, ny = ly / ry;
    const d2 = nx * nx + ny * ny;
    return d2 < 1 ? cz + rz * Math.sqrt(1 - d2) : -Infinity;
  };
  const mouthZ = (x, y) => {
    let z = faceZ(x, y) + 0.0075 + Math.max(0, 0.0045 * (P.muzzleProjection - 1));
    for (const p of muzzlePads) {
      z = Math.max(z, ellipsoidFrontZ(x, y, p.cx, p.cy, p.cz, p.rx, p.ry, p.rz, p.rotZ) + 0.0008);
    }
    if (!isStandardMuzzle && P.lowerMouthFullness > 0) {
      z = Math.max(z, ellipsoidFrontZ(x, y, 0, lowerMouthY, lowerMouthZ, lowerMouthRx, lowerMouthRy, lowerMouthRz) + 0.0008);
    }
    z = Math.max(z, ellipsoidFrontZ(x, y, 0, chinY, chinZ, chinRx, chinRy, chinRz) + 0.0008);
    return z;
  };
  const mw = fs * P.mouthWidth;
  let mouthPts;
  let philtrumTopY;
  let philtrumBotY;
  if (isStandardMuzzle) {
    const my = muzzleY - stdPadRy * 0.32;
    const dipY = muzzleY - stdPadRy * 0.88;
    const cornerY = muzzleY - stdPadRy * (0.35 - 0.55 * P.mouthSmile);
    mouthPts = [
      [-0.022 * mw, cornerY],
      [-0.0155 * mw, dipY + 0.0012 * fs],
      [-0.0085 * mw, dipY],
      [0, my],
      [0.0085 * mw, dipY],
      [0.0155 * mw, dipY + 0.0012 * fs],
      [0.022 * mw, cornerY],
    ].map(([x, y]) => new THREE.Vector3(x, y, mouthZ(x, y)));
    philtrumTopY = noseY - 0.005 * fs * noseHeightScale;
    philtrumBotY = my;
  } else {
    const innerY = peakY - (0.0062 + 0.0028 * P.muzzleArchHeight) * fs;
    const lobeY = peakY - (0.0112 + 0.004 * P.muzzleArchHeight) * fs - 0.0022 * P.muzzleCornerDroop * fs;
    const outerY = lobeY + (0.003 - 0.003 * P.muzzleCornerDroop) * fs;
    mouthPts = [
      [-0.0225 * mw, outerY],
      [-0.0145 * mw, lobeY],
      [-0.007 * mw, innerY],
      [0, peakY],
      [0.007 * mw, innerY],
      [0.0145 * mw, lobeY],
      [0.0225 * mw, outerY],
    ].map(([x, y]) => new THREE.Vector3(x, y, mouthZ(x, y)));
    philtrumTopY = noseY - 0.0045 * fs;
    philtrumBotY = peakY;
  }
  root.add(mesh('Mouth', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mouthPts), 32, 0.0015, 8), lineMat));
  const philtrumTopZ = isStandardMuzzle
    ? Math.max(Math.min(noseZ, mouthZ(0, philtrumTopY)), mouthZ(0, philtrumTopY) - 0.001)
    : Math.min(noseZ, mouthZ(0, philtrumTopY));
  const philtrum = new THREE.LineCurve3(
    new THREE.Vector3(0, philtrumTopY, philtrumTopZ),
    new THREE.Vector3(0, philtrumBotY, mouthZ(0, philtrumBotY)),
  );
  root.add(mesh('Philtrum', new THREE.TubeGeometry(philtrum, 4, 0.0013, 8), lineMat));

  // --- cheek frame: soft locks fanning out around the lower edge of the face
  if (P.wisps > 0 && P.cheekRuff > 0) {
    const frame = [];
    const rand = rng(seed * 31 + 5);
    for (let i = 0; i < 30; i++) {
      const a = THREE.MathUtils.lerp(-Math.PI * 1.12, Math.PI * 0.12, (i + rand() * 0.6) / 30);
      const fx = Math.cos(a) * head.r.x * 0.9, fy = Math.sin(a) * head.r.y * 0.78;
      const x = head.c.x + fx, y = hy + fy - 0.008;
      frame.push({
        root: new THREE.Vector3(x, y, faceZ(x, y) - 0.012),
        dir: new THREE.Vector3(Math.cos(a), Math.sin(a) - 0.6, 0.35),
        normal: new THREE.Vector3(0, 0, 1),
        length: (0.018 + 0.008 * rand()) * P.fluff * P.cheekRuff,
        radius: 0.0048,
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
  const legTop = 0.075 + lift; // buried well inside the body
  const frontZ = bodyC.z + bodyR.z * 0.7, backZ = bodyC.z - bodyR.z * 0.55;
  const ps = P.pawSize;
  const clawMat = material('claw', 0xdfd8cc);
  const padMat = material('paw_pad', 0x5c4743);

  const addPawDetails = (id, x, pawZ, pw, pl, isFront) => {
    const paw = new THREE.SphereGeometry(1, 32, 20);
    paw.scale(pw, 0.014 * ps, pl);
    paw.translate(x, 0.014 * ps, pawZ); // bottom sits exactly on the ground (y = 0)
    root.add(mesh(`Paw_${id}`, paw, furMat));

    if (P.toeDefinition > 0) {
      const toes = [-0.0075, 0, 0.0075].map((d) => {
        const dx = d * ps * (pw / (0.021 * ps)), tx = x + dx;
        const front = pawZ + pl * Math.sqrt(Math.max(0, 1 - (dx / pw) ** 2)) * 0.97;
        return new THREE.TubeGeometry(new THREE.LineCurve3(
          new THREE.Vector3(tx, 0.004 * ps, front), new THREE.Vector3(tx, 0.012 * ps, front - 0.004 * ps)), 2, 0.0009 * P.toeDefinition, 6);
      });
      root.add(mesh(`Toes_${id}`, mergeGeometries(toes), lineMat));
    }

    if (isFront && P.clawExtend > 0) {
      const claws = [-0.0068, 0, 0.0068].map((d) => {
        const dx = d * ps * (pw / (0.021 * ps)), tx = x + dx;
        const front = pawZ + pl * Math.sqrt(Math.max(0, 1 - (dx / pw) ** 2)) * 0.96;
        const cLen = 0.0065 * ps * P.clawExtend;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(tx, 0.0055 * ps, front - 0.001 * ps),
          new THREE.Vector3(tx, 0.0048 * ps, front + cLen * 0.6),
          new THREE.Vector3(tx, 0.0018 * ps, front + cLen),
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
      for (const d of [-0.0065, 0, 0.0065]) {
        const dx = d * ps * (pw / (0.021 * ps));
        const toePad = new THREE.SphereGeometry(1, 10, 8);
        toePad.scale(0.0032 * ps, 0.0024 * ps * P.pawPadDepth, 0.0038 * ps);
        toePad.translate(x + dx, 0.0022 * ps, pawZ + pl * 0.68);
        pads.push(toePad);
      }
      root.add(mesh(`PawPad_${id}`, mergeGeometries(pads), padMat));
    }

    if (P.pawTuftLength > 0) {
      const tufts = [-0.0065, 0, 0.0065].map((d) => {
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
    const fSimple = Math.abs(P.elbowTuck) < 0.01 && Math.abs(P.pasternAngle) < 0.01 && Math.abs(P.pasternLength - 1) < 0.01;
    let fLeg;
    if (fSimple) {
      fLeg = new THREE.CapsuleGeometry(fR, Math.max(0.004, legTop - fR * 2), 6, 20);
      fLeg.translate(fx, legTop / 2, frontZ);
    } else {
      const wristY = Math.min(legTop * 0.48, Math.max(0.024, 0.032 * P.pasternLength));
      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, legTop, frontZ),
        new THREE.Vector3(fx, legTop * 0.62, frontZ - 0.022 * P.elbowTuck),
        new THREE.Vector3(fx, wristY, frontZ - 0.01 * P.pasternAngle),
        new THREE.Vector3(fx, 0.014 * ps, frontZ + 0.008 * P.pasternAngle),
      ]);
      fLeg = furTube({ curve: fCurve, radiusAt: (t) => fR * (1 - 0.18 * t), amp: 0, freq: 1, seed: 0, tubular: 24, radial: 20 });
    }
    root.add(mesh(`Leg_${fid}`, fLeg, furMat));
    addPawDetails(fid, fx, frontZ + 0.006 + 0.008 * P.pasternAngle, 0.021 * ps * P.frontPawWidth, 0.025 * ps * P.frontPawLength, true);

    // Hind leg
    const bid = side > 0 ? 'BL' : 'BR';
    const bx = side * 0.064 * P.hindStanceWidth;
    const hR = 0.018 * P.legThickness * P.hindLegThickness;
    const hSimple = Math.abs(P.thighWidth - 1) < 0.01
      && Math.abs(P.thighDepth - 1) < 0.01
      && Math.abs(P.kneeForward) < 0.01
      && Math.abs(P.hockAngle) < 0.01
      && Math.abs(P.hockHeight - 1) < 0.01;
    let hLeg;
    if (hSimple) {
      hLeg = new THREE.CapsuleGeometry(hR, Math.max(0.004, legTop - hR * 2), 6, 20);
      hLeg.translate(bx, legTop / 2, backZ);
    } else {
      const hockY = THREE.MathUtils.clamp(legTop * 0.42 * P.hockHeight, 0.022, legTop * 0.72);
      const kneeY = THREE.MathUtils.lerp(hockY, legTop, 0.52);
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(bx, legTop, backZ),
        new THREE.Vector3(bx, kneeY, backZ + 0.028 * P.kneeForward),
        new THREE.Vector3(bx, hockY, backZ - 0.03 * P.hockAngle),
        new THREE.Vector3(bx, 0.014 * ps, backZ),
      ]);
      const limbTube = furTube({ curve: hCurve, radiusAt: (t) => hR * (1.12 - 0.3 * t), amp: 0, freq: 1, seed: 0, tubular: 24, radial: 20 });
      const thigh = new THREE.SphereGeometry(1, 20, 16);
      thigh.deleteAttribute('uv');
      thigh.scale(hR * 1.35 * P.thighWidth, legTop * 0.34, hR * 1.45 * P.thighDepth);
      thigh.translate(bx, legTop * 0.78, backZ + 0.008 * P.kneeForward);
      hLeg = mergeGeometries([limbTube, thigh]);
    }
    root.add(mesh(`Leg_${bid}`, hLeg, furMat));
    addPawDetails(bid, bx, backZ + 0.006, 0.021 * ps * P.hindPawWidth, 0.025 * ps * P.hindFootLength, false);

    if (P.thighFluff > 0) {
      const rand = rng(seed * 41 + (side > 0 ? 7 : 13));
      const locks = [];
      for (let i = 0; i < 14; i++) {
        const frac = i / 13;
        const ly = THREE.MathUtils.lerp(legTop * 0.42, legTop * 0.95, frac);
        const lx = bx + side * hR * (0.4 + 0.6 * (rand() - 0.3));
        const lz = backZ - hR * 1.15 * P.thighDepth - 0.012 * rand();
        locks.push({
          root: new THREE.Vector3(lx, ly, lz),
          dir: new THREE.Vector3(side * 0.2, -0.75, -0.6),
          normal: new THREE.Vector3(side * 0.3, 0, -1),
          length: (0.022 + 0.01 * rand()) * P.thighFluff,
          radius: 0.0046,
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
    amp: 0.026 * P.tailFluff, freq: 24, seed: seed + 47,
  };
  root.add(mesh('Tail', furTube(tailSpec), furMat));
  addLocks('Tail', tubeLocks(tailSpec, { count: wisps(300), length: 0.04 * P.tailFluff, radius: 0.006 }));

  return root;
}
