import type { SpeedCurvePreset } from '../models/types';

export type AnimationType =
  | 'In'
  | 'Out'
  | 'Combo'
  | 'Loop'
  | 'Text'
  | 'Photo'
  | 'Camera'
  | 'MotionGFX'
  | 'AI';

export type AnimMaskShape =
  | 'none'
  | 'wipe-left'
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  | 'diamond'
  | 'circle'
  | 'radial'
  | 'star'
  | 'portrait'
  | 'horizontal-open'
  | 'vertical-open'
  | 'shutter'
  | 'circular-scan'
  | 'donut'
  | 'mask-reveal'
  | 'mask-close';

export type AnimSplitMode =
  | 'none'
  | 'stripe-merge'
  | 'stripe-split'
  | 'blinds'
  | 'sliding-doors'
  | 'split-vertical'
  | 'bisect'
  | 'trisect'
  | 'checker'
  | 'revolving-checker'
  | 'puzzle'
  | 'triplets'
  | 'slice-rotate'
  | 'domino'
  | 'cube'
  | 'magic-cube'
  | 'card-3d';

export interface AnimationPreset {
  id: string;
  name: string;
  category: string;
  group?: string;
  type: AnimationType;
  elements: Array<'video' | 'photo' | 'overlay' | 'text' | 'sticker'>;
  description: string;
  visualMovement: string;
  recommendedDuration: string;
  defaultDuration: number;
  bestApplication: string;
  settings: string[];
  keyframesCompatible: boolean;
  isGlitch?: boolean;
  /** Optional hint to hide duplicate legacy aliases from main grids while preserving save/test compat */
  legacyAlias?: boolean;
}

export interface AnimationRecipe {
  id: string;
  title: string;
  category: string;
  description: string;
  inId?: string;
  inDuration?: number;
  outId?: string;
  outDuration?: number;
  comboId?: string;
  loopId?: string;
  cameraId?: string;
  aiMotionId?: string;
  speedPreset?: SpeedCurvePreset;
  instructions: string;
}

export interface EvaluatedAnimTransform {
  offsetX: number; // normalized canvas fraction
  offsetY: number;
  scaleX: number;
  scaleY: number;
  skewX: number; // degrees
  skewY: number; // degrees
  rotation: number; // degrees
  opacity: number; // 0..1
  blur: number; // px
  clipPercent: number; // 0..1 horizontal reveal (legacy compat)
  maskShape: AnimMaskShape;
  maskProgress: number; // 0..1 (1 = fully visible, 0 = hidden)
  splitMode: AnimSplitMode;
  splitProgress: number; // 0..1 (0 = intact, 1 = fully split/rotated)
  splitVariant: number; // 1..6 variant seed for geometric/3D presets
  glitchOffset: number; // px
  flashAlpha: number; // 0..1 white flash overlay
  lightLeakAlpha: number; // 0..1 warm cinema light leak overlay
  glowAlpha: number; // 0..1 soft bloom glow overlay
  shadowAlpha: number; // 0..1 shadow fade overlay
  ghostAlpha: number; // 0..1 ghost trail copy
  doubleExposureAlpha: number; // 0..1 overlapping double exposure copy
  outlineOnlyAmount: number; // 0..1 outline transition fade
  waterDissolveAmount: number; // 0..1 liquid ripple dissolve
  inkSpreadAmount: number; // 0..1 organic ink reveal/dissolve
  sprayAmount: number; // 0..1 spray particle dispersion
  typewriterRatio: number; // 0..1 (1 = full)
  letterRevealMode: 'none' | 'in' | 'out';
  wordRevealRatio: number; // 0..1 (1 = full)
  wordRevealMode: 'none' | 'in' | 'out';
  randomCharsOutProgress: number; // -1 = inactive, 0..1 = erasing randomly
  trackingDelta: number; // extra letter-spacing in px
  textWaveAmp: number; // px vertical sine wave for text/layer
  textFlutterAmp: number; // px flutter jitter for text/layer
  textTrailAlpha: number; // 0..1 motion trail copies
  shatterProgress: number; // 0..1 (1 = assembled)
  particleProgress: number; // 0..1 (1 = settled)
  smokeProgress: number; // 0..1 (1 = smoke cleared)
  lightSweepProgress: number; // -1 = inactive, 0..1 = sweep position
  maskExpandProgress: number; // 0..1 (1 = full)
  staticNoiseIntensity: number; // 0..1 TV noise & interference strength
  errorTextProgress: number; // -1 = inactive, 0..1 broken-char decode progress (with HUD)
  corruptedTextProgress: number; // -1 = inactive, 0..1 broken-char decode (no error badge)
  slicedTextProgress: number; // -1 = inactive, 0..1 3-band horizontal slice shear settle
  pixelDissolveAmount: number; // 0 = crisp assembled text, 1 = completely dissolved particles
  rgbSplitAmount: number; // 0..1 extra RGB chromatic aberration surge
}

export function createIdentityAnimTransform(): EvaluatedAnimTransform {
  return {
    offsetX: 0,
    offsetY: 0,
    scaleX: 1,
    scaleY: 1,
    skewX: 0,
    skewY: 0,
    rotation: 0,
    opacity: 1,
    blur: 0,
    clipPercent: 1,
    maskShape: 'none',
    maskProgress: 1,
    splitMode: 'none',
    splitProgress: 0,
    splitVariant: 1,
    glitchOffset: 0,
    flashAlpha: 0,
    lightLeakAlpha: 0,
    glowAlpha: 0,
    shadowAlpha: 0,
    ghostAlpha: 0,
    doubleExposureAlpha: 0,
    outlineOnlyAmount: 0,
    waterDissolveAmount: 0,
    inkSpreadAmount: 0,
    sprayAmount: 0,
    typewriterRatio: 1,
    letterRevealMode: 'none',
    wordRevealRatio: 1,
    wordRevealMode: 'none',
    randomCharsOutProgress: -1,
    trackingDelta: 0,
    textWaveAmp: 0,
    textFlutterAmp: 0,
    textTrailAlpha: 0,
    shatterProgress: 1,
    particleProgress: 1,
    smokeProgress: 1,
    lightSweepProgress: -1,
    maskExpandProgress: 1,
    staticNoiseIntensity: 0,
    errorTextProgress: -1,
    corruptedTextProgress: -1,
    slicedTextProgress: -1,
    pixelDissolveAmount: 0,
    rgbSplitAmount: 0,
  };
}
