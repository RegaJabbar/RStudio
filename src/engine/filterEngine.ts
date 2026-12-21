import type {
  FilterCategory,
  FilterLut3D,
  FilterParams,
  FilterPreset,
  FilterSortMode,
} from './filterTypes';
import { createNeutralFilterParams } from './filterTypes';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return [0.5, 0.5, 0.5];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Normalizes filter intensity from 0.0 (original) to 2.0 (200% strength).
 * Default is 1.0 (100%).
 */
export function clampFilterIntensity(intensity: number | undefined): number {
  if (typeof intensity !== 'number' || !Number.isFinite(intensity)) return 1;
  return clamp(intensity, 0, 2);
}

/**
 * Scales all 22 image-processing parameters by intensity (0..2).
 * Uses soft-knee damping above 1.0 so 200% intensifies the look dramatically
 * while remaining visually coherent and preventing harsh clipping collapse.
 */
export function scaleFilterParams(raw: FilterParams, intensityInput: number): FilterParams {
  const k = clampFilterIntensity(intensityInput);
  if (k <= 0.001) return createNeutralFilterParams();

  // Gentle soft compression above 100% for additive tonal terms
  const linearK = k;
  const softK = k <= 1 ? k : 1 + (k - 1) * 0.78;
  const grainK = k <= 1 ? k : 1 + (k - 1) * 0.65;

  const gammaDelta = (raw.gamma - 1) * softK;
  return {
    brightness: clamp(raw.brightness * softK, -100, 100),
    contrast: clamp(raw.contrast * softK, -100, 100),
    saturation: clamp(raw.saturation * softK, -100, 100),
    exposure: clamp(raw.exposure * softK, -100, 100),
    temperature: clamp(raw.temperature * softK, -100, 100),
    tint: clamp(raw.tint * softK, -100, 100),
    highlights: clamp(raw.highlights * softK, -100, 100),
    shadows: clamp(raw.shadows * softK, -100, 100),
    whites: clamp(raw.whites * softK, -100, 100),
    blacks: clamp(raw.blacks * softK, -100, 100),
    gamma: clamp(1 + gammaDelta, 0.4, 2.2),
    vibrance: clamp(raw.vibrance * softK, -100, 100),
    sharpness: clamp(raw.sharpness * softK, 0, 100),
    clarity: clamp(raw.clarity * softK, -100, 100),
    fade: clamp(raw.fade * grainK, 0, 100),
    grain: clamp(raw.grain * grainK, 0, 100),
    vignette: clamp(raw.vignette * grainK, 0, 100),
    hue: clamp(raw.hue * linearK, -180, 180),
    rgb: {
      r: clamp(raw.rgb.r * softK, -100, 100),
      g: clamp(raw.rgb.g * softK, -100, 100),
      b: clamp(raw.rgb.b * softK, -100, 100),
    },
    colorGrade: {
      shadows: [
        clamp(raw.colorGrade.shadows[0] * softK, -100, 100),
        clamp(raw.colorGrade.shadows[1] * softK, -100, 100),
        clamp(raw.colorGrade.shadows[2] * softK, -100, 100),
      ],
      midtones: [
        clamp(raw.colorGrade.midtones[0] * softK, -100, 100),
        clamp(raw.colorGrade.midtones[1] * softK, -100, 100),
        clamp(raw.colorGrade.midtones[2] * softK, -100, 100),
      ],
      highlights: [
        clamp(raw.colorGrade.highlights[0] * softK, -100, 100),
        clamp(raw.colorGrade.highlights[1] * softK, -100, 100),
        clamp(raw.colorGrade.highlights[2] * softK, -100, 100),
      ],
    },
    splitTone: {
      shadowHex: raw.splitTone.shadowHex,
      shadowStrength: clamp(raw.splitTone.shadowStrength * softK, 0, 100),
      highlightHex: raw.splitTone.highlightHex,
      highlightStrength: clamp(raw.splitTone.highlightStrength * softK, 0, 100),
      balance: raw.splitTone.balance,
    },
    lut: raw.lut
      ? {
          ...raw.lut,
          strength: clamp(raw.lut.strength * linearK, 0, 100),
        }
      : undefined,
    vhsArtifacts: raw.vhsArtifacts ? clamp(raw.vhsArtifacts * grainK, 0, 100) : 0,
    monoWeight: raw.monoWeight !== undefined ? clamp(raw.monoWeight * linearK, 0, 1) : 0,
    bloom: raw.bloom ? clamp(raw.bloom * softK, 0, 100) : 0,
  };
}

