export type FilterCategory =
  | 'Featured'
  | 'New'
  | 'Hits'
  | 'Life'
  | 'Movies'
  | 'Portrait'
  | 'Mono'
  | 'Retro'
  | 'Scenery'
  | 'Night'
  | 'Food'
  | 'Photo Booth'
  | 'Style'
  | 'Pro'
  | 'Vintage'
  | 'Cinematic'
  | 'Film'
  | 'Camera'
  | 'Social Media'
  | 'Creative';

export const FILTER_CATEGORIES: readonly FilterCategory[] = [
  'Featured',
  'New',
  'Hits',
  'Life',
  'Movies',
  'Portrait',
  'Mono',
  'Retro',
  'Scenery',
  'Night',
  'Food',
  'Photo Booth',
  'Style',
  'Pro',
  'Vintage',
  'Cinematic',
  'Film',
  'Camera',
  'Social Media',
  'Creative',
] as const;

export type FilterSortMode =
  | 'featured'
  | 'name-asc'
  | 'name-desc'
  | 'category'
  | 'favorites'
  | 'recent';

export type FilterCompareMode = 'off' | 'split' | 'before';

export interface FilterRgbAdjust {
  /** -100 to 100 */
  r: number;
  /** -100 to 100 */
  g: number;
  /** -100 to 100 */
  b: number;
}

export interface FilterColorGrade {
  /** RGB offsets for shadows (-100 to 100) */
  shadows: [number, number, number];
  /** RGB offsets for midtones (-100 to 100) */
  midtones: [number, number, number];
  /** RGB offsets for highlights (-100 to 100) */
  highlights: [number, number, number];
}

export interface FilterSplitTone {
  shadowHex: string;
  /** 0 to 100 */
  shadowStrength: number;
  highlightHex: string;
  /** 0 to 100 */
  highlightStrength: number;
  /** -100 (shadows dominate) to 100 (highlights dominate) */
  balance: number;
}

export interface FilterLut3D {
  id: string;
  name: string;
  /** Cube edge size (e.g. 2, 4, 8, 17, 33) */
  size: number;
  /** Normalized RGB triplets in [0, 1], length = size * size * size * 3 (R fastest) */
  data: number[];
  /** Optional domain min/max */
  domainMin?: [number, number, number];
  domainMax?: [number, number, number];
  /** 0 to 100 blend weight */
  strength: number;
}

export interface FilterParams {
  /** -100 to 100 */
  brightness: number;
  /** -100 to 100 */
  contrast: number;
  /** -100 to 100 */
  saturation: number;
  /** -100 to 100 (EV-like stops scaled) */
  exposure: number;
  /** -100 (cool blue) to 100 (warm amber) */
  temperature: number;
  /** -100 (green) to 100 (magenta) */
  tint: number;
  /** -100 to 100 */
  highlights: number;
  /** -100 to 100 */
  shadows: number;
  /** -100 to 100 */
  whites: number;
  /** -100 to 100 */
  blacks: number;
  /** 0.4 to 2.2 (1.0 = neutral) */
  gamma: number;
  /** -100 to 100 (adaptive saturation) */
  vibrance: number;
  /** 0 to 100 (unsharp mask convolution) */
  sharpness: number;
  /** -100 to 100 (midtone contrast boost) */
  clarity: number;
  /** 0 to 100 (lifted matte blacks) */
  fade: number;
  /** 0 to 100 (deterministic analog grain) */
  grain: number;
  /** 0 to 100 (radial corner falloff) */
  vignette: number;
  /** -180 to 180 (degrees) */
  hue: number;
  /** RGB channel balance (-100 to 100) */
  rgb: FilterRgbAdjust;
  /** 3-way color grading wheels */
  colorGrade: FilterColorGrade;
  /** Split toning highlights/shadows */
  splitTone: FilterSplitTone;
  /** Optional 3D LUT */
  lut?: FilterLut3D;
  /** Optional VHS scanlines & chromatic bleed (0 to 100) */
  vhsArtifacts?: number;
  /** Optional mono conversion weight (0 = color, 1 = pure grayscale) */
  monoWeight?: number;
  /** Optional soft bloom/glow highlight lift (0 to 100) */
  bloom?: number;
}

export interface FilterPreset {
  id: string;
  name: string;
  description: string;
  categories: FilterCategory[];
  /** Primary display category */
  primaryCategory: FilterCategory;
  /** Era / collection tag (e.g. "2020 Classic", "2026 Pro") */
  era?: string;
  /** Search tags */
  tags?: string[];
  /** Short badge accent color hex */
  accentHex?: string;
  /** Full 22-parameter processing config */
  params: FilterParams;
  /** Lightweight CSS approximation for instant fallback/preview labels */
  cssFilter: string;
  /** Optional tint overlay string for legacy compositor compatibility */
  tint?: string;
  /** Marks legacy pre-v0.8 presets preserved for existing projects */
  legacyAlias?: boolean;
  /** Marks imported custom .cube LUT preset */
  isCustomLut?: boolean;
}

export function createNeutralFilterParams(): FilterParams {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    gamma: 1,
    vibrance: 0,
    sharpness: 0,
    clarity: 0,
    fade: 0,
    grain: 0,
    vignette: 0,
    hue: 0,
    rgb: { r: 0, g: 0, b: 0 },
    colorGrade: {
      shadows: [0, 0, 0],
      midtones: [0, 0, 0],
      highlights: [0, 0, 0],
    },
    splitTone: {
      shadowHex: '#1E293B',
      shadowStrength: 0,
      highlightHex: '#FDE68A',
      highlightStrength: 0,
      balance: 0,
    },
  };
}
