import type {
  Clip,
  ClipTransitionConfig,
  Project,
  SdfShapeVariant,
  TransitionCategory,
  TransitionPresetId,
} from '../models/types';

export interface TransitionResolution {
  width: number;
  height: number;
}

export interface TransitionModuleInput {
  textureA: CanvasImageSource;
  textureB: CanvasImageSource;
  progress: number; // float 0.0 to 1.0
  resolution: TransitionResolution; // vec2 width, height
  intensity: number; // float 0.0 to 1.0
  bezier?: [number, number, number, number];
  shapeVariant?: SdfShapeVariant;
}

export type TransitionModuleFn = (
  ctx: CanvasRenderingContext2D,
  input: TransitionModuleInput
) => void;

export interface TransitionPresetMeta {
  id: TransitionPresetId;
  name: string;
  category: TransitionCategory;
  categoryLabel: string;
  defaultDuration: number;
  defaultIntensity: number;
  defaultBezier: [number, number, number, number];
  description: string;
}

export interface BezierCurvePreset {
  id: string;
  label: string;
  bezier: [number, number, number, number];
}

export const BEZIER_CURVE_PRESETS: BezierCurvePreset[] = [
  { id: 'ease-in-out', label: 'Smooth Ease', bezier: [0.42, 0.0, 0.58, 1.0] },
  { id: 'snappy-out', label: 'Snappy Out', bezier: [0.16, 1.0, 0.3, 1.0] },
  { id: 'whip-fast', label: 'Whip Curve', bezier: [0.83, 0.0, 0.17, 1.0] },
  { id: 'linear', label: 'Linear', bezier: [0.0, 0.0, 1.0, 1.0] },
  { id: 'overshoot', label: 'Spring Back', bezier: [0.34, 1.38, 0.64, 1.0] },
];

export const TRANSITION_CATEGORIES: Array<{ id: TransitionCategory; label: string }> = [
  { id: 'basic', label: 'Basic' },
  { id: 'camera', label: 'Camera' },
  { id: 'slide_split', label: 'Slide & Split' },
  { id: 'blur_optical', label: 'Blur & Optical' },
  { id: 'glitch', label: 'Glitch' },
  { id: 'mask_wipe', label: 'Mask & Wipe' },
  { id: 'time_motion', label: 'Time & Motion' },
];

export const DEFAULT_TRANSITION_DURATION = 0.3;
export const MIN_TRANSITION_DURATION = 0.1;
export const MAX_TRANSITION_DURATION = 2.0;

export const TRANSITION_PRESETS: TransitionPresetMeta[] = [
  // 1. Basic (5)
  {
    id: 'cross_dissolve',
    name: 'Cross Dissolve',
    category: 'basic',
    categoryLabel: 'Basic',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Clean filmic alpha blend between outgoing and incoming clips.',
  },
  {
    id: 'fade_to_black',
    name: 'Fade to Black',
    category: 'basic',
    categoryLabel: 'Basic',
    defaultDuration: 0.5,
    defaultIntensity: 0.9,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Dips outgoing frame cleanly through deep cinema black.',
  },
  {
    id: 'fade_to_white',
    name: 'Fade to White',
    category: 'basic',
    categoryLabel: 'Basic',
    defaultDuration: 0.4,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'High-key white flash dissolve into incoming clip.',
  },
  {
    id: 'strobe_flash',
    name: 'Strobe Flash',
    category: 'basic',
    categoryLabel: 'Basic',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'Rhythmic beat-synced exposure pulses across cut.',
  },
  {
    id: 'light_leak_overlay',
    name: 'Light Leak',
    category: 'basic',
    categoryLabel: 'Basic',
    defaultDuration: 0.45,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Warm anamorphic lens flare bloom sweeping across cut.',
  },

  // 2. Camera (10)
  {
    id: 'zoom_in_blur',
    name: 'Zoom In Blur',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Optical punch-in with radial blur and mirrored edge wrap.',
  },
  {
    id: 'zoom_out_blur',
    name: 'Zoom Out Blur',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Pull-back zoom with MIRRORED_REPEAT preventing black borders.',
  },
  {
    id: 'whip_pan_left',
    name: 'Whip Pan Left',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'High-velocity horizontal camera whip pan to the left.',
  },
  {
    id: 'whip_pan_right',
    name: 'Whip Pan Right',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'High-velocity horizontal camera whip pan to the right.',
  },
  {
    id: 'whip_pan_up',
    name: 'Whip Pan Up',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Fast upward vertical tilt-whip with motion streaking.',
  },
  {
    id: 'whip_pan_down',
    name: 'Whip Pan Down',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Fast downward vertical tilt-whip with motion streaking.',
  },
  {
    id: 'spin_3d_cw',
    name: 'Spin 3D CW',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Clockwise rotational whip with mirrored perimeter reflection.',
  },
  {
    id: 'spin_3d_ccw',
    name: 'Spin 3D CCW',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Counter-clockwise rotational whip with mirrored perimeter.',
  },
  {
    id: 'cube_flip_3d',
    name: 'Cube Flip 3D',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.45,
    defaultIntensity: 0.9,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Perspective 3D cube face swing with directional shading.',
  },
  {
    id: 'camera_shake',
    name: 'Camera Shake',
    category: 'camera',
    categoryLabel: 'Camera',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'Impact handheld shake using MIRRORED_REPEAT edge wrapping.',
  },

  // 3. Slide & Split (8)
  {
    id: 'push_left',
    name: 'Push Left',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Incoming clip pushes outgoing frame off left edge.',
  },
  {
    id: 'push_right',
    name: 'Push Right',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Incoming clip pushes outgoing frame off right edge.',
  },
  {
    id: 'push_up',
    name: 'Push Up',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Incoming clip slides upward pushing old frame away.',
  },
  {
    id: 'push_down',
    name: 'Push Down',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.3,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Incoming clip drops down pushing old frame below.',
  },
  {
    id: 'warp_slide',
    name: 'Warp Slide',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Wide-angle barrel lens warp combined with elastic slide.',
  },
  {
    id: 'split_horizontal',
    name: 'Split Horizontal',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Upper and lower halves part cleanly to reveal next shot.',
  },
  {
    id: 'split_vertical',
    name: 'Split Vertical',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Left and right barn-door curtains open to reveal clip B.',
  },
  {
    id: 'mosaic_grid_split',
    name: 'Mosaic Grid Split',
    category: 'slide_split',
    categoryLabel: 'Slide & Split',
    defaultDuration: 0.45,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Staggered multi-tile checkerboard reveal.',
  },

  // 4. Blur & Optical (4)
  {
    id: 'gaussian_defocus',
    name: 'Gaussian Defocus',
    category: 'blur_optical',
    categoryLabel: 'Blur & Optical',
    defaultDuration: 0.4,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Shallow depth-of-field bokeh pull through cut midpoint.',
  },
  {
    id: 'radial_spin_blur',
    name: 'Radial Spin Blur',
    category: 'blur_optical',
    categoryLabel: 'Blur & Optical',
    defaultDuration: 0.35,
    defaultIntensity: 0.85,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Circular vortex smear wrapping seamlessly into clip B.',
  },
  {
    id: 'chromatic_lens_blur',
    name: 'Chromatic Lens Blur',
    category: 'blur_optical',
    categoryLabel: 'Blur & Optical',
    defaultDuration: 0.4,
    defaultIntensity: 0.9,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'RGB optical dispersion and radial softness across transition.',
  },
  {
    id: 'concentric_ripple',
    name: 'Concentric Ripple',
    category: 'blur_optical',
    categoryLabel: 'Blur & Optical',
    defaultDuration: 0.5,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Liquid concentric wave refraction radiating from center.',
  },

  // 5. Glitch (4)
  {
    id: 'rgb_split',
    name: 'RGB Split',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'Chromatic R/G/B channel offset snap with mirrored edges.',
  },
  {
    id: 'digital_band_glitch',
    name: 'Band Glitch',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.3,
    defaultIntensity: 0.9,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'Horizontal slice tearing and neon digital signal jitter.',
  },
  {
    id: 'crt_static_noise',
    name: 'CRT Static Noise',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.35,
    defaultIntensity: 0.9,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Retro CRT vertical sync roll with high-frequency static snow.',
  },
  {
    id: 'pixelate_mosaic',
    name: 'Pixelate Mosaic',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.4,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: '8-bit pixel block quantization peaking at cut midpoint.',
  },
  {
    id: 'glitch_transition',
    name: 'Glitch Transition',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.35,
    defaultIntensity: 0.9,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'Rapid slice tear, RGB fringe, and signal snap between shots.',
  },
  {
    id: 'glitch_flash_transition',
    name: 'Glitch Flash Transition',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.35,
    defaultIntensity: 0.92,
    defaultBezier: [0.25, 0.1, 0.25, 1.0],
    description: 'White flash exposure peak masking a hard RGB-split cut.',
  },
  {
    id: 'block_dissolve_transition',
    name: 'Block Dissolve Transition',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.45,
    defaultIntensity: 0.88,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Deterministic rectangular macroblocks reveal incoming footage cleanly.',
  },
  {
    id: 'shake_glitch_transition',
    name: 'Shake Glitch Transition',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.35,
    defaultIntensity: 0.92,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'Impact camera shake paired with RGB shift and mirrored edges.',
  },
  {
    id: 'datamosh_transition',
    name: 'Datamosh Transition',
    category: 'glitch',
    categoryLabel: 'Glitch',
    defaultDuration: 0.55,
    defaultIntensity: 0.9,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Luma-driven directional smear dragging outgoing pixels across the cut.',
  },

  // 6. Mask & Wipe (5)
  {
    id: 'linear_wipe',
    name: 'Linear Wipe',
    category: 'mask_wipe',
    categoryLabel: 'Mask & Wipe',
    defaultDuration: 0.35,
    defaultIntensity: 0.8,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Crisp angled wipe blade with feathered leading edge.',
  },
  {
    id: 'clock_radial_wipe',
    name: 'Clock Radial Wipe',
    category: 'mask_wipe',
    categoryLabel: 'Mask & Wipe',
    defaultDuration: 0.45,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: '360-degree clockwise radial sweep revealing clip B.',
  },
  {
    id: 'sdf_shape_reveal',
    name: 'SDF Shape Reveal',
    category: 'mask_wipe',
    categoryLabel: 'Mask & Wipe',
    defaultDuration: 0.45,
    defaultIntensity: 0.9,
    defaultBezier: [0.16, 1.0, 0.3, 1.0],
    description: 'Precision SDF mask wipe: Circle, Diamond, Heart, or Star.',
  },
  {
    id: 'organic_ink_mask',
    name: 'Organic Ink Mask',
    category: 'mask_wipe',
    categoryLabel: 'Mask & Wipe',
    defaultDuration: 0.5,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Procedural organic ink spread dissolving outgoing frame.',
  },
  {
    id: 'page_curl',
    name: 'Page Curl',
    category: 'mask_wipe',
    categoryLabel: 'Mask & Wipe',
    defaultDuration: 0.5,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: '3D corner peel with glossy curl highlight and drop shadow.',
  },

  // 7. Time & Motion (2)
  {
    id: 'velocity_speed_ramp',
    name: 'Velocity Speed Ramp',
    category: 'time_motion',
    categoryLabel: 'Time & Motion',
    defaultDuration: 0.35,
    defaultIntensity: 0.9,
    defaultBezier: [0.83, 0.0, 0.17, 1.0],
    description: 'High-speed optical ramp into clip B settle.',
  },
  {
    id: 'optical_flow_morph',
    name: 'Optical Flow Morph',
    category: 'time_motion',
    categoryLabel: 'Time & Motion',
    defaultDuration: 0.45,
    defaultIntensity: 0.85,
    defaultBezier: [0.42, 0.0, 0.58, 1.0],
    description: 'Luminance-guided directional flow warp morphing A into B.',
  },
];