/**
 * Generates a small analytical 3D LUT (default size 4) from a custom color mapping function.
 * Used to give film stocks / camera emulations authentic non-linear channel crosstalk.
 */
export function buildProceduralLut3D(
  id: string,
  name: string,
  strength: number,
  mapper: (r: number, g: number, b: number) => [number, number, number],
  size = 4
): FilterLut3D {
  const data: number[] = [];
  const denom = Math.max(1, size - 1);
  for (let bi = 0; bi < size; bi++) {
    const b = bi / denom;
    for (let gi = 0; gi < size; gi++) {
      const g = gi / denom;
      for (let ri = 0; ri < size; ri++) {
        const r = ri / denom;
        const [or, og, ob] = mapper(r, g, b);
        data.push(clamp(or, 0, 1), clamp(og, 0, 1), clamp(ob, 0, 1));
      }
    }
  }
  return { id, name, size, data, strength: clamp(strength, 0, 100) };
}

/**
 * Parses an industry-standard Adobe/DaVinci `.cube` 3D LUT text file offline.
 */
export function parseCubeLut(cubeText: string, fallbackName = 'Custom LUT'): FilterLut3D {
  const lines = cubeText.split(/\r?\n/);
  let title = fallbackName;
  let size = 0;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const upper = line.toUpperCase();
    if (upper.startsWith('TITLE')) {
      const match = line.match(/TITLE\s+"?([^"]+)"?/i);
      if (match?.[1]) title = match[1].trim();
      continue;
    }
    if (upper.startsWith('LUT_3D_SIZE')) {
      const parts = line.split(/\s+/);
      size = Number.parseInt(parts[1] ?? '0', 10);
      continue;
    }
    if (upper.startsWith('LUT_1D_SIZE')) {
      throw new Error('Only 3D .cube LUT files are supported.');
    }
    if (upper.startsWith('DOMAIN_MIN')) {
      const p = line.split(/\s+/).slice(1).map(Number);
      if (p.length === 3 && p.every(Number.isFinite)) domainMin = [p[0], p[1], p[2]];
      continue;
    }
    if (upper.startsWith('DOMAIN_MAX')) {
      const p = line.split(/\s+/).slice(1).map(Number);
      if (p.length === 3 && p.every(Number.isFinite)) domainMax = [p[0], p[1], p[2]];
      continue;
    }
    const nums = line.split(/\s+/);
    if (nums.length >= 3) {
      const r = Number(nums[0]);
      const g = Number(nums[1]);
      const b = Number(nums[2]);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        values.push(clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1));
      }
    }
  }

  if (size < 2 || size > 65) {
    throw new Error('Invalid LUT_3D_SIZE in .cube file.');
  }
  const expected = size * size * size * 3;
  if (values.length !== expected) {
    throw new Error(`Expected ${expected} LUT values for size ${size}, got ${values.length}.`);
  }

  return {
    id: `lut-${Date.now().toString(36)}`,
    name: title,
    size,
    data: values,
    domainMin,
    domainMax,
    strength: 100,
  };
}

/**
 * Trilinear interpolation lookup in a 3D LUT (RGB in [0, 1]).
 */
