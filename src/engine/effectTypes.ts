import type { BlendMode } from '../models/types';

export type EffectSection = 'video' | 'body' | 'photo' | 'ai';
export type EffectTier = 'free' | 'pro';
export type EffectPerformance = 'light' | 'medium' | 'heavy';
export type EffectMediaType = 'video' | 'photo' | 'both';
export type EffectAvailability = 'available' | 'requires-model';
export type EffectPreviewQuality = 'high' | 'balanced' | 'fast';

export type EffectRendererFamily =
  | 'pulse'
  | 'whiplash'
  | 'shake-zoom'
  | 'flash'
  | 'ghost'
  | 'hdr'
  | 'shockwave'
  | 'color-shift'
  | 'opening-reveal'
  | 'lens-optics'
  | 'anamorphic'
  | 'bokeh'
  | 'tilt-shift'
  | 'nightclub'
  | 'light-rays'
  | 'light-leak'
  | 'sparkle'
  | 'retro-film'
  | 'vhs'
  | 'crt-tv'
  | 'glitch-digital'
  | 'scan'
  | 'stars'
  | 'distortion-warp'
  | 'kaleidoscope'
  | 'mirror-split'
  | 'particle-system'
  | 'nature-weather'
  | 'butterflies'
  | 'motion-lines'
  | 'confetti-fireworks'
  | 'd3d-transform'
  | 'cartoon-art'
  | 'texture-overlay'
  | 'halloween'
  | 'body-clone'
  | 'body-stroke'
  | 'body-hallucination'
  | 'body-hair'
  | 'body-role'
  | 'body-energy'
  | 'body-portrait'
  | 'body-mask'
  | 'body-funny'
  | 'body-background'
  | 'body-mood'
  | 'photo-motion'
  | 'photo-scene'
  | 'ai-model';

export type EffectControlKey =
  | 'intensity'
  | 'speed'
  | 'scale'
  | 'blur'
  | 'brightness'
  | 'contrast'
  | 'saturation'
  | 'rotation'
  | 'posX'
  | 'posY'
  | 'direction'
  | 'color'
  | 'glowStrength'
  | 'particleDensity'
  | 'particleSize'
  | 'motionStrength'
  | 'blendMode'
  | 'opacity';

export interface EffectParams {
  /** 0 to 2 (0% to 200%, default 1) */
  intensity: number;
  /** 0 to 2 (0% to 200%, default 1) */
  speed: number;
  /** 0 to 2 (0% to 200%, default 1) */
  scale: number;
  /** 0 to 100 */
  blur: number;
  /** -100 to 100 */
  brightness: number;
  /** -100 to 100 */
  contrast: number;
  /** -100 to 100 */
  saturation: number;
  /** -360 to 360 degrees */
  rotation: number;
  /** -1 to 1 */
  posX: number;
  /** -1 to 1 */
  posY: number;
  /** 0 to 360 degrees */
  direction: number;
  /** Primary tint/glow/particle hex color */
  color: string;
  /** 0 to 100 */
  glowStrength: number;
  /** 0 to 100 */
  particleDensity: number;
  /** 0 to 100 */
  particleSize: number;
  /** 0 to 100 */
  motionStrength: number;
  blendMode: BlendMode;
  /** 0 to 1 */
  opacity: number;
  /** Deterministic seed per effect */
  seed: number;
}

export interface EffectDefinition {
  id: string;
  name: string;
  section: EffectSection;
  category: string;
  subcategory?: string;
  description: string;
  type: 'post-process' | 'overlay' | 'warp' | 'motion' | 'particle' | 'body' | 'photo' | 'ai';
  family: EffectRendererFamily;
  /** Unique numeric/string variant selecting distinct algorithm behavior within a family */
  variant: string;
  /** Unique default processing parameters */
  defaultParams: EffectParams;
  /** Default intensity (0..2, typically 1) */
  defaultIntensity: number;
  /** Context-sensitive adjustable control keys for this effect */
  controls: EffectControlKey[];
  supportedMedia: EffectMediaType;
  /** Optional model/shader dependency note */
  dependencies: string[];
  performance: EffectPerformance;
  tier: EffectTier;
  version: string;
  availability: EffectAvailability;
  trending?: boolean;
  tags: string[];
  accentHex: string;
  /** Optional asset label if downloadable/model-backed */
  downloadableAsset?: string;
  /** Optional legacy alias pointing to glitchFxEngine */
  legacyGlitchKind?: string;
}

export function createDefaultEffectParams(patch?: Partial<EffectParams>): EffectParams {
  return {
    intensity: 1,
    speed: 1,
    scale: 1,
    blur: 0,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    rotation: 0,
    posX: 0,
    posY: 0,
    direction: 0,
    color: '#22D3EE',
    glowStrength: 45,
    particleDensity: 55,
    particleSize: 40,
    motionStrength: 50,
    blendMode: 'normal',
    opacity: 1,
    seed: 1,
    ...(patch ?? {}),
  };
}

export const EFFECT_PREVIEW_QUALITY_SCALE: Record<EffectPreviewQuality, number> = {
  high: 1.0,
  balanced: 0.7,
  fast: 0.45,
};