// ============================================================================
// Pure Mathematical Utilities (Unit-Tested)
// ============================================================================

export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Evaluates a cubic-bezier easing curve C(u) = (x(u), y(u)) with P0=(0,0), P3=(1,1),
 * solving x(u) = t via Newton-Raphson + bisection, then returning y(u).
 * Supports overshoot control points (e.g. y1 > 1 or y2 < 0).
 */
export function evaluateCubicBezier(
  t: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number
): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  if (p1x === p1y && p2x === p2y) return x;

  const cx = 3 * p1x;
  const bx = 3 * (p2x - p1x) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * p1y;
  const by = 3 * (p2y - p1y) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;

  let u = x;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - x;
    if (Math.abs(err) < 1e-6) return sampleY(u);
    const dx = sampleDX(u);
    if (Math.abs(dx) < 1e-6) break;
    u = clamp01(u - err / dx);
  }

  let lo = 0;
  let hi = 1;
  u = x;
  for (let i = 0; i < 16; i++) {
    const cur = sampleX(u);
    if (Math.abs(cur - x) < 1e-6) break;
    if (x > cur) lo = u;
    else hi = u;
    u = 0.5 * (lo + hi);
  }
  return sampleY(u);
}

/**
 * WebGL/GLSL-compatible MIRRORED_REPEAT texture coordinate wrap.
 * Ensures out-of-bounds UV samples reflect smoothly across edges, eliminating black borders.
 */
export function mirroredRepeatCoord(coord: number): number {
  if (!Number.isFinite(coord)) return 0.5;
  const mod = ((coord % 2) + 2) % 2;
  return mod <= 1 ? mod : 2 - mod;
}

/**
 * Signed Distance Field evaluator for SDF Shape Reveal transition.
 * Centered at (0, 0), negative inside shape, positive outside shape.
 */
export function evaluateSdfShape(nx: number, ny: number, shape: SdfShapeVariant = 'circle'): number {
  switch (shape) {
    case 'circle':
      return Math.hypot(nx, ny) - 0.5;
    case 'diamond':
      return Math.abs(nx) + Math.abs(ny) - 0.65;
    case 'heart': {
      // Classic implicit/SDF heart curve shifted upright (positive Y downward on canvas -> flip Y)
      const x = Math.abs(nx) * 1.9;
      const y = -ny * 1.9 + 0.15;
      if (y + x > 1.0) {
        return Math.hypot(x - 0.25, y - 0.75) - Math.SQRT2 / 4;
      }
      const d1 = Math.hypot(x, y - 1.0);
      const t = Math.max(x + y, 0) * 0.5;
      const d2 = Math.hypot(x - t, y - t);
      return Math.min(d1, d2) * Math.sign(x - y);
    }
    case 'star': {
      // 5-pointed star SDF approximation
      const px = nx * 1.7;
      const py = -ny * 1.7;
      const r = Math.hypot(px, py);
      if (r < 1e-6) return -0.5;
      const a = Math.atan2(py, px) + Math.PI / 2;
      const sector = (2 * Math.PI) / 5;
      const m = Math.abs((((a % sector) + sector) % sector) - sector * 0.5);
      const starRadius = 0.42 + 0.45 * Math.pow(1 - m / (sector * 0.5), 1.6);
      return r - starRadius;
    }
  }
}

// ============================================================================
// Timeline Overlap Helpers
// ============================================================================