export function sampleLut3D(
  lut: FilterLut3D,
  r: number,
  g: number,
  b: number
): [number, number, number] {
  const n = lut.size;
  const dMin = lut.domainMin ?? [0, 0, 0];
  const dMax = lut.domainMax ?? [1, 1, 1];
  const nr = clamp((r - dMin[0]) / Math.max(1e-5, dMax[0] - dMin[0]), 0, 1) * (n - 1);
  const ng = clamp((g - dMin[1]) / Math.max(1e-5, dMax[1] - dMin[1]), 0, 1) * (n - 1);
  const nb = clamp((b - dMin[2]) / Math.max(1e-5, dMax[2] - dMin[2]), 0, 1) * (n - 1);

  const r0 = Math.floor(nr);
  const g0 = Math.floor(ng);
  const b0 = Math.floor(nb);
  const r1 = Math.min(n - 1, r0 + 1);
  const g1 = Math.min(n - 1, g0 + 1);
  const b1 = Math.min(n - 1, b0 + 1);
  const fr = nr - r0;
  const fg = ng - g0;
  const fb = nb - b0;

  const data = lut.data;
  const idx = (ri: number, gi: number, bi: number) => (bi * n * n + gi * n + ri) * 3;

  const i000 = idx(r0, g0, b0);
  const i100 = idx(r1, g0, b0);
  const i010 = idx(r0, g1, b0);
  const i110 = idx(r1, g1, b0);
  const i001 = idx(r0, g0, b1);
  const i101 = idx(r1, g0, b1);
  const i011 = idx(r0, g1, b1);
  const i111 = idx(r1, g1, b1);

  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const c00 = data[i000 + c] * (1 - fr) + data[i100 + c] * fr;
    const c10 = data[i010 + c] * (1 - fr) + data[i110 + c] * fr;
    const c01 = data[i001 + c] * (1 - fr) + data[i101 + c] * fr;
    const c11 = data[i011 + c] * (1 - fr) + data[i111 + c] * fr;
    const c0 = c00 * (1 - fg) + c10 * fg;
    const c1 = c01 * (1 - fg) + c11 * fg;
    out[c] = c0 * (1 - fb) + c1 * fb;
  }
  return out;
}

function buildHueMatrix(deg: number): [number, number, number, number, number, number, number, number, number] {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;
  return [
    lr + c * (1 - lr) + s * -lr,
    lg + c * -lg + s * -lg,
    lb + c * -lb + s * (1 - lb),
    lr + c * -lr + s * 0.143,
    lg + c * (1 - lg) + s * 0.14,
    lb + c * -lb + s * -0.283,
    lr + c * -lr + s * -(1 - lr),
    lg + c * -lg + s * lg,
    lb + c * (1 - lb) + s * lb,
  ];
}

/**
 * Evaluates a single RGB triplet [0..1] through all tonal & color parameters.
 */
export function evaluateColorPixel(
  rIn: number,
  gIn: number,
  bIn: number,
  p: FilterParams
): [number, number, number] {
  let r = clamp(rIn, 0, 1);
  let g = clamp(gIn, 0, 1);
  let b = clamp(bIn, 0, 1);

  // 1. Exposure (EV multiplier)
  if (p.exposure !== 0) {
    const mult = Math.pow(2, p.exposure / 68);
    r *= mult;
    g *= mult;
    b *= mult;
  }

  // 2. Brightness (offset)
  if (p.brightness !== 0) {
    const shift = p.brightness / 240;
    r += shift;
    g += shift;
    b += shift;
  }

  // 3. Temperature & Tint white balance
  if (p.temperature !== 0 || p.tint !== 0) {
    const temp = p.temperature / 100;
    const tint = p.tint / 100;
    r += temp * 0.13 + tint * 0.06;
    g += -tint * 0.09 + temp * 0.02;
    b += -temp * 0.14 + tint * 0.06;
  }

  // 4. Individual RGB balance
  if (p.rgb.r !== 0 || p.rgb.g !== 0 || p.rgb.b !== 0) {
    r *= 1 + p.rgb.r / 200;
    g *= 1 + p.rgb.g / 200;
    b *= 1 + p.rgb.b / 200;
  }

  // Clamp before tonal curve
  r = clamp(r, 0, 1);
  g = clamp(g, 0, 1);
  b = clamp(b, 0, 1);

  // 5. Blacks & Whites point shaping
  if (p.blacks !== 0 || p.whites !== 0) {
    const blackPt = -p.blacks / 380; // positive blacks lifts, negative deepens
    const whitePt = 1 - p.whites / 380; // positive whites pushes brights up
    const span = Math.max(0.2, whitePt - blackPt);
    r = clamp((r - blackPt) / span, 0, 1);
    g = clamp((g - blackPt) / span, 0, 1);
    b = clamp((b - blackPt) / span, 0, 1);
  }

  // 6. Gamma
  if (Math.abs(p.gamma - 1) > 0.004) {
    const invG = 1 / clamp(p.gamma, 0.4, 2.2);
    r = Math.pow(r, invG);
    g = Math.pow(g, invG);
    b = Math.pow(b, invG);
  }

  // 7. Contrast (smooth S-curve + linear fulcrum around 0.5)
  if (p.contrast !== 0) {
    const cFactor = p.contrast >= 0 ? 1 + (p.contrast / 100) * 1.15 : 1 + (p.contrast / 100) * 0.58;
    r = clamp((r - 0.5) * cFactor + 0.5, 0, 1);
    g = clamp((g - 0.5) * cFactor + 0.5, 0, 1);
    b = clamp((b - 0.5) * cFactor + 0.5, 0, 1);
  }

  // 8. Clarity (midtone S-curve micro-contrast boost)
  if (p.clarity !== 0) {
    const k = (p.clarity / 100) * 0.45;
    const applyClarity = (v: number) => {
      const m = v * (1 - v) * 4; // peaks at midtones 0.5
      return clamp(v + (v - 0.5) * m * k, 0, 1);
    };
    r = applyClarity(r);
    g = applyClarity(g);
    b = applyClarity(b);
  }

  // 9. Highlights & Shadows recovery/lift
  const luma0 = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (p.highlights !== 0 || p.shadows !== 0) {
    const hiMask = Math.pow(clamp((luma0 - 0.35) / 0.65, 0, 1), 1.35);
    const shMask = Math.pow(clamp((0.65 - luma0) / 0.65, 0, 1), 1.35);
    const delta = (p.highlights / 100) * 0.24 * hiMask + (p.shadows / 100) * 0.26 * shMask;
    r = clamp(r + delta, 0, 1);
    g = clamp(g + delta, 0, 1);
    b = clamp(b + delta, 0, 1);
  }

  // 10. Optional soft highlight bloom
  if (p.bloom && p.bloom > 0) {
    const lB = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const mask = Math.pow(clamp((lB - 0.52) / 0.48, 0, 1), 1.6);
    const lift = (p.bloom / 100) * 0.18 * mask;
    r = clamp(r + lift, 0, 1);
    g = clamp(g + lift * 0.96, 0, 1);
    b = clamp(b + lift * 0.92, 0, 1);
  }

  // 11. Hue rotation
  if (Math.abs(p.hue) > 0.25) {
    const m = buildHueMatrix(p.hue);
    const hr = m[0] * r + m[1] * g + m[2] * b;
    const hg = m[3] * r + m[4] * g + m[5] * b;
    const hb = m[6] * r + m[7] * g + m[8] * b;
    r = clamp(hr, 0, 1);
    g = clamp(hg, 0, 1);
    b = clamp(hb, 0, 1);
  }

  // 12. 3-way Color Grading (Shadows / Midtones / Highlights)
  const luma1 = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const cg = p.colorGrade;
  const hasCG =
    cg.shadows[0] !== 0 ||
    cg.shadows[1] !== 0 ||
    cg.shadows[2] !== 0 ||
    cg.midtones[0] !== 0 ||
    cg.midtones[1] !== 0 ||
    cg.midtones[2] !== 0 ||
    cg.highlights[0] !== 0 ||
    cg.highlights[1] !== 0 ||
    cg.highlights[2] !== 0;
  if (hasCG) {
    const wSh = Math.pow(clamp(1 - luma1 * 1.45, 0, 1), 1.25);
    const wHi = Math.pow(clamp((luma1 - 0.35) * 1.54, 0, 1), 1.25);
    const wMid = clamp(1 - Math.abs(luma1 - 0.5) * 2.1, 0, 1);
    const sc = 0.0022;
    r = clamp(r + (cg.shadows[0] * wSh + cg.midtones[0] * wMid + cg.highlights[0] * wHi) * sc, 0, 1);
    g = clamp(g + (cg.shadows[1] * wSh + cg.midtones[1] * wMid + cg.highlights[1] * wHi) * sc, 0, 1);
    b = clamp(b + (cg.shadows[2] * wSh + cg.midtones[2] * wMid + cg.highlights[2] * wHi) * sc, 0, 1);
  }

  // 13. Split Toning
  const st = p.splitTone;
  if (st.shadowStrength > 0 || st.highlightStrength > 0) {
    const balShift = st.balance / 220;
    const pivot = clamp(0.5 - balShift, 0.15, 0.85);
    const wSh = clamp((pivot - luma1) / Math.max(0.15, pivot), 0, 1);
    const wHi = clamp((luma1 - pivot) / Math.max(0.15, 1 - pivot), 0, 1);
    if (st.shadowStrength > 0 && wSh > 0.001) {
      const [sr, sg, sb] = hexToRgbNorm(st.shadowHex);
      const a = (st.shadowStrength / 100) * 0.38 * wSh;
      r = r * (1 - a) + sr * a;
      g = g * (1 - a) + sg * a;
      b = b * (1 - a) + sb * a;
    }
    if (st.highlightStrength > 0 && wHi > 0.001) {
      const [hr, hg, hb] = hexToRgbNorm(st.highlightHex);
      const a = (st.highlightStrength / 100) * 0.38 * wHi;
      r = r * (1 - a) + hr * a;
      g = g * (1 - a) + hg * a;
      b = b * (1 - a) + hb * a;
    }
  }

  // 14. Saturation & Adaptive Vibrance
  if (p.saturation !== 0 || p.vibrance !== 0) {
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const curSat = maxC - minC;
    const satScale = 1 + p.saturation / 100;
    const vibScale = 1 + (p.vibrance / 100) * (1 - curSat);
    const total = Math.max(0, satScale * vibScale);
    r = clamp(l + (r - l) * total, 0, 1);
    g = clamp(l + (g - l) * total, 0, 1);
    b = clamp(l + (b - l) * total, 0, 1);
  }

  // 15. Optional Monochrome conversion
  if (p.monoWeight && p.monoWeight > 0) {
    const mw = clamp(p.monoWeight, 0, 1);
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = r * (1 - mw) + gray * mw;
    g = g * (1 - mw) + gray * mw;
    b = b * (1 - mw) + gray * mw;
  }

  // 16. 3D LUT blending
  if (p.lut && p.lut.strength > 0 && p.lut.size >= 2) {
    const [lr, lg, lb] = sampleLut3D(p.lut, r, g, b);
    const a = clamp(p.lut.strength / 100, 0, 1);
    r = r * (1 - a) + lr * a;
    g = g * (1 - a) + lg * a;
    b = b * (1 - a) + lb * a;
  }

  // 17. Fade (matte black floor lift)
  if (p.fade > 0) {
    const lift = (p.fade / 100) * 0.22;
    const scale = 1 - lift * 0.55;
    r = clamp(lift + r * scale, 0, 1);
    g = clamp(lift + g * scale, 0, 1);
    b = clamp(lift + b * scale, 0, 1);
  }

  return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
}