export interface ActiveClipTransitionOverlap {
  fromClip: Clip;
  toClip: Clip;
  overlapStart: number;
  overlapEnd: number;
  duration: number;
  rawProgress: number;
  easedProgress: number;
  config: ClipTransitionConfig;
}

export interface AdjacentClipPair {
  trackId: string;
  fromClip: Clip;
  toClip: Clip;
  gapSeconds: number; // positive = gap, 0 = touching, negative = overlapping by |gap|
  overlapSeconds: number;
  transition: ClipTransitionConfig | null;
}

export function listClipPairsOnProject(project: Project): AdjacentClipPair[] {
  const pairs: AdjacentClipPair[] = [];
  const trackIds = ['track_video', 'track_overlay'];
  for (const trackId of trackIds) {
    const sorted = project.clips
      .filter((c) => c.trackId === trackId && c.type !== 'audio')
      .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const aEnd = a.startTime + a.duration;
      const gap = Number((b.startTime - aEnd).toFixed(3));
      const overlap = gap < 0 ? Number((-gap).toFixed(3)) : 0;
      if (gap <= 0.2) {
        pairs.push({
          trackId,
          fromClip: a,
          toClip: b,
          gapSeconds: gap,
          overlapSeconds: overlap,
          transition: b.transitionIn ?? null,
        });
      }
    }
  }
  return pairs;
}

export function findActiveClipTransitionOverlap(
  clips: Clip[],
  playhead: number
): ActiveClipTransitionOverlap | null {
  const sorted = [...clips]
    .filter((c) => c.type !== 'audio')
    .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));

  for (let i = 0; i < sorted.length - 1; i++) {
    const fromClip = sorted[i];
    const toClip = sorted[i + 1];
    const overlapStart = toClip.startTime;
    const overlapEnd = Math.min(fromClip.startTime + fromClip.duration, toClip.startTime + toClip.duration);
    const dur = overlapEnd - overlapStart;

    if (dur >= 0.02 && playhead >= overlapStart && playhead <= overlapEnd) {
      const config: ClipTransitionConfig = toClip.transitionIn ?? {
        presetId: 'cross_dissolve',
        duration: Math.max(MIN_TRANSITION_DURATION, Math.min(MAX_TRANSITION_DURATION, Number(dur.toFixed(2)))),
        intensity: 0.85,
        bezier: [0.42, 0.0, 0.58, 1.0],
      };
      const rawProgress = clamp01((playhead - overlapStart) / Math.max(0.0001, dur));
      const [p1x, p1y, p2x, p2y] = config.bezier ?? [0.42, 0.0, 0.58, 1.0];
      const easedProgress = evaluateCubicBezier(rawProgress, p1x, p1y, p2x, p2y);
      return {
        fromClip,
        toClip,
        overlapStart,
        overlapEnd,
        duration: dur,
        rawProgress,
        easedProgress,
        config,
      };
    }
  }
  return null;
}

export function clampTransitionDuration(
  desiredSeconds: number,
  clipA: Clip,
  clipB: Clip
): number {
  const safeMaxByClips = Math.max(
    MIN_TRANSITION_DURATION,
    Math.min(clipA.duration, clipB.duration) * 0.48
  );
  const upperBound = Math.min(MAX_TRANSITION_DURATION, safeMaxByClips);
  const clamped = Math.max(MIN_TRANSITION_DURATION, Math.min(upperBound, desiredSeconds));
  return Number(clamped.toFixed(2));
}

export function applyTransitionBetweenClips(
  project: Project,
  fromClipId: string,
  toClipId: string,
  partialConfig: Partial<ClipTransitionConfig>
): Project {
  const fromClip = project.clips.find((c) => c.id === fromClipId);
  const toClip = project.clips.find((c) => c.id === toClipId);
  if (!fromClip || !toClip || fromClip.trackId !== toClip.trackId) return project;

  const existing = toClip.transitionIn;
  const presetMeta =
    TRANSITION_PRESETS.find((p) => p.id === (partialConfig.presetId ?? existing?.presetId ?? 'cross_dissolve')) ??
    TRANSITION_PRESETS[0];

  const desiredDur = partialConfig.duration ?? existing?.duration ?? DEFAULT_TRANSITION_DURATION;
  const nextDuration = clampTransitionDuration(desiredDur, fromClip, toClip);

  const nextConfig: ClipTransitionConfig = {
    presetId: presetMeta.id,
    duration: nextDuration,
    intensity: clamp01(partialConfig.intensity ?? existing?.intensity ?? presetMeta.defaultIntensity),
    bezier: partialConfig.bezier ?? existing?.bezier ?? presetMeta.defaultBezier,
    shapeVariant:
      presetMeta.id === 'sdf_shape_reveal'
        ? (partialConfig.shapeVariant ?? existing?.shapeVariant ?? 'circle')
        : undefined,
  };

  const fromEnd = fromClip.startTime + fromClip.duration;
  const targetToStart = Math.max(0, Number((fromEnd - nextDuration).toFixed(3)));
  const deltaShift = Number((targetToStart - toClip.startTime).toFixed(3));

  const sortedTrackIds = project.clips
    .filter((c) => c.trackId === toClip.trackId)
    .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));
  const toIdx = sortedTrackIds.findIndex((c) => c.id === toClip.id);
  const shiftedIds = new Set(sortedTrackIds.slice(toIdx).map((c) => c.id));

  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) => {
      if (c.id === toClip.id) {
        return {
          ...c,
          startTime: targetToStart,
          transitionIn: nextConfig,
        };
      }
      if (shiftedIds.has(c.id)) {
        return {
          ...c,
          startTime: Math.max(0, Number((c.startTime + deltaShift).toFixed(3))),
        };
      }
      return c;
    }),
  };
}

export function removeTransitionBetweenClips(
  project: Project,
  fromClipId: string,
  toClipId: string
): Project {
  const fromClip = project.clips.find((c) => c.id === fromClipId);
  const toClip = project.clips.find((c) => c.id === toClipId);
  if (!fromClip || !toClip || fromClip.trackId !== toClip.trackId) return project;

  const fromEnd = fromClip.startTime + fromClip.duration;
  const restoreShift = toClip.startTime < fromEnd ? Number((fromEnd - toClip.startTime).toFixed(3)) : 0;

  const sortedTrackIds = project.clips
    .filter((c) => c.trackId === toClip.trackId)
    .sort((a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id));
  const toIdx = sortedTrackIds.findIndex((c) => c.id === toClip.id);
  const shiftedIds = new Set(sortedTrackIds.slice(toIdx).map((c) => c.id));

  return {
    ...project,
    updatedAt: Date.now(),
    clips: project.clips.map((c) => {
      if (c.id === toClip.id) {
        return {
          ...c,
          startTime: Number((c.startTime + restoreShift).toFixed(3)),
          transitionIn: undefined,
        };
      }
      if (shiftedIds.has(c.id) && restoreShift > 0) {
        return {
          ...c,
          startTime: Number((c.startTime + restoreShift).toFixed(3)),
        };
      }
      return c;
    }),
  };
}

// ============================================================================
// Offscreen Scratch Canvases & MIRRORED_REPEAT Drawing Helpers
// ============================================================================

let scratchA: HTMLCanvasElement | null = null;
let scratchB: HTMLCanvasElement | null = null;
let scratchMask: HTMLCanvasElement | null = null;
let shaderCanvas: HTMLCanvasElement | null = null;
let shaderSrcACanvas: HTMLCanvasElement | null = null;
let shaderSrcBCanvas: HTMLCanvasElement | null = null;