/**
 * Baked 17x17x17 RGB LUT cache for instant 60fps per-pixel canvas grading.
 */
const BAKED_LUT_SIZE = 17;
const bakedLutCache = new Map<string, Uint8Array>();
const MAX_BAKED_CACHE = 48;

function getBakedLut(filter: FilterPreset, intensity: number): Uint8Array {
  const q = Math.round(clampFilterIntensity(intensity) * 100);
  const key = `${filter.id}:${q}:${filter.params.lut?.id ?? ''}`;
  const cached = bakedLutCache.get(key);
  if (cached) {
    // Refresh LRU order
    bakedLutCache.delete(key);
    bakedLutCache.set(key, cached);
    return cached;
  }

  const p = scaleFilterParams(filter.params, q / 100);
  const n = BAKED_LUT_SIZE;
  const table = new Uint8Array(n * n * n * 3);
  const denom = n - 1;
  let ptr = 0;
  for (let bi = 0; bi < n; bi++) {
    const b = bi / denom;
    for (let gi = 0; gi < n; gi++) {
      const g = gi / denom;
      for (let ri = 0; ri < n; ri++) {
        const r = ri / denom;
        const [or, og, ob] = evaluateColorPixel(r, g, b, p);
        table[ptr++] = Math.round(or * 255);
        table[ptr++] = Math.round(og * 255);
        table[ptr++] = Math.round(ob * 255);
      }
    }
  }

  if (bakedLutCache.size >= MAX_BAKED_CACHE) {
    const oldest = bakedLutCache.keys().next().value;
    if (oldest) bakedLutCache.delete(oldest);
  }
  bakedLutCache.set(key, table);
  return table;
}

export function clearBakedLutCache(): void {
  bakedLutCache.clear();
}

function fastGrainNoise(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n & 0x7fffffff) / 0x7fffffff) * 2 - 1;
}

/**
 * Pure, deterministic RGBA pixel processor usable in both browser Canvas2D and Node unit tests.
 * Processes all 22 parameters via baked 3D LUT + optional sharpness unsharp mask + grain + vignette + VHS scanlines.
 */
export function processFilterPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  filter: FilterPreset,
  intensity = 1,
  seed = 1
): Uint8ClampedArray {
  const k = clampFilterIntensity(intensity);
  if (!filter || filter.id === 'none' || k <= 0.001) return data;

  const p = scaleFilterParams(filter.params, k);
  const lut = getBakedLut(filter, k);
  const n = BAKED_LUT_SIZE;
  const maxIdx = n - 1;
  const scaleIdx = maxIdx / 255;

  // Pass 1: Fast baked 17^3 trilinear color LUT
  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    const alpha = data[i + 3];
    if (alpha === 0) continue;

    const rr = data[i] * scaleIdx;
    const gg = data[i + 1] * scaleIdx;
    const bb = data[i + 2] * scaleIdx;

    const r0 = rr | 0;
    const g0 = gg | 0;
    const b0 = bb | 0;
    const r1 = r0 < maxIdx ? r0 + 1 : maxIdx;
    const g1 = g0 < maxIdx ? g0 + 1 : maxIdx;
    const b1 = b0 < maxIdx ? b0 + 1 : maxIdx;
    const fr = rr - r0;
    const fg = gg - g0;
    const fb = bb - b0;

    const strideG = n * 3;
    const strideB = n * n * 3;

    const i000 = b0 * strideB + g0 * strideG + r0 * 3;
    const i100 = b0 * strideB + g0 * strideG + r1 * 3;
    const i010 = b0 * strideB + g1 * strideG + r0 * 3;
    const i110 = b0 * strideB + g1 * strideG + r1 * 3;
    const i001 = b1 * strideB + g0 * strideG + r0 * 3;
    const i101 = b1 * strideB + g0 * strideG + r1 * 3;
    const i011 = b1 * strideB + g1 * strideG + r0 * 3;
    const i111 = b1 * strideB + g1 * strideG + r1 * 3;

    for (let c = 0; c < 3; c++) {
      const c00 = lut[i000 + c] + (lut[i100 + c] - lut[i000 + c]) * fr;
      const c10 = lut[i010 + c] + (lut[i110 + c] - lut[i010 + c]) * fr;
      const c01 = lut[i001 + c] + (lut[i101 + c] - lut[i001 + c]) * fr;
      const c11 = lut[i011 + c] + (lut[i111 + c] - lut[i011 + c]) * fr;
      const c0 = c00 + (c10 - c00) * fg;
      const c1 = c01 + (c11 - c01) * fg;
      const out = c0 + (c1 - c0) * fb;
      data[i + c] = out < 0 ? 0 : out > 255 ? 255 : Math.round(out);
    }
  }

  // Pass 2: Unsharp mask convolution for real Sharpness (when > 2)
  if (p.sharpness > 2 && width >= 3 && height >= 3) {
    const amount = (p.sharpness / 100) * 0.85;
    const src = new Uint8ClampedArray(data);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;
        if (src[idx + 3] === 0) continue;
        const up = idx - width * 4;
        const dn = idx + width * 4;
        const lf = idx - 4;
        const rt = idx + 4;
        for (let c = 0; c < 3; c++) {
          const avg = (src[up + c] + src[dn + c] + src[lf + c] + src[rt + c]) * 0.25;
          const v = src[idx + c] + (src[idx + c] - avg) * amount;
          data[idx + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
        }
      }
    }
  }

  // Pass 3: Analog Film Grain + Vignette + VHS scanlines
  const hasGrain = p.grain > 1;
  const hasVig = p.vignette > 1;
  const hasVhs = (p.vhsArtifacts ?? 0) > 2;
  if (hasGrain || hasVig || hasVhs) {
    const gAmp = (p.grain / 100) * 34;
    const vStrength = (p.vignette / 100) * 0.72;
    const vhsStrength = ((p.vhsArtifacts ?? 0) / 100) * 0.24;
    const halfW = width * 0.5;
    const halfH = height * 0.5;
    const invMaxDist = 1 / Math.max(1, Math.hypot(halfW, halfH));
    const vhsShift = hasVhs ? Math.max(1, Math.round(width * 0.008)) : 0;
    const srcForVhs = hasVhs ? new Uint8ClampedArray(data) : null;

    for (let y = 0; y < height; y++) {
      const scanDark = hasVhs && (y % 3 === 0) ? 1 - vhsStrength * 0.65 : 1;
      const dy = y - halfH;
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] === 0) continue;
        let r = data[idx];
        let g = data[idx + 1];
        let b = data[idx + 2];

        if (srcForVhs) {
          const rx = Math.min(width - 1, x + vhsShift);
          const bx = Math.max(0, x - vhsShift);
          const rIdx = (y * width + rx) * 4;
          const bIdx = (y * width + bx) * 4;
          r = r * (1 - vhsStrength) + srcForVhs[rIdx] * vhsStrength;
          b = b * (1 - vhsStrength) + srcForVhs[bIdx + 2] * vhsStrength;
          r *= scanDark;
          g *= scanDark;
          b *= scanDark;
        }

        if (hasGrain) {
          const nVal = fastGrainNoise(x, y, seed) * gAmp;
          r += nVal;
          g += nVal;
          b += nVal;
        }

        if (hasVig) {
          const dx = x - halfW;
          const d = Math.hypot(dx, dy) * invMaxDist;
          const t = clamp((d - 0.36) / 0.64, 0, 1);
          const mult = 1 - t * t * vStrength;
          r *= mult;
          g *= mult;
          b *= mult;
        }

        data[idx] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
        data[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
        data[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
      }
    }
  }

  return data;
}