function ensureScratch(ref: 'A' | 'B' | 'M', w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  let c = ref === 'A' ? scratchA : ref === 'B' ? scratchB : scratchMask;
  if (!c) {
    c = document.createElement('canvas');
    if (ref === 'A') scratchA = c;
    else if (ref === 'B') scratchB = c;
    else scratchMask = c;
  }
  if (c.width !== w || c.height !== h) {
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
  }
  return c;
}

/**
 * Draws `tex` transformed about canvas center using a seamless 3x3 (or 5x5 on extreme zoom-out)
 * MIRRORED_REPEAT grid so scale < 1, translation, rotation, or shake NEVER show black borders.
 */
export function drawMirroredTransform(
  ctx: CanvasRenderingContext2D,
  tex: CanvasImageSource,
  w: number,
  h: number,
  opts: {
    offsetX?: number; // pixel shift
    offsetY?: number; // pixel shift
    scaleX?: number;
    scaleY?: number;
    rotRad?: number;
    alpha?: number;
    filter?: string;
  }
): void {
  const sx = opts.scaleX ?? 1;
  const sy = opts.scaleY ?? 1;
  const ox = opts.offsetX ?? 0;
  const oy = opts.offsetY ?? 0;
  const rot = opts.rotRad ?? 0;
  const minScale = Math.min(Math.abs(sx), Math.abs(sy));
  const tileRadius = minScale < 0.45 ? 2 : 1;

  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= clamp01(opts.alpha);
  if (opts.filter) ctx.filter = opts.filter;

  ctx.translate(w * 0.5 + ox, h * 0.5 + oy);
  if (rot !== 0) ctx.rotate(rot);
  ctx.scale(sx, sy);
  ctx.translate(-w * 0.5, -h * 0.5);

  for (let ty = -tileRadius; ty <= tileRadius; ty++) {
    for (let tx = -tileRadius; tx <= tileRadius; tx++) {
      const flipX = Math.abs(tx) % 2 === 1;
      const flipY = Math.abs(ty) % 2 === 1;
      ctx.save();
      ctx.translate(tx * w + (flipX ? w : 0), ty * h + (flipY ? h : 0));
      if (flipX || flipY) ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.drawImage(tex, 0, 0, w, h);
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Pixel-buffer shader runner with bilinear MIRRORED_REPEAT UV sampler for optical warps,
 * chromatic dispersion, glitch displacement, ink masks, and optical-flow morphing.
 * Downscales pixel shader pass to <= 240px width for crisp 60fps performance on mobile WebView.
 */
function runMirroredUvPixelShader(
  ctx: CanvasRenderingContext2D,
  texA: CanvasImageSource,
  texB: CanvasImageSource,
  w: number,
  h: number,
  pixelFn: (
    u: number,
    v: number,
    sampleA: (u: number, v: number) => [number, number, number, number],
    sampleB: (u: number, v: number) => [number, number, number, number],
    out: [number, number, number, number]
  ) => void
): void {
  if (typeof document === 'undefined') {
    ctx.drawImage(texB, 0, 0, w, h);
    return;
  }

  const maxShaderW = 240;
  const sw = Math.max(32, Math.min(w, maxShaderW));
  const sh = Math.max(32, Math.round((h / Math.max(1, w)) * sw));

  if (!shaderCanvas) shaderCanvas = document.createElement('canvas');
  if (!shaderSrcACanvas) shaderSrcACanvas = document.createElement('canvas');
  if (!shaderSrcBCanvas) shaderSrcBCanvas = document.createElement('canvas');

  for (const c of [shaderCanvas, shaderSrcACanvas, shaderSrcBCanvas]) {
    if (c.width !== sw || c.height !== sh) {
      c.width = sw;
      c.height = sh;
    }
  }

  const cA = shaderSrcACanvas.getContext('2d', { willReadFrequently: true });
  const cB = shaderSrcBCanvas.getContext('2d', { willReadFrequently: true });
  const cOut = shaderCanvas.getContext('2d');
  if (!cA || !cB || !cOut) {
    ctx.drawImage(texB, 0, 0, w, h);
    return;
  }

  cA.clearRect(0, 0, sw, sh);
  cA.drawImage(texA, 0, 0, sw, sh);
  cB.clearRect(0, 0, sw, sh);
  cB.drawImage(texB, 0, 0, sw, sh);

  let dataA: Uint8ClampedArray;
  let dataB: Uint8ClampedArray;
  try {
    dataA = cA.getImageData(0, 0, sw, sh).data;
    dataB = cB.getImageData(0, 0, sw, sh).data;
  } catch {
    ctx.drawImage(texB, 0, 0, w, h);
    return;
  }

  const outImg = cOut.createImageData(sw, sh);
  const outData = outImg.data;

  const sampleBuffer = (buf: Uint8ClampedArray, u: number, v: number): [number, number, number, number] => {
    const mu = mirroredRepeatCoord(u) * (sw - 1);
    const mv = mirroredRepeatCoord(v) * (sh - 1);
    const x0 = Math.floor(mu);
    const y0 = Math.floor(mv);
    const x1 = Math.min(sw - 1, x0 + 1);
    const y1 = Math.min(sh - 1, y0 + 1);
    const fx = mu - x0;
    const fy = mv - y0;

    const i00 = (y0 * sw + x0) * 4;
    const i10 = (y0 * sw + x1) * 4;
    const i01 = (y1 * sw + x0) * 4;
    const i11 = (y1 * sw + x1) * 4;

    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;

    return [
      buf[i00] * w00 + buf[i10] * w10 + buf[i01] * w01 + buf[i11] * w11,
      buf[i00 + 1] * w00 + buf[i10 + 1] * w10 + buf[i01 + 1] * w01 + buf[i11 + 1] * w11,
      buf[i00 + 2] * w00 + buf[i10 + 2] * w10 + buf[i01 + 2] * w01 + buf[i11 + 2] * w11,
      buf[i00 + 3] * w00 + buf[i10 + 3] * w10 + buf[i01 + 3] * w01 + buf[i11 + 3] * w11,
    ];
  };

  const sampleA = (u: number, v: number) => sampleBuffer(dataA, u, v);
  const sampleB = (u: number, v: number) => sampleBuffer(dataB, u, v);
  const rgba: [number, number, number, number] = [0, 0, 0, 255];

  for (let y = 0; y < sh; y++) {
    const v = y / Math.max(1, sh - 1);
    for (let x = 0; x < sw; x++) {
      const u = x / Math.max(1, sw - 1);
      pixelFn(u, v, sampleA, sampleB, rgba);
      const idx = (y * sw + x) * 4;
      outData[idx] = rgba[0];
      outData[idx + 1] = rgba[1];
      outData[idx + 2] = rgba[2];
      outData[idx + 3] = rgba[3];
    }
  }

  cOut.putImageData(outImg, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(shaderCanvas, 0, 0, w, h);
  ctx.restore();
}

function buildSdfCanvasPath(
  ctx: CanvasRenderingContext2D,
  shape: SdfShapeVariant,
  w: number,
  h: number,
  scale: number
): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.hypot(w, h) * 0.55 * scale;
  ctx.beginPath();

  if (shape === 'circle') {
    ctx.arc(cx, cy, Math.max(1, r), 0, Math.PI * 2);
  } else if (shape === 'diamond') {
    ctx.moveTo(cx, cy - r * 1.15);
    ctx.lineTo(cx + r * 1.15, cy);
    ctx.lineTo(cx, cy + r * 1.15);
    ctx.lineTo(cx - r * 1.15, cy);
    ctx.closePath();
  } else if (shape === 'heart') {
    const hs = r * 0.048;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const px = cx + hx * hs;
      const py = cy + hy * hs;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    // 5-point Star
    const spikes = 5;
    const outerR = r * 1.25;
    const innerR = outerR * 0.44;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

// ============================================================================
// Modular Transition Renderers (All 38 Presets)
// Each module strictly accepts:
//   { textureA, textureB, progress, resolution: { width, height }, intensity }
// ============================================================================

export const TRANSITION_MODULES: Record<TransitionPresetId, TransitionModuleFn> = {
  // ---- 1. BASIC ----
  cross_dissolve(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    ctx.globalAlpha = clamp01(p * (0.65 + 0.35 * intensity));
    ctx.drawImage(textureB, 0, 0, w, h);
    if (p > 0.85) {
      ctx.globalAlpha = 1;
      ctx.drawImage(textureB, 0, 0, w, h);
    }
    ctx.restore();
  },

  fade_to_black(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    if (p < 0.5) {
      ctx.globalAlpha = clamp01(1 - p * 2 * (0.7 + 0.3 * intensity));
      ctx.drawImage(textureA, 0, 0, w, h);
    } else {
      ctx.globalAlpha = clamp01((p - 0.5) * 2);
      ctx.drawImage(textureB, 0, 0, w, h);
    }
    ctx.restore();
  },

  fade_to_white(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    if (p < 0.5) {
      ctx.globalAlpha = clamp01(1 - p * 2);
      ctx.drawImage(textureA, 0, 0, w, h);
      ctx.fillStyle = `rgba(255,255,255,${clamp01(p * 1.8 * intensity)})`;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.globalAlpha = clamp01((p - 0.5) * 2);
      ctx.drawImage(textureB, 0, 0, w, h);
    }
    ctx.restore();
  },

  strobe_flash(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const pulse = Math.abs(Math.sin(p * Math.PI * (3 + Math.round(intensity * 4))));
    ctx.save();
    const showB = p > 0.5 ? pulse > 0.25 : pulse > 0.72;
    ctx.drawImage(showB ? textureB : textureA, 0, 0, w, h);
    const flash = Math.pow(pulse, 2.2) * (0.45 + 0.55 * intensity) * Math.sin(p * Math.PI);
    if (flash > 0.02) {
      ctx.fillStyle = `rgba(255, 255, 255, ${clamp01(flash)})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  },

  light_leak_overlay(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    ctx.globalAlpha = p;
    ctx.drawImage(textureB, 0, 0, w, h);

    const leakAlpha = Math.sin(p * Math.PI) * (0.45 + 0.5 * intensity);
    const cx = w * (0.1 + 0.85 * p);
    const cy = h * (0.25 + 0.45 * Math.sin(p * Math.PI));
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(w, h) * 0.75);
    g.addColorStop(0, `rgba(255, 236, 179, ${clamp01(leakAlpha)})`);
    g.addColorStop(0.45, `rgba(249, 115, 22, ${clamp01(leakAlpha * 0.75)})`);
    g.addColorStop(0.8, `rgba(236, 72, 153, ${clamp01(leakAlpha * 0.35)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  },

  // ---- 2. CAMERA ----
  zoom_in_blur(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 10 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    if (p < 0.5) {
      const k = p * 2;
      const scaleA = 1 + k * (0.85 * intensity + 0.25);
      drawMirroredTransform(ctx, textureA, w, h, { scaleX: scaleA, scaleY: scaleA, filter });
    } else {
      const k = (p - 0.5) * 2;
      const scaleB = 1 - (1 - k) * (0.42 * intensity + 0.12);
      drawMirroredTransform(ctx, textureB, w, h, { scaleX: scaleB, scaleY: scaleB, filter });
    }
  },

  zoom_out_blur(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 10 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    if (p < 0.5) {
      const k = p * 2;
      const scaleA = Math.max(0.32, 1 - k * (0.55 * intensity + 0.15));
      drawMirroredTransform(ctx, textureA, w, h, { scaleX: scaleA, scaleY: scaleA, filter });
    } else {
      const k = (p - 0.5) * 2;
      const scaleB = 1 + (1 - k) * (0.65 * intensity + 0.2);
      drawMirroredTransform(ctx, textureB, w, h, { scaleX: scaleB, scaleY: scaleB, filter });
    }
  },

  whip_pan_left(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 12 * intensity;
    const filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined;
    const shift = p * w;
    drawMirroredTransform(ctx, textureA, w, h, {
      offsetX: -shift,
      scaleX: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: 1 - p * 0.35,
      filter,
    });
    drawMirroredTransform(ctx, textureB, w, h, {
      offsetX: w - shift,
      scaleX: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: clamp01(p * 1.3),
      filter,
    });
  },

  whip_pan_right(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 12 * intensity;
    const filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined;
    const shift = p * w;
    drawMirroredTransform(ctx, textureA, w, h, {
      offsetX: shift,
      scaleX: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: 1 - p * 0.35,
      filter,
    });
    drawMirroredTransform(ctx, textureB, w, h, {
      offsetX: -w + shift,
      scaleX: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: clamp01(p * 1.3),
      filter,
    });
  },

  whip_pan_up(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 12 * intensity;
    const filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined;
    const shift = p * h;
    drawMirroredTransform(ctx, textureA, w, h, {
      offsetY: -shift,
      scaleY: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      filter,
    });
    drawMirroredTransform(ctx, textureB, w, h, {
      offsetY: h - shift,
      scaleY: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: clamp01(p * 1.3),
      filter,
    });
  },

  whip_pan_down(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 12 * intensity;
    const filter = blur > 0.4 ? `blur(${blur.toFixed(1)}px)` : undefined;
    const shift = p * h;
    drawMirroredTransform(ctx, textureA, w, h, {
      offsetY: shift,
      scaleY: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      filter,
    });
    drawMirroredTransform(ctx, textureB, w, h, {
      offsetY: -h + shift,
      scaleY: 1 + Math.sin(p * Math.PI) * 0.12 * intensity,
      alpha: clamp01(p * 1.3),
      filter,
    });
  },

  spin_3d_cw(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const dipScale = 1 - Math.sin(p * Math.PI) * 0.28 * intensity;
    const blur = Math.sin(p * Math.PI) * 6 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    if (p < 0.5) {
      const k = p * 2;
      drawMirroredTransform(ctx, textureA, w, h, {
        rotRad: k * Math.PI * (0.6 + 0.4 * intensity),
        scaleX: dipScale,
        scaleY: dipScale,
        filter,
      });
    } else {
      const k = (p - 0.5) * 2;
      drawMirroredTransform(ctx, textureB, w, h, {
        rotRad: -(1 - k) * Math.PI * (0.6 + 0.4 * intensity),
        scaleX: dipScale,
        scaleY: dipScale,
        filter,
      });
    }
  },

  spin_3d_ccw(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const dipScale = 1 - Math.sin(p * Math.PI) * 0.28 * intensity;
    const blur = Math.sin(p * Math.PI) * 6 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    if (p < 0.5) {
      const k = p * 2;
      drawMirroredTransform(ctx, textureA, w, h, {
        rotRad: -k * Math.PI * (0.6 + 0.4 * intensity),
        scaleX: dipScale,
        scaleY: dipScale,
        filter,
      });
    } else {
      const k = (p - 0.5) * 2;
      drawMirroredTransform(ctx, textureB, w, h, {
        rotRad: (1 - k) * Math.PI * (0.6 + 0.4 * intensity),
        scaleX: dipScale,
        scaleY: dipScale,
        filter,
      });
    }
  },

  cube_flip_3d(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, w, h);

    // Perspective seam position moving from right edge (w) -> left edge (0)
    const angle = p * (Math.PI / 2);
    const seamX = w * Math.cos(angle);
    const depthDip = Math.sin(p * Math.PI) * 0.14 * intensity;

    // Outgoing Face A (from 0 to seamX) rendered in vertical strips for true perspective depth
    const strips = 18;
    if (seamX > 1) {
      const faceWA = seamX;
      for (let i = 0; i < strips; i++) {
        const u0 = i / strips;
        const u1 = (i + 1) / strips;
        const sx = u0 * w;
        const sw = Math.max(1, (u1 - u0) * w);
        const dx = u0 * faceWA;
        const dw = Math.max(1, (u1 - u0) * faceWA);
        const scaleY = 1 - depthDip * (1 - u0);
        const dy = ((1 - scaleY) * h) / 2;
        ctx.drawImage(textureA, sx, 0, sw, h, dx, dy, dw + 0.6, h * scaleY);
      }
      ctx.fillStyle = `rgba(0, 0, 0, ${(p * 0.55 * intensity).toFixed(3)})`;
      ctx.fillRect(0, 0, faceWA, h);
    }

    // Incoming Face B (from seamX to w)
    const faceWB = w - seamX;
    if (faceWB > 1) {
      for (let i = 0; i < strips; i++) {
        const u0 = i / strips;
        const u1 = (i + 1) / strips;
        const sx = u0 * w;
        const sw = Math.max(1, (u1 - u0) * w);
        const dx = seamX + u0 * faceWB;
        const dw = Math.max(1, (u1 - u0) * faceWB);
        const scaleY = 1 - depthDip * u0;
        const dy = ((1 - scaleY) * h) / 2;
        ctx.drawImage(textureB, sx, 0, sw, h, dx, dy, dw + 0.6, h * scaleY);
      }
      ctx.fillStyle = `rgba(0, 0, 0, ${((1 - p) * 0.55 * intensity).toFixed(3)})`;
      ctx.fillRect(seamX, 0, faceWB, h);
    }
    ctx.restore();
  },

  camera_shake(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const amp = Math.sin(p * Math.PI) * intensity;
    const dx = Math.sin(p * 52) * w * 0.08 * amp + Math.cos(p * 87) * w * 0.03 * amp;
    const dy = Math.cos(p * 61) * h * 0.07 * amp + Math.sin(p * 95) * h * 0.03 * amp;
    const rot = Math.sin(p * 44) * 0.09 * amp;
    const tex = p < 0.5 ? textureA : textureB;
    drawMirroredTransform(ctx, tex, w, h, {
      offsetX: dx,
      offsetY: dy,
      rotRad: rot,
      scaleX: 1 + 0.06 * amp,
      scaleY: 1 + 0.06 * amp,
    });
  },

  // ---- 3. SLIDE & SPLIT ----
  push_left(ctx, { textureA, textureB, progress, resolution }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const x = p * w;
    drawMirroredTransform(ctx, textureA, w, h, { offsetX: -x });
    drawMirroredTransform(ctx, textureB, w, h, { offsetX: w - x });
  },

  push_right(ctx, { textureA, textureB, progress, resolution }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const x = p * w;
    drawMirroredTransform(ctx, textureA, w, h, { offsetX: x });
    drawMirroredTransform(ctx, textureB, w, h, { offsetX: -w + x });
  },

  push_up(ctx, { textureA, textureB, progress, resolution }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const y = p * h;
    drawMirroredTransform(ctx, textureA, w, h, { offsetY: -y });
    drawMirroredTransform(ctx, textureB, w, h, { offsetY: h - y });
  },

  push_down(ctx, { textureA, textureB, progress, resolution }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const y = p * h;
    drawMirroredTransform(ctx, textureA, w, h, { offsetY: y });
    drawMirroredTransform(ctx, textureB, w, h, { offsetY: -h + y });
  },

  warp_slide(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const warp = Math.sin(p * Math.PI) * 0.35 * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const cy = v - 0.5;
      const bow = 1 - warp * (1 - 4 * cy * cy);
      const slideU = u + p;
      const sampleFromB = slideU >= 1;
      const localU = sampleFromB ? slideU - 1 : slideU;
      const warpedU = 0.5 + (localU - 0.5) * bow;
      const px = sampleFromB ? sB(warpedU, v) : sA(warpedU, v);
      out[0] = px[0];
      out[1] = px[1];
      out[2] = px[2];
      out[3] = 255;
    });
  },

  split_horizontal(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    const scaleB = 1 + (1 - p) * 0.12 * intensity;
    drawMirroredTransform(ctx, textureB, w, h, { scaleX: scaleB, scaleY: scaleB });

    const shift = p * (h * 0.52);
    // Top half of A sliding up
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, Math.max(0, h * 0.5 - shift));
    ctx.clip();
    ctx.drawImage(textureA, 0, -shift, w, h);
    ctx.restore();

    // Bottom half of A sliding down
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, h * 0.5 + shift, w, Math.max(0, h * 0.5 - shift));
    ctx.clip();
    ctx.drawImage(textureA, 0, shift, w, h);
    ctx.restore();
    ctx.restore();
  },

  split_vertical(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    const scaleB = 1 + (1 - p) * 0.12 * intensity;
    drawMirroredTransform(ctx, textureB, w, h, { scaleX: scaleB, scaleY: scaleB });

    const shift = p * (w * 0.52);
    // Left shutter
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, Math.max(0, w * 0.5 - shift), h);
    ctx.clip();
    ctx.drawImage(textureA, -shift, 0, w, h);
    ctx.restore();

    // Right shutter
    ctx.save();
    ctx.beginPath();
    ctx.rect(w * 0.5 + shift, 0, Math.max(0, w * 0.5 - shift), h);
    ctx.clip();
    ctx.drawImage(textureA, shift, 0, w, h);
    ctx.restore();
    ctx.restore();
  },

  mosaic_grid_split(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const cols = intensity > 0.65 ? 5 : 4;
    const rows = intensity > 0.65 ? 6 : 5;
    const cellW = w / cols;
    const cellH = h / rows;

    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const order = (r + c) / (rows + cols - 2 || 1);
        const localP = clamp01((p - order * 0.45) / 0.55);
        if (localP <= 0.01) continue;
        const x = c * cellW;
        const y = r * cellH;
        const cx = x + cellW * 0.5;
        const cy = y + cellH * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - (cellW * localP) / 2, cy - (cellH * localP) / 2, cellW * localP, cellH * localP);
        ctx.clip();
        ctx.drawImage(textureB, 0, 0, w, h);
        ctx.restore();
      }
    }
    ctx.restore();
  },

  // ---- 4. BLUR & OPTICAL ----
  gaussian_defocus(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const blur = Math.sin(p * Math.PI) * 18 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    drawMirroredTransform(ctx, textureA, w, h, { alpha: 1, filter });
    drawMirroredTransform(ctx, textureB, w, h, { alpha: p, filter });
  },

  radial_spin_blur(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const spin = Math.sin(p * Math.PI) * 0.32 * intensity;
    const blur = Math.sin(p * Math.PI) * 8 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;
    const tex = p < 0.5 ? textureA : textureB;
    drawMirroredTransform(ctx, tex, w, h, { rotRad: -spin, alpha: 1, filter });
    drawMirroredTransform(ctx, tex, w, h, { rotRad: spin * 0.5, alpha: 0.45, filter });
    if (p > 0.35 && p < 0.65) {
      drawMirroredTransform(ctx, textureB, w, h, { rotRad: spin, alpha: clamp01((p - 0.35) / 0.3), filter });
    }
  },

  chromatic_lens_blur(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const spread = Math.sin(p * Math.PI) * 0.032 * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const rA = sA(u + dx * spread, v + dy * spread);
      const gA = sA(u, v);
      const bA = sA(u - dx * spread, v - dy * spread);

      const rB = sB(u + dx * spread, v + dy * spread);
      const gB = sB(u, v);
      const bB = sB(u - dx * spread, v - dy * spread);

      out[0] = rA[0] * (1 - p) + rB[0] * p;
      out[1] = gA[1] * (1 - p) + gB[1] * p;
      out[2] = bA[2] * (1 - p) + bB[2] * p;
      out[3] = 255;
    });
  },

  concentric_ripple(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const amp = Math.sin(p * Math.PI) * 0.045 * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const dist = Math.hypot(dx, dy);
      const wave = Math.sin(dist * 28 - p * 14) * amp;
      const inv = dist > 0.001 ? wave / dist : 0;
      const wu = u + dx * inv;
      const wv = v + dy * inv;
      const pxA = sA(wu, wv);
      const pxB = sB(wu, wv);
      const blend = clamp01(p * 1.4 - dist * 0.5);
      out[0] = pxA[0] * (1 - blend) + pxB[0] * blend;
      out[1] = pxA[1] * (1 - blend) + pxB[1] * blend;
      out[2] = pxA[2] * (1 - blend) + pxB[2] * blend;
      out[3] = 255;
    });
  },

  // ---- 5. GLITCH ----
  rgb_split(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const shift = Math.sin(p * Math.PI) * (0.065 * intensity + 0.015);
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const useB = p > 0.5;
      const s = useB ? sB : sA;
      const r = s(u + shift, v + shift * 0.28)[0];
      const g = s(u, v)[1];
      const b = s(u - shift, v - shift * 0.28)[2];
      out[0] = r;
      out[1] = g;
      out[2] = b;
      out[3] = 255;
    });
  },

  digital_band_glitch(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const burst = Math.sin(p * Math.PI) * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const band = Math.floor(v * 18);
      const hash = Math.sin(band * 127.1 + Math.floor(p * 14) * 31.7);
      const offset = Math.abs(hash) > 0.42 ? hash * 0.14 * burst : 0;
      const useB = hash > 0 ? p > 0.35 : p > 0.65;
      const s = useB ? sB : sA;
      const px = s(u + offset, v);
      const chromaShift = s(u + offset + 0.02 * burst, v);
      out[0] = chromaShift[0];
      out[1] = px[1];
      out[2] = px[2];
      out[3] = 255;
    });
  },

  crt_static_noise(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const staticStrength = Math.sin(p * Math.PI) * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const rollV = v + p * 0.6 * staticStrength;
      const pxA = sA(u, rollV);
      const pxB = sB(u, rollV);
      const n = (Math.sin(u * 412.3 + v * 921.7 + p * 173.1) * 0.5 + 0.5) * 255;
      const scanline = Math.sin(v * 140) * 0.12 * staticStrength;
      const mixAB = clamp01(p * 1.2 - 0.1);
      const mixNoise = staticStrength * 0.58;
      for (let c = 0; c < 3; c++) {
        const base = pxA[c] * (1 - mixAB) + pxB[c] * mixAB;
        out[c] = clamp01((base * (1 - mixNoise) + n * mixNoise) / 255 - scanline) * 255;
      }
      out[3] = 255;
    });
  },

  pixelate_mosaic(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const peak = Math.sin(p * Math.PI) * intensity;
    const blocks = Math.max(8, Math.round(96 - peak * 82));
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const qu = (Math.floor(u * blocks) + 0.5) / blocks;
      const qv = (Math.floor(v * blocks) + 0.5) / blocks;
      const pxA = sA(qu, qv);
      const pxB = sB(qu, qv);
      out[0] = pxA[0] * (1 - p) + pxB[0] * p;
      out[1] = pxA[1] * (1 - p) + pxB[1] * p;
      out[2] = pxA[2] * (1 - p) + pxB[2] * p;
      out[3] = 255;
    });
  },

  glitch_transition(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const peak = Math.sin(p * Math.PI) * intensity;
    const step = Math.floor(p * 12);
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const band = Math.floor(v * 20);
      const h1 = Math.sin(band * 91.7 + step * 47.3);
      const h2 = Math.cos(band * 157.1 + step * 19.9);
      const shiftX = Math.abs(h1) > 0.35 ? h1 * 0.16 * peak : 0;
      const useB = p > 0.5 + h2 * 0.24;
      const s = useB ? sB : sA;
      const r = s(u + shiftX + 0.025 * peak, v)[0];
      const g = s(u + shiftX, v)[1];
      const b = s(u + shiftX - 0.025 * peak, v)[2];
      const bright = Math.abs(h1) > 0.84 ? 32 * peak : 0;
      out[0] = Math.min(255, r + bright);
      out[1] = Math.min(255, g + bright * 0.7);
      out[2] = Math.min(255, b + bright);
      out[3] = 255;
    });
  },

  glitch_flash_transition(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const peak = Math.sin(p * Math.PI) * intensity;
    const shift = peak * 0.055;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const s = p < 0.5 ? sA : sB;
      const band = Math.floor(v * 14);
      const tear = Math.abs(Math.sin(band * 113.2 + Math.floor(p * 10) * 19.1)) > 0.65 ? shift * 1.6 : 0;
      out[0] = s(u + shift + tear, v)[0];
      out[1] = s(u + tear, v)[1];
      out[2] = s(u - shift + tear, v)[2];
      out[3] = 255;
    });
    const flash = Math.pow(Math.sin(p * Math.PI), 2.4) * intensity;
    if (flash > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, flash).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  },

  block_dissolve_transition(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    const cols = 10;
    const rows = 14;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = Math.abs(Math.sin(r * 12.9898 + c * 78.233) * 43758.5453) % 1;
        if (p >= seed * 0.92 + 0.04) {
          const x = Math.floor(c * cw);
          const y = Math.floor(r * ch);
          const bw = Math.ceil(cw);
          const bh = Math.ceil(ch);
          ctx.drawImage(textureB, x, y, bw, bh, x, y, bw, bh);
          if (Math.abs(p - seed) < 0.08) {
            ctx.fillStyle = c % 2 === 0 ? `rgba(6,182,212,${(0.45 * intensity).toFixed(2)})` : `rgba(236,72,153,${(0.45 * intensity).toFixed(2)})`;
            ctx.fillRect(x, y, bw, bh);
          }
        }
      }
    }
    ctx.restore();
  },

  shake_glitch_transition(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const amp = Math.sin(p * Math.PI) * intensity;
    const offsetX = Math.sin(p * 42) * w * 0.075 * amp;
    const offsetY = Math.cos(p * 37) * h * 0.055 * amp;
    const rot = Math.sin(p * 29) * 0.08 * amp;
    const scale = 1.04 + amp * 0.14;
    const tex = p < 0.5 ? textureA : textureB;
    drawMirroredTransform(ctx, tex, w, h, { offsetX, offsetY, rotRad: rot, scaleX: scale, scaleY: scale, alpha: 1 });
    if (amp > 0.1) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      drawMirroredTransform(ctx, tex, w, h, {
        offsetX: offsetX + 14 * amp,
        offsetY,
        rotRad: rot,
        scaleX: scale,
        scaleY: scale,
        alpha: 0.28 * amp,
      });
      drawMirroredTransform(ctx, tex, w, h, {
        offsetX: offsetX - 14 * amp,
        offsetY,
        rotRad: rot,
        scaleX: scale,
        scaleY: scale,
        alpha: 0.28 * amp,
      });
      ctx.fillStyle = `rgba(6, 182, 212, ${(0.18 * amp).toFixed(2)})`;
      ctx.fillRect(0, h * (0.2 + 0.5 * Math.abs(Math.sin(p * 17))), w, 12);
      ctx.fillStyle = `rgba(236, 72, 153, ${(0.18 * amp).toFixed(2)})`;
      ctx.fillRect(0, h * (0.65 - 0.4 * Math.abs(Math.cos(p * 19))), w, 10);
      ctx.restore();
    }
  },

  datamosh_transition(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const smearGain = Math.sin(p * Math.PI) * 0.14 * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const col = Math.floor(u * 18) / 18;
      const row = Math.floor(v * 20) / 20;
      const pxB = sB(col, row);
      const pxA = sA(col, row);
      const lumaDiff =
        ((pxB[0] - pxA[0]) * 0.299 + (pxB[1] - pxA[1]) * 0.587 + (pxB[2] - pxA[2]) * 0.114) / 255;
      const driftX = lumaDiff * smearGain;
      const driftY = Math.sin(col * 31.4) * smearGain * 0.65;
      const mosh = sA(u - driftX * p, v + driftY * p);
      const next = sB(u, v);
      const mask = clamp01(p * 1.4 - Math.abs(lumaDiff) * 0.6);
      out[0] = mosh[0] * (1 - mask) + next[0] * mask;
      out[1] = mosh[1] * (1 - mask) + next[1] * mask;
      out[2] = mosh[2] * (1 - mask) + next[2] * mask;
      out[3] = 255;
    });
  },

  // ---- 6. MASK & WIPE ----
  linear_wipe(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    const edge = p * (w + h * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(edge, 0);
    ctx.lineTo(edge - h * 0.25, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(textureB, 0, 0, w, h);

    if (intensity > 0.2) {
      ctx.strokeStyle = `rgba(255,255,255,${(0.35 * intensity).toFixed(2)})`;
      ctx.lineWidth = Math.max(2, 10 * intensity);
      ctx.beginPath();
      ctx.moveTo(edge, 0);
      ctx.lineTo(edge - h * 0.25, h);
      ctx.stroke();
    }
    ctx.restore();
  },

  clock_radial_wipe(ctx, { textureA, textureB, progress, resolution }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    if (p > 0.005) {
      const r = Math.hypot(w, h);
      const startAngle = -Math.PI / 2;
      const endAngle = startAngle + p * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.5);
      ctx.arc(w * 0.5, h * 0.5, r, startAngle, endAngle);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(textureB, 0, 0, w, h);
    }
    ctx.restore();
  },

  sdf_shape_reveal(ctx, { textureA, textureB, progress, resolution, intensity, shapeVariant = 'circle' }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureA, 0, 0, w, h);
    if (p > 0.005) {
      const scale = p * (1.25 + 0.35 * intensity);
      buildSdfCanvasPath(ctx, shapeVariant, w, h, scale);
      ctx.clip();
      ctx.drawImage(textureB, 0, 0, w, h);
    }
    ctx.restore();
  },

  organic_ink_mask(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const dx = u - 0.5;
      const dy = v - 0.5;
      const radial = Math.hypot(dx, dy) * 1.15;
      const noise =
        Math.sin(u * 11 + v * 7) * 0.14 +
        Math.cos(u * 23 - v * 19) * 0.08 +
        Math.sin((u + v) * 37) * 0.05;
      const threshold = clamp01(radial + noise * (0.6 + 0.8 * intensity));
      const mask = clamp01((p * 1.18 - threshold) * 8);
      const pxA = sA(u, v);
      const pxB = sB(u, v);
      out[0] = pxA[0] * (1 - mask) + pxB[0] * mask;
      out[1] = pxA[1] * (1 - mask) + pxB[1] * mask;
      out[2] = pxA[2] * (1 - mask) + pxB[2] * mask;
      out[3] = 255;
    });
  },

  page_curl(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    ctx.save();
    ctx.drawImage(textureB, 0, 0, w, h);

    // Peel line advancing from bottom-right to top-left
    const peelX = w * (1 - p * 1.35);
    const peelY = h * (1 - p * 0.45);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(peelX + w * 0.4, peelY);
    ctx.lineTo(peelX, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(textureA, 0, 0, w, h);
    ctx.restore();

    // Glossy curled spine shadow/highlight
    const g = ctx.createLinearGradient(peelX - 28, peelY, peelX + 24, peelY + 24);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, `rgba(255,255,255,${(0.42 * intensity).toFixed(2)})`);
    g.addColorStop(0.65, `rgba(15,23,42,${(0.38 * intensity).toFixed(2)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(peelX + w * 0.4, peelY);
    ctx.lineTo(peelX, h);
    ctx.stroke();
    ctx.restore();
  },

  // ---- 7. TIME & MOTION ----
  velocity_speed_ramp(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const ramp = Math.sin(p * Math.PI);
    const blur = ramp * 11 * intensity;
    const filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined;

    if (p < 0.48) {
      const k = p / 0.48;
      const scaleA = 1 + k * k * 0.9 * intensity;
      drawMirroredTransform(ctx, textureA, w, h, { scaleX: scaleA, scaleY: scaleA, alpha: 1, filter });
      drawMirroredTransform(ctx, textureA, w, h, {
        scaleX: scaleA * 1.12,
        scaleY: scaleA * 1.12,
        alpha: 0.35 * intensity,
        filter,
      });
    } else {
      const k = (p - 0.48) / 0.52;
      const settle = 1 + (1 - k) * (1 - k) * 0.45 * intensity;
      drawMirroredTransform(ctx, textureB, w, h, { scaleX: settle, scaleY: settle, alpha: 1, filter });
    }
  },

  optical_flow_morph(ctx, { textureA, textureB, progress, resolution, intensity }) {
    const p = clamp01(progress);
    const { width: w, height: h } = resolution;
    const warpGain = 0.085 * intensity;
    runMirroredUvPixelShader(ctx, textureA, textureB, w, h, (u, v, sA, sB, out) => {
      const baseA = sA(u, v);
      const baseB = sB(u, v);
      const lumaA = (baseA[0] * 0.299 + baseA[1] * 0.587 + baseA[2] * 0.114) / 255;
      const lumaB = (baseB[0] * 0.299 + baseB[1] * 0.587 + baseB[2] * 0.114) / 255;
      const diff = (lumaB - lumaA) * warpGain;
      const flowX = diff * (u - 0.5) * 2 + Math.sin((lumaA - lumaB) * Math.PI) * 0.025 * intensity;
      const flowY = diff * (v - 0.5) * 2;

      const warpedA = sA(u - flowX * p, v - flowY * p);
      const warpedB = sB(u + flowX * (1 - p), v + flowY * (1 - p));
      out[0] = warpedA[0] * (1 - p) + warpedB[0] * p;
      out[1] = warpedA[1] * (1 - p) + warpedB[1] * p;
      out[2] = warpedA[2] * (1 - p) + warpedB[2] * p;
      out[3] = 255;
    });
  },
};

/**
 * Executes any transition module using optional cubic-bezier easing curve + MIRRORED_REPEAT safeguards.
 */
export function executeTransitionModule(
  ctx: CanvasRenderingContext2D,
  presetId: TransitionPresetId,
  input: TransitionModuleInput
): void {
  const mod = TRANSITION_MODULES[presetId] ?? TRANSITION_MODULES.cross_dissolve;
  const meta = TRANSITION_PRESETS.find((p) => p.id === presetId);
  const bezier = input.bezier ?? meta?.defaultBezier;
  const eased = bezier
    ? evaluateCubicBezier(clamp01(input.progress), bezier[0], bezier[1], bezier[2], bezier[3])
    : clamp01(input.progress);
  mod(ctx, {
    ...input,
    progress: eased,
    intensity: clamp01(input.intensity),
  });
}

export function getTransitionScratchCanvases(
  width: number,
  height: number
): { canvasA: HTMLCanvasElement | null; canvasB: HTMLCanvasElement | null } {
  return {
    canvasA: ensureScratch('A', width, height),
    canvasB: ensureScratch('B', width, height),
  };
}