/**
 * Generates a lightweight CSS filter string approximating the preset at the given intensity.
 * Useful as instant fallback or GPU hint.
 */
export function buildFilterCssApprox(filter: FilterPreset, intensity = 1): string {
  const k = clampFilterIntensity(intensity);
  if (!filter || filter.id === 'none' || k <= 0.001) return 'none';
  const p = scaleFilterParams(filter.params, k);
  const parts: string[] = [];
  const br = 1 + p.brightness / 200 + p.exposure / 160;
  const ct = 1 + p.contrast / 120 + p.clarity / 260;
  const sat = p.monoWeight && p.monoWeight > 0.9 ? 0 : Math.max(0, 1 + p.saturation / 100 + p.vibrance / 160);
  if (Math.abs(br - 1) > 0.01) parts.push(`brightness(${clamp(br, 0.2, 2.4).toFixed(3)})`);
  if (Math.abs(ct - 1) > 0.01) parts.push(`contrast(${clamp(ct, 0.2, 2.6).toFixed(3)})`);
  if (Math.abs(sat - 1) > 0.01) parts.push(`saturate(${clamp(sat, 0, 2.6).toFixed(3)})`);
  if (p.monoWeight && p.monoWeight > 0.05) parts.push(`grayscale(${clamp(p.monoWeight, 0, 1).toFixed(2)})`);
  if (Math.abs(p.hue) > 0.5) parts.push(`hue-rotate(${p.hue.toFixed(1)}deg)`);
  if (p.temperature > 15) parts.push(`sepia(${clamp((p.temperature / 100) * 0.45, 0, 0.65).toFixed(2)})`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Applies a filter directly onto a rectangular region of a CanvasRenderingContext2D.
 * Uses cached 17^3 baked LUT pixel grading in-place.
 */
export function applyFilterToCanvasRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  filter: FilterPreset | undefined,
  intensity = 1,
  seed = 1
): void {
  const k = clampFilterIntensity(intensity);
  if (!filter || filter.id === 'none' || k <= 0.001) return;
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const sx = Math.round(x);
  const sy = Math.round(y);
  try {
    const img = ctx.getImageData(sx, sy, w, h);
    processFilterPixels(img.data, w, h, filter, k, seed);
    ctx.putImageData(img, sx, sy);
  } catch {
    // Graceful fallback if canvas is tainted or getImageData unavailable
  }
}

/**
 * Applies a filter directly inside a clip's local transformed draw call by rendering
 * the source content into a reusable offscreen scratch canvas, running the real 22-parameter
 * 3D LUT + sharpness/grain/vignette engine, and drawing the graded result onto targetCtx.
 */
let scratchFilterCanvas: HTMLCanvasElement | null = null;

function getScratchFilterCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!scratchFilterCanvas) {
    scratchFilterCanvas = document.createElement('canvas');
  }
  const tw = Math.max(1, Math.round(w));
  const th = Math.max(1, Math.round(h));
  if (scratchFilterCanvas.width !== tw || scratchFilterCanvas.height !== th) {
    scratchFilterCanvas.width = tw;
    scratchFilterCanvas.height = th;
  }
  return scratchFilterCanvas;
}

export function drawFilteredMediaLayer(
  targetCtx: CanvasRenderingContext2D,
  filter: FilterPreset,
  intensity: number,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  drawSource: (ctx: CanvasRenderingContext2D) => void,
  seed = 1
): boolean {
  const k = clampFilterIntensity(intensity);
  if (!filter || filter.id === 'none' || k <= 0.001) return false;

  // Keep processing crisp and fast on mobile by capping the scratch buffer at 540px max side
  // when rendering full-HD previews; small thumbnails render at exact pixel dimensions.
  const maxDim = 540;
  const scale = Math.min(1, maxDim / Math.max(boxW, boxH, 1));
  const pw = Math.max(2, Math.round(boxW * scale));
  const ph = Math.max(2, Math.round(boxH * scale));

  const scratch = getScratchFilterCanvas(pw, ph);
  const sCtx = scratch?.getContext('2d', { willReadFrequently: true });
  if (!scratch || !sCtx) return false;

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, pw, ph);
  // Shift source drawing so (-boxW/2, -boxH/2) lands at (0, 0) scaled by `scale`
  sCtx.scale(scale, scale);
  sCtx.translate(-boxX, -boxY);
  drawSource(sCtx);
  sCtx.restore();

  try {
    const img = sCtx.getImageData(0, 0, pw, ph);
    processFilterPixels(img.data, pw, ph, filter, k, seed);
    sCtx.putImageData(img, 0, 0);
    targetCtx.drawImage(scratch, boxX, boxY, boxW, boxH);
    return true;
  } catch {
    return false;
  }
}

/**
 * Queries, searches, and sorts filters by category, favorites, recents, and sort mode.
 */
export function queryFilters(
  allFilters: FilterPreset[],
  options: {
    category: 'All' | 'Favorites' | 'Recent' | FilterCategory;
    search: string;
    sort: FilterSortMode;
    favorites: string[];
    recents: string[];
    includeLegacy?: boolean;
  }
): FilterPreset[] {
  const { category, search, sort, favorites, recents, includeLegacy = false } = options;
  const favSet = new Set(favorites);
  const recentOrder = new Map(recents.map((id, idx) => [id, idx]));
  const q = search.trim().toLowerCase();

  let list = allFilters.filter((f) => {
    if (f.id === 'none') return false;
    if (f.legacyAlias && !includeLegacy) return false;

    if (!q) {
      if (category === 'Favorites' && !favSet.has(f.id)) return false;
      if (category === 'Recent' && !recentOrder.has(f.id)) return false;
      if (
        category !== 'All' &&
        category !== 'Favorites' &&
        category !== 'Recent' &&
        !f.categories.includes(category)
      ) {
        return false;
      }
      return true;
    }
    const hay = [
      f.id,
      f.name,
      f.description,
      f.primaryCategory,
      f.era ?? '',
      ...f.categories,
      ...(f.tags ?? []),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  if (category === 'Recent' && sort === 'featured') {
    list = [...list].sort((a, b) => (recentOrder.get(a.id) ?? 999) - (recentOrder.get(b.id) ?? 999));
    return list;
  }

  switch (sort) {
    case 'name-asc':
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return [...list].sort((a, b) => b.name.localeCompare(a.name));
    case 'category':
      return [...list].sort(
        (a, b) =>
          a.primaryCategory.localeCompare(b.primaryCategory) || a.name.localeCompare(b.name)
      );
    case 'favorites':
      return [...list].sort((a, b) => {
        const fa = favSet.has(a.id) ? 0 : 1;
        const fb = favSet.has(b.id) ? 0 : 1;
        return fa - fb || a.name.localeCompare(b.name);
      });
    case 'recent':
      return [...list].sort(
        (a, b) => (recentOrder.get(a.id) ?? 9999) - (recentOrder.get(b.id) ?? 9999)
      );
    case 'featured':
    default:
      return list;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
