import type { BlendMode, Clip, EasingType, Keyframe } from '../models/types';
import { getEffectDefinition } from './effectCatalog';
import {
  createDefaultEffectParams,
  EFFECT_PREVIEW_QUALITY_SCALE,
  type EffectDefinition,
  type EffectParams,
  type EffectPreviewQuality,
} from './effectTypes';
import { applyGlitchEffectToFrame } from './glitchFxEngine';

export interface EffectRenderOptions {
  params?: Partial<EffectParams>;
  previewQuality?: EffectPreviewQuality;
  isExport?: boolean;
  /** Internal flag to suppress AI badge overlay on thumbnails/exports */
  suppressModelBadge?: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/** Deterministic PRNG (Mulberry32) so previews and exports match identically */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#22d3ee').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(num)) return [34, 211, 238];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function cubicBezierY(t: number, x1: number, y1: number, x2: number, y2: number): number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let u = clamp(t, 0, 1);
  for (let i = 0; i < 6; i++) {
    const xErr = ((ax * u + bx) * u + cx) * u - t;
    const dx = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(dx) < 1e-5) break;
    u = clamp(u - xErr / dx, 0, 1);
  }
  return ((ay * u + by) * u + cy) * u;
}

function applyEasing(t: number, easing: EasingType, bezier?: [number, number, number, number]): number {
  const u = clamp(t, 0, 1);
  switch (easing) {
    case 'ease-in':
      return u * u;
    case 'ease-out':
      return 1 - (1 - u) * (1 - u);
    case 'ease-in-out':
      return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (u < 1 / d1) return n1 * u * u;
      if (u < 2 / d1) {
        const k = u - 1.5 / d1;
        return n1 * k * k + 0.75;
      }
      if (u < 2.5 / d1) {
        const k = u - 2.25 / d1;
        return n1 * k * k + 0.9375;
      }
      const k = u - 2.625 / d1;
      return n1 * k * k + 0.984375;
    }
    case 'bezier':
      if (bezier) return cubicBezierY(u, bezier[0], bezier[1], bezier[2], bezier[3]);
      return u;
    default:
      return u;
  }
}

function interpolatePropKeyframes(kfs: Keyframe[], property: Keyframe['property'], localTime: number, fallback: number): number {
  const matching = kfs.filter((k) => k.property === property).sort((a, b) => a.timeOffset - b.timeOffset);
  if (matching.length === 0) return fallback;
  if (localTime <= matching[0].timeOffset) return matching[0].value;
  if (localTime >= matching[matching.length - 1].timeOffset) return matching[matching.length - 1].value;
  for (let i = 0; i < matching.length - 1; i++) {
    const a = matching[i];
    const b = matching[i + 1];
    if (localTime >= a.timeOffset && localTime <= b.timeOffset) {
      const span = Math.max(1e-5, b.timeOffset - a.timeOffset);
      const frac = applyEasing((localTime - a.timeOffset) / span, a.easing, a.bezier);
      return a.value + (b.value - a.value) * frac;
    }
  }
  return fallback;
}

/** Resolve full animated effect parameters at a clip-local timestamp */
export function resolveEffectParamsAtTime(
  clip: Pick<Clip, 'effectIntensity' | 'effectParams' | 'keyframes' | 'transform'>,
  def: EffectDefinition,
  localTime: number,
): EffectParams {
  const merged = createDefaultEffectParams({
    ...def.defaultParams,
    ...(clip.effectParams ?? {}),
  });
  if (clip.effectIntensity !== undefined && Number.isFinite(clip.effectIntensity)) {
    merged.intensity = clamp(clip.effectIntensity, 0, 2);
  }
  const kfs = clip.keyframes ?? [];
  if (kfs.length > 0) {
    merged.intensity = clamp(interpolatePropKeyframes(kfs, 'intensity', localTime, merged.intensity), 0, 2);
    merged.blur = clamp(interpolatePropKeyframes(kfs, 'blur', localTime, merged.blur), 0, 100);
    merged.brightness = clamp(interpolatePropKeyframes(kfs, 'brightness', localTime, merged.brightness), -100, 100);
    merged.glowStrength = clamp(interpolatePropKeyframes(kfs, 'glowStrength', localTime, merged.glowStrength), 0, 100);
    merged.particleDensity = clamp(interpolatePropKeyframes(kfs, 'particleDensity', localTime, merged.particleDensity), 0, 100);
    merged.speed = clamp(interpolatePropKeyframes(kfs, 'speed', localTime, merged.speed), 0, 2);
    merged.opacity = clamp(interpolatePropKeyframes(kfs, 'opacity', localTime, merged.opacity), 0, 1);
    merged.posX = clamp(interpolatePropKeyframes(kfs, 'x', localTime, merged.posX), -1, 1);
    merged.posY = clamp(interpolatePropKeyframes(kfs, 'y', localTime, merged.posY), -1, 1);
    merged.scale = clamp(interpolatePropKeyframes(kfs, 'scaleX', localTime, merged.scale), 0, 2);
    merged.rotation = clamp(interpolatePropKeyframes(kfs, 'rotation', localTime, merged.rotation), -360, 360);
  }
  return merged;
}

function mapBlendMode(bm: BlendMode | undefined): GlobalCompositeOperation {
  switch (bm) {
    case 'screen':
      return 'screen';
    case 'multiply':
      return 'multiply';
    case 'overlay':
      return 'overlay';
    case 'add':
      return 'lighter';
    case 'soft-light':
      return 'soft-light';
    default:
      return 'source-over';
  }
}

function bilinearSample(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  sx: number,
  sy: number,
): [number, number, number, number] {
  const cx = clamp(sx, 0, w - 1);
  const cy = clamp(sy, 0, h - 1);
  const x0 = cx | 0;
  const y0 = cy | 0;
  const x1 = x0 + 1 < w ? x0 + 1 : x0;
  const y1 = y0 + 1 < h ? y0 + 1 : y0;
  const fx = cx - x0;
  const fy = cy - y0;
  const i00 = (y0 * w + x0) * 4;
  const i10 = (y0 * w + x1) * 4;
  const i01 = (y1 * w + x0) * 4;
  const i11 = (y1 * w + x1) * 4;
  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;
  return [
    src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11,
    src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11,
    src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11,
    src[i00 + 3] * w00 + src[i10 + 3] * w10 + src[i01 + 3] * w01 + src[i11 + 3] * w11,
  ];
}

function lumaAt(src: Uint8ClampedArray, w: number, h: number, x: number, y: number): number {
  const cx = clamp(x, 0, w - 1) | 0;
  const cy = clamp(y, 0, h - 1) | 0;
  const i = (cy * w + cx) * 4;
  return 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2];
}

function adjustSatContrastBright(
  r: number,
  g: number,
  b: number,
  brightDelta: number,
  contrastFactor: number,
  satFactor: number,
): [number, number, number] {
  let rr = (r + brightDelta - 128) * contrastFactor + 128;
  let gg = (g + brightDelta - 128) * contrastFactor + 128;
  let bb = (b + brightDelta - 128) * contrastFactor + 128;
  const lum = 0.299 * rr + 0.587 * gg + 0.114 * bb;
  rr = lum + (rr - lum) * satFactor;
  gg = lum + (gg - lum) * satFactor;
  bb = lum + (bb - lum) * satFactor;
  return [rr, gg, bb];
}

function rotateHue(r: number, g: number, b: number, angleRad: number): [number, number, number] {
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const sq = Math.sqrt(1 / 3);
  return [
    r * (cosA + (1 - cosA) / 3) + g * ((1 - cosA) / 3 - sq * sinA) + b * ((1 - cosA) / 3 + sq * sinA),
    r * ((1 - cosA) / 3 + sq * sinA) + g * (cosA + (1 - cosA) / 3) + b * ((1 - cosA) / 3 - sq * sinA),
    r * ((1 - cosA) / 3 - sq * sinA) + g * ((1 - cosA) / 3 + sq * sinA) + b * (cosA + (1 - cosA) / 3),
  ];
}

function boxBlurCopy(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const rad = Math.max(1, Math.min(6, radius | 0));
  const tmp = new Uint8ClampedArray(src.length);
  const dst = new Uint8ClampedArray(src.length);
  const win = rad * 2 + 1;
  // Horizontal pass
  for (let y = 0; y < h; y++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let k = -rad; k <= rad; k++) {
      const cx = clamp(k, 0, w - 1);
      const i = (y * w + cx) * 4;
      sr += src[i];
      sg += src[i + 1];
      sb += src[i + 2];
      sa += src[i + 3];
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      tmp[o] = sr / win;
      tmp[o + 1] = sg / win;
      tmp[o + 2] = sb / win;
      tmp[o + 3] = sa / win;
      const xOut = clamp(x - rad, 0, w - 1);
      const xIn = clamp(x + rad + 1, 0, w - 1);
      const io = (y * w + xOut) * 4;
      const ii = (y * w + xIn) * 4;
      sr += src[ii] - src[io];
      sg += src[ii + 1] - src[io + 1];
      sb += src[ii + 2] - src[io + 2];
      sa += src[ii + 3] - src[io + 3];
    }
  }
  // Vertical pass
  for (let x = 0; x < w; x++) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sa = 0;
    for (let k = -rad; k <= rad; k++) {
      const cy = clamp(k, 0, h - 1);
      const i = (cy * w + x) * 4;
      sr += tmp[i];
      sg += tmp[i + 1];
      sb += tmp[i + 2];
      sa += tmp[i + 3];
    }
    for (let y = 0; y < h; y++) {
      const o = (y * w + x) * 4;
      dst[o] = sr / win;
      dst[o + 1] = sg / win;
      dst[o + 2] = sb / win;
      dst[o + 3] = sa / win;
      const yOut = clamp(y - rad, 0, h - 1);
      const yIn = clamp(y + rad + 1, 0, h - 1);
      const io = (yOut * w + x) * 4;
      const ii = (yIn * w + x) * 4;
      sr += tmp[ii] - tmp[io];
      sg += tmp[ii + 1] - tmp[io + 1];
      sb += tmp[ii + 2] - tmp[io + 2];
      sa += tmp[ii + 3] - tmp[io + 3];
    }
  }
  return dst;
}

/**
 * Pure pixel-space processor usable in both browser Canvas2D and headless Node tests.
 * Modifies `data` in place. Strictly guarantees:
 * - intensity === 0 or opacity === 0 => exact identity (no bytes modified)
 * - ai-model family => exact identity (never fakes generative AI with CSS filters)
 * - all output channels finite and clamped to 0..255
 */
export function applyEffectPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  def: EffectDefinition,
  params: EffectParams,
  timeSec: number,
): void {
  const intensity = clamp(params.intensity, 0, 2);
  const opacity = clamp(params.opacity, 0, 1);
  if (intensity <= 0.0001 || opacity <= 0.0001) return;
  if (def.family === 'ai-model' || def.availability === 'requires-model') return;

  const strength = intensity; // 0..2
  const mix = clamp(strength * opacity, 0, 1);
  const src = new Uint8ClampedArray(data);
  const [ar, ag, ab] = parseHexRgb(params.color || def.accentHex);
  const spd = Math.max(0.05, params.speed);
  const t = timeSec * spd;
  const cx = w * (0.5 + params.posX * 0.35);
  const cy = h * (0.5 + params.posY * 0.35);
  const maxR = Math.max(1, Math.hypot(w, h) * 0.5);
  const brightDelta = params.brightness * 1.1 * strength;
  const contrastFactor = Math.max(0.25, 1 + (params.contrast / 100) * 0.85 * strength);
  const satFactor = Math.max(0, 1 + (params.saturation / 100) * 0.9 * strength);
  const fam = def.family;
  const v = def.variant;

  // 1) Distortion / UV warps & Lens optics & Funny Faces
  if (
    fam === 'distortion-warp' ||
    fam === 'body-funny' ||
    (fam === 'lens-optics' && (v === 'fisheye' || v === 'wide-angle' || v === 'barrel-warp' || v === 'chromatic-edge' || v === 'prism-split'))
  ) {
    const mot = Math.max(0.15, params.motionStrength / 50) * strength;
    const sc = Math.max(0.3, params.scale);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sx = x;
        let sy = y;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        const nd = dist / maxR;

        if (v === 'fisheye' || v === 'barrel-warp' || v === 'bubble-head') {
          const k = (v === 'bubble-head' ? 0.85 : v === 'fisheye' ? 0.72 : 0.45) * strength * sc;
          const rNew = nd * Math.pow(Math.max(0.001, nd), k * 0.5);
          const f = nd > 0.0001 ? rNew / nd : 1;
          sx = cx + dx * f;
          sy = cy + dy * f;
        } else if (v === 'wide-angle') {
          const f = 1 + 0.35 * strength * sc * nd * nd;
          sx = cx + dx / f;
          sy = cy + dy / f;
        } else if (v === 'wave' || v === 'wave-mirror' || v === 'wave-face' || v === 'ocean-waves') {
          const amp = (v === 'wave-face' ? 0.035 : 0.028) * w * mot;
          sx = x + Math.sin(y * 0.065 + t * 4.5) * amp;
          sy = y + Math.cos(x * 0.055 + t * 3.1) * amp * 0.4;
          if (v === 'wave-mirror' && x > w * 0.5) sx = w - sx;
        } else if (v === 'ripple') {
          const rip = Math.sin(dist * 0.14 - t * 6.5) * 0.024 * Math.min(w, h) * mot * Math.max(0.1, 1 - nd * 0.65);
          const ang = Math.atan2(dy, dx);
          sx = x + Math.cos(ang) * rip;
          sy = y + Math.sin(ang) * rip;
        } else if (v === 'twist' || v === 'swirl' || v === 'vortex') {
          const rad = (v === 'vortex' ? 1.8 : 1.1) * (1 - clamp(nd, 0, 1)) * mot * (v === 'vortex' ? 2.1 : 1.3);
          const ang = Math.atan2(dy, dx) + rad * Math.sin(t * 1.4 + 0.5);
          sx = cx + Math.cos(ang) * dist;
          sy = cy + Math.sin(ang) * dist;
        } else if (v === 'liquid' || v === 'jelly' || v === 'elastic') {
          const amp = 0.025 * Math.min(w, h) * mot;
          sx = x + Math.sin(y * 0.08 + t * 4) * Math.cos(x * 0.04 + t * 2) * amp;
          sy = y + Math.cos(x * 0.08 + t * 3.5) * Math.sin(y * 0.04 - t * 2.5) * amp;
        } else if (v === 'melt') {
          const colWave = Math.sin(x * 0.09 + params.seed * 0.1) * 0.5 + 0.5;
          sy = y - colWave * (y / h) * h * 0.22 * mot;
        } else if (v === 'heat-haze') {
          const amp = 0.015 * w * mot;
          sx = x + Math.sin(y * 0.18 + t * 9) * amp;
        } else if (v === 'warp') {
          const f = 1 + Math.sin(nd * 5 - t * 3) * 0.18 * mot;
          sx = cx + dx * f;
          sy = cy + dy * f;
        } else if (v === 'stretch' || v === 'wide-face' || v === 'tall-face' || v === 'stretch-face') {
          const sxFac = v === 'wide-face' ? 1 - 0.38 * clamp(strength, 0, 1.5) : 1 + 0.25 * Math.sin(t * 3) * mot;
          const syFac = v === 'tall-face' ? 1 - 0.38 * clamp(strength, 0, 1.5) : 1 - 0.15 * Math.sin(t * 3) * mot;
          const mask = Math.max(0, 1 - nd * 1.15);
          sx = cx + dx * (1 + (sxFac - 1) * mask);
          sy = cy + dy * (1 + (syFac - 1) * mask);
        } else if (v === 'bulge') {
          const mask = Math.max(0, 1 - nd * 1.3);
          const f = 1 - 0.5 * mask * clamp(strength, 0, 1.6);
          sx = cx + dx * f;
          sy = cy + dy * f;
        } else if (v === 'pinch' || v === 'tiny-face') {
          const mask = Math.max(0, 1 - nd * 1.25);
          const f = 1 + 0.65 * mask * clamp(strength, 0, 1.6);
          sx = cx + dx * f;
          sy = cy + dy * f;
        } else if (v === 'mirror-warp') {
          sx = x < w * 0.5 ? x : w - x;
          sy = y + Math.sin(sx * 0.08 + t * 4) * 0.025 * h * mot;
        } else if (v === 'wobble' || v === 'cartoon-warp') {
          const wob = Math.sin(t * 7 + y * 0.05) * 0.03 * w * mot;
          sx = x + wob;
          sy = y + Math.cos(t * 6 + x * 0.05) * 0.02 * h * mot;
        } else if (v === 'pixel-warp') {
          const step = Math.max(2, Math.round(4 + 8 * clamp(strength, 0, 1.8)));
          sx = Math.floor(x / step) * step + Math.sin(y * 0.06 + t * 3) * step;
          sy = Math.floor(y / step) * step;
        } else if (v === 'big-eyes') {
          const e1x = cx - w * 0.14;
          const e2x = cx + w * 0.14;
          const ey = cy - h * 0.08;
          const er = Math.min(w, h) * 0.2;
          const d1 = Math.hypot(x - e1x, y - ey);
          const d2 = Math.hypot(x - e2x, y - ey);
          if (d1 < er) {
            const f = 1 - 0.48 * (1 - d1 / er) * clamp(strength, 0, 1.6);
            sx = e1x + (x - e1x) * f;
            sy = ey + (y - ey) * f;
          } else if (d2 < er) {
            const f = 1 - 0.48 * (1 - d2 / er) * clamp(strength, 0, 1.6);
            sx = e2x + (x - e2x) * f;
            sy = ey + (y - ey) * f;
          }
        } else if (v === 'alien-face' || v === 'fish-face') {
          const upper = y < cy ? 1 : -1;
          const mask = Math.max(0, 1 - nd * 1.15);
          const f = v === 'alien-face' ? (upper > 0 ? 1 - 0.35 * mask * mot : 1 + 0.45 * mask * mot) : 1 + 0.4 * Math.sin(nd * 6) * mask * mot;
          sx = cx + dx * f;
          sy = cy + dy;
        }

        const i = (y * w + x) * 4;
        if (v === 'chromatic-edge' || v === 'prism-split') {
          const off = Math.max(1, 0.018 * w * strength * sc * (0.4 + nd));
          const [rr] = bilinearSample(src, w, h, sx + off, sy);
          const [, gg] = bilinearSample(src, w, h, sx, sy);
          const [, , bb, aa] = bilinearSample(src, w, h, sx - off, sy);
          data[i] = clampByte(src[i] + (rr - src[i]) * mix);
          data[i + 1] = clampByte(src[i + 1] + (gg - src[i + 1]) * mix);
          data[i + 2] = clampByte(src[i + 2] + (bb - src[i + 2]) * mix);
          data[i + 3] = clampByte(aa);
        } else {
          const [rr, gg, bb, aa] = bilinearSample(src, w, h, sx, sy);
          let nr = rr;
          let ng = gg;
          let nb = bb;
          if (v === 'alien-face') {
            ng = ng + 28 * clamp(strength, 0, 1.5);
            nb = nb + 12 * clamp(strength, 0, 1.5);
          }
          data[i] = clampByte(src[i] + (nr - src[i]) * mix);
          data[i + 1] = clampByte(src[i + 1] + (ng - src[i + 1]) * mix);
          data[i + 2] = clampByte(src[i + 2] + (nb - src[i + 2]) * mix);
          data[i + 3] = clampByte(aa);
        }
      }
    }
    return;
  }

  // 2) Cartoon / Sketch / Halftone / Duotone / Pixelate / Posterize
  if (fam === 'cartoon-art') {
    if (v === 'pixelate') {
      const blk = Math.max(2, Math.round(3 + 10 * strength));
      for (let y = 0; y < h; y += blk) {
        for (let x = 0; x < w; x += blk) {
          const si = (Math.min(h - 1, y + (blk >> 1)) * w + Math.min(w - 1, x + (blk >> 1))) * 4;
          const rr = src[si];
          const gg = src[si + 1];
          const bb = src[si + 2];
          for (let py = y; py < Math.min(h, y + blk); py++) {
            for (let px = x; px < Math.min(w, x + blk); px++) {
              const di = (py * w + px) * 4;
              data[di] = clampByte(src[di] + (rr - src[di]) * mix);
              data[di + 1] = clampByte(src[di + 1] + (gg - src[di + 1]) * mix);
              data[di + 2] = clampByte(src[di + 2] + (bb - src[di + 2]) * mix);
            }
          }
        }
      }
      return;
    }

    const levels = v === 'posterize' ? 4 : v === 'pop-art' ? 3 : v === 'comic-book' || v === 'comic-dots' ? 5 : 6;
    const step = 255 / Math.max(1, levels - 1);
    const edgeThresh = v === 'ink-outline' ? 42 : v === 'sketch' || v === 'pencil' ? 28 : 55;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = src[i];
        const g = src[i + 1];
        const b = src[i + 2];
        const gx =
          -lumaAt(src, w, h, x - 1, y - 1) - 2 * lumaAt(src, w, h, x - 1, y) - lumaAt(src, w, h, x - 1, y + 1) +
          lumaAt(src, w, h, x + 1, y - 1) + 2 * lumaAt(src, w, h, x + 1, y) + lumaAt(src, w, h, x + 1, y + 1);
        const gy =
          -lumaAt(src, w, h, x - 1, y - 1) - 2 * lumaAt(src, w, h, x, y - 1) - lumaAt(src, w, h, x + 1, y - 1) +
          lumaAt(src, w, h, x - 1, y + 1) + 2 * lumaAt(src, w, h, x, y + 1) + lumaAt(src, w, h, x + 1, y + 1);
        const mag = Math.hypot(gx, gy);
        let nr = r;
        let ng = g;
        let nb = b;
        if (v === 'sketch' || v === 'pencil') {
          const edge = clamp(255 - mag * 1.15, 0, 255);
          const hatch = v === 'pencil' && (x + y) % 5 === 0 && edge < 185 ? -30 : 0;
          nr = edge + (v === 'sketch' ? 8 : 0) + hatch;
          ng = edge + (v === 'sketch' ? 5 : 0) + hatch;
          nb = edge - (v === 'sketch' ? 4 : 0) + hatch;
        } else if (v === 'ink-outline') {
          const ink = mag > edgeThresh ? 15 : 246;
          nr = ink;
          ng = ink;
          nb = ink;
        } else if (v === 'duotone') {
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          nr = 22 + lum * (ar - 22);
          ng = 16 + lum * (ag - 16);
          nb = 38 + lum * (ab - 38);
        } else if (v === 'halftone' || v === 'comic-dots') {
          const cell = 6;
          const ox = (x % cell) - cell * 0.5;
          const oy = (y % cell) - cell * 0.5;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const dotR = (1 - lum) * cell * 0.6;
          const inDot = Math.hypot(ox, oy) < dotR;
          if (v === 'halftone') {
            nr = inDot ? ar * 0.35 : 244;
            ng = inDot ? ag * 0.35 : 240;
            nb = inDot ? ab * 0.35 : 230;
          } else {
            nr = Math.round(r / step) * step * (inDot ? 0.55 : 1.05);
            ng = Math.round(g / step) * step * (inDot ? 0.55 : 1.05);
            nb = Math.round(b / step) * step * (inDot ? 0.55 : 1.05);
          }
        } else if (v === 'watercolor' || v === 'oil-paint') {
          const qr = Math.round(r / 38) * 38;
          const qg = Math.round(g / 38) * 38;
          const qb = Math.round(b / 38) * 38;
          const avg = bilinearSample(src, w, h, x + Math.sin(y * 0.2) * 2, y + Math.cos(x * 0.2) * 2);
          nr = qr * 0.55 + avg[0] * 0.45 + (v === 'watercolor' ? 14 : 0);
          ng = qg * 0.55 + avg[1] * 0.45 + (v === 'watercolor' ? 14 : 0);
          nb = qb * 0.55 + avg[2] * 0.45 + (v === 'watercolor' ? 16 : 0);
        } else {
          nr = Math.round(r / step) * step;
          ng = Math.round(g / step) * step;
          nb = Math.round(b / step) * step;
          const [sr, sg, sb] = adjustSatContrastBright(nr, ng, nb, 0, v === 'pop-art' ? 1.35 : 1.15, v === 'anime' ? 1.38 : 1.28);
          nr = sr;
          ng = sg;
          nb = sb;
          if (v !== 'posterize' && mag > edgeThresh) {
            nr *= 0.15;
            ng *= 0.15;
            nb *= 0.18;
          }
        }
        data[i] = clampByte(r + (nr - r) * mix);
        data[i + 1] = clampByte(g + (ng - g) * mix);
        data[i + 2] = clampByte(b + (nb - b) * mix);
      }
    }
    return;
  }

  // 3) Pixel Sort & Digital Glitch slices
  if (fam === 'glitch-digital') {
    if (v === 'pixel-sort') {
      const thresh = 155 - Math.min(90, strength * 40);
      for (let x = 0; x < w; x++) {
        let start = -1;
        for (let y = 0; y <= h; y++) {
          const lum = y < h ? lumaAt(src, w, h, x, y) : 0;
          if (y < h && lum > thresh && start < 0) start = y;
          else if ((y === h || lum <= thresh) && start >= 0) {
            const len = y - start;
            if (len > 3) {
              const seg: Array<[number, number, number, number]> = [];
              for (let k = start; k < y; k++) {
                const i = (k * w + x) * 4;
                seg.push([src[i], src[i + 1], src[i + 2], 0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]]);
              }
              seg.sort((a, b) => a[3] - b[3]);
              for (let k = 0; k < len; k++) {
                const i = ((start + k) * w + x) * 4;
                data[i] = clampByte(src[i] + (seg[k][0] - src[i]) * mix);
                data[i + 1] = clampByte(src[i + 1] + (seg[k][1] - src[i + 1]) * mix);
                data[i + 2] = clampByte(src[i + 2] + (seg[k][2] - src[i + 2]) * mix);
              }
            }
            start = -1;
          }
        }
      }
      return;
    }

    const rnd = mulberry32(params.seed + Math.floor(t * 14));
    const sliceShift = Math.max(1, Math.round(0.03 * w * strength));
    const rowOffsets = new Int32Array(h);
    for (let y = 0; y < h; y++) {
      if (y % 7 === 0 && rnd() < 0.38 * clamp(strength, 0.2, 1.5)) {
        const off = Math.round((rnd() - 0.5) * 2 * sliceShift);
        for (let k = 0; k < 7 && y + k < h; k++) rowOffsets[y + k] = off;
      }
    }
    const chOff = Math.max(1, Math.round(0.015 * w * strength));
    for (let y = 0; y < h; y++) {
      const ro = rowOffsets[y];
      const errBand = v === 'error-screen' && Math.abs((y + Math.floor(t * 60)) % 48) < 10;
      for (let x = 0; x < w; x++) {
        const sx = clamp(x + ro, 0, w - 1);
        const rx = clamp(sx + chOff, 0, w - 1);
        const bx = clamp(sx - chOff, 0, w - 1);
        const i = (y * w + x) * 4;
        let nr = src[(y * w + rx) * 4];
        let ng = src[(y * w + sx) * 4 + 1];
        let nb = src[(y * w + bx) * 4 + 2];
        if (errBand) {
          nr = nr * 0.25;
          ng = ng * 0.35;
          nb = Math.min(255, nb * 0.6 + 150);
        } else if (v === 'corrupt-line' && y % 11 === 0) {
          nr = ar;
          ng = ag;
          nb = ab;
        }
        data[i] = clampByte(src[i] + (nr - src[i]) * mix);
        data[i + 1] = clampByte(src[i + 1] + (ng - src[i + 1]) * mix);
        data[i + 2] = clampByte(src[i + 2] + (nb - src[i + 2]) * mix);
      }
    }
    return;
  }

  // 4) Body Stroke / Outlines / Glowing Lines (Sobel contour trace)
  if (fam === 'body-stroke') {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const gx = Math.abs(lumaAt(src, w, h, x + 1, y) - lumaAt(src, w, h, x - 1, y));
        const gy = Math.abs(lumaAt(src, w, h, x, y + 1) - lumaAt(src, w, h, x, y - 1));
        const edge = clamp((gx + gy) / 95, 0, 1);
        const glow = edge * clamp(0.6 + params.glowStrength / 90, 0.3, 1.8) * strength;
        let er = ar;
        let eg = ag;
        let eb = ab;
        if (v === 'rainbow-outline') {
          const ang = (x / w + y / h + t * 0.6) * Math.PI * 2;
          er = 128 + 127 * Math.sin(ang);
          eg = 128 + 127 * Math.sin(ang + 2.09);
          eb = 128 + 127 * Math.sin(ang + 4.18);
        } else if (v === 'white-outline') {
          er = 255;
          eg = 255;
          eb = 255;
        } else if (v === 'sketch-outline') {
          const inv = 255 - glow * 235;
          data[i] = clampByte(src[i] + (inv - src[i]) * mix);
          data[i + 1] = clampByte(src[i + 1] + (inv - src[i + 1]) * mix);
          data[i + 2] = clampByte(src[i + 2] + (inv - src[i + 2]) * mix);
          continue;
        }
        const alpha = clamp(glow, 0, 1) * opacity;
        data[i] = clampByte(src[i] * (1 - alpha * 0.3) + er * alpha);
        data[i + 1] = clampByte(src[i + 1] * (1 - alpha * 0.3) + eg * alpha);
        data[i + 2] = clampByte(src[i + 2] * (1 - alpha * 0.3) + eb * alpha);
      }
    }
    return;
  }

  // 5) Body Background & Portrait Soft Blur (center kept crisp, edges blurred/dimmed/glowing)
  if (fam === 'body-background' || fam === 'body-portrait' || fam === 'tilt-shift') {
    const blurRad = Math.max(1, Math.round(1 + (params.blur / 24) * clamp(strength, 0.3, 1.8)));
    const blurred = boxBlurCopy(src, w, h, blurRad);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const r = src[i];
        const g = src[i + 1];
        const b = src[i + 2];
        const nd = Math.hypot((x - cx) / (w * 0.52), (y - cy) / (h * 0.55));
        let mask = 0;
        if (fam === 'tilt-shift' || v === 'depth-blur') {
          const band = Math.abs((y - h * (0.5 + params.posY * 0.25)) / (h * 0.28));
          mask = clamp((band - 0.5) * 1.15, 0, 1);
        } else if (fam === 'body-background') {
          mask = clamp((nd - 0.55) * 1.45, 0, 1);
        } else {
          // portrait: gentle skin soften or glow everywhere
          mask = v === 'sharp-portrait' ? 0 : v === 'skin-smooth' || v === 'clean-skin' ? 0.45 : 0.35;
        }
        let nr = r + (blurred[i] - r) * mask;
        let ng = g + (blurred[i + 1] - g) * mask;
        let nb = b + (blurred[i + 2] - b) * mask;

        if (v === 'bg-dim' || v === 'bg-dark') {
          const dim = v === 'bg-dark' ? 0.85 : 0.55;
          nr *= 1 - mask * dim * clamp(strength, 0, 1.4);
          ng *= 1 - mask * dim * clamp(strength, 0, 1.4);
          nb *= 1 - mask * dim * clamp(strength, 0, 1.4);
        } else if (v === 'bg-light') {
          nr = nr + (248 - nr) * mask * 0.55 * clamp(strength, 0, 1.3);
          ng = ng + (250 - ng) * mask * 0.55 * clamp(strength, 0, 1.3);
          nb = nb + (252 - nb) * mask * 0.55 * clamp(strength, 0, 1.3);
        } else if (v === 'bg-color' || v === 'bg-neon' || v === 'bg-glow') {
          nr = nr + (ar - nr) * mask * 0.55 * clamp(strength, 0, 1.4);
          ng = ng + (ag - ng) * mask * 0.55 * clamp(strength, 0, 1.4);
          nb = nb + (ab - nb) * mask * 0.55 * clamp(strength, 0, 1.4);
        } else if (v === 'portrait-glow' || v === 'beauty-light' || v === 'glow-selfie' || v === 'soft-selfie' || v === 'dreamy' || v === 'warm-selfie' || v === 'warm-skin') {
          const warm = v === 'warm-selfie' || v === 'warm-skin' || v === 'portrait-glow';
          nr += (warm ? 18 : 10) * clamp(strength, 0, 1.4);
          ng += (warm ? 10 : 8) * clamp(strength, 0, 1.4);
          nb += (warm ? -4 : 12) * clamp(strength, 0, 1.4);
        } else if (v === 'sharp-portrait') {
          nr = r + (r - blurred[i]) * 1.15 * strength;
          ng = g + (g - blurred[i + 1]) * 1.15 * strength;
          nb = b + (b - blurred[i + 2]) * 1.15 * strength;
        }
        const [sr, sg, sb] = adjustSatContrastBright(nr, ng, nb, brightDelta, contrastFactor, satFactor);
        data[i] = clampByte(r + (sr - r) * mix);
        data[i + 1] = clampByte(g + (sg - g) * mix);
        data[i + 2] = clampByte(b + (sb - b) * mix);
      }
    }
    return;
  }

  // 6) Color / Retro / VHS / CRT / HDR / Hair / Mood / Scene / Hallucination / Flash / Pulse
  const rnd = mulberry32(params.seed + Math.floor(t * 24));
  const hueShiftRad =
    fam === 'color-shift' || v === 'psychedelic'
      ? t * 2.2 * strength
      : v === 'color-waves'
        ? t * 1.8
        : 0;
  const grainAmp =
    fam === 'retro-film' || fam === 'vhs' || fam === 'crt-tv' || fam === 'texture-overlay'
      ? (params.particleDensity / 100) * 34 * clamp(strength, 0, 1.6)
      : 0;

  for (let y = 0; y < h; y++) {
    const scanDip = fam === 'crt-tv' || fam === 'vhs' ? (y % 2 === 0 ? 0.84 : 1.0) : 1.0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let nr = src[i];
      let ng = src[i + 1];
      let nb = src[i + 2];

      if (fam === 'hdr') {
        const lum = (0.299 * nr + 0.587 * ng + 0.114 * nb) / 255;
        const boost = 1 + (0.42 - Math.abs(lum - 0.5) * 0.5) * strength;
        nr = (nr - 128) * boost + 128;
        ng = (ng - 128) * boost + 128;
        nb = (nb - 128) * boost + 128;
      } else if (fam === 'body-hair') {
        const topMask = clamp(1 - y / (h * 0.52), 0, 1);
        const lum = (0.299 * nr + 0.587 * ng + 0.114 * nb) / 255;
        const darkHairMask = topMask * clamp(1.2 - lum * 1.1, 0, 1);
        let hr = ar;
        let hg = ag;
        let hb = ab;
        if (v === 'rainbow') {
          const ang = (x / w) * Math.PI * 2 + t;
          hr = 128 + 127 * Math.sin(ang);
          hg = 128 + 127 * Math.sin(ang + 2.09);
          hb = 128 + 127 * Math.sin(ang + 4.18);
        }
        nr = nr + (hr - nr) * darkHairMask * 0.68 * clamp(strength, 0, 1.4);
        ng = ng + (hg - ng) * darkHairMask * 0.68 * clamp(strength, 0, 1.4);
        nb = nb + (hb - nb) * darkHairMask * 0.68 * clamp(strength, 0, 1.4);
      } else if (v === 'sepia' || v === 'old-film') {
        const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        nr = lum * 1.12;
        ng = lum * 0.94;
        nb = lum * 0.72;
      } else if (v === 'noir-glow' || v === 'dark-silhouette') {
        const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
        const c = v === 'dark-silhouette' ? (lum > 110 ? 235 : 18) : lum;
        nr = c;
        ng = c;
        nb = c + (v === 'noir-glow' ? 8 : 0);
      } else if (v === 'cinematic' || v === 'scene-sunset' || v === 'scene-beach') {
        const lum = (0.299 * nr + 0.587 * ng + 0.114 * nb) / 255;
        nr += (lum > 0.5 ? 24 : -14) * strength;
        ng += (lum > 0.5 ? 6 : 6) * strength;
        nb += (lum > 0.5 ? -18 : 22) * strength;
      } else if (v === 'cold' || v === 'scene-snow' || v === 'scene-city' || v === 'sad' || v === 'mysterious') {
        nr -= 16 * strength;
        ng += 2 * strength;
        nb += 26 * strength;
      } else if (v === 'warm' || v === 'romantic' || v === 'dreamy' || v === 'super8' || v === '8mm' || v === 'vintage-matte' || v === 'kodachrome') {
        nr += 22 * strength;
        ng += 8 * strength;
        nb -= 14 * strength;
      } else if (v === 'scene-nature') {
        ng += 22 * strength;
        nr += 6 * strength;
        nb -= 8 * strength;
      } else if (v === 'scene-neon' || v === 'uv-glow' || v === 'blacklight') {
        nr += 24 * strength;
        ng -= 12 * strength;
        nb += 38 * strength;
      } else if (v === 'dark-aura' || v === 'shadow' || v === 'dark-mood' || v === 'horror-flicker') {
        nr *= Math.max(0.25, 1 - 0.35 * clamp(strength, 0, 1.5));
        ng *= Math.max(0.25, 1 - 0.33 * clamp(strength, 0, 1.5));
        nb *= Math.max(0.25, 1 - 0.25 * clamp(strength, 0, 1.5));
      } else if (v === 'vignette-soft') {
        const nd = Math.hypot((x - w * 0.5) / (w * 0.52), (y - h * 0.5) / (h * 0.52));
        const vig = clamp(1 - Math.max(0, nd - 0.45) * 0.72 * strength, 0.12, 1);
        nr *= vig;
        ng *= vig;
        nb *= vig;
      } else if (fam === 'vhs') {
        const rx = clamp(x + 2, 0, w - 1);
        const bx = clamp(x - 2, 0, w - 1);
        nr = src[(y * w + rx) * 4];
        nb = src[(y * w + bx) * 4 + 2];
      }

      if (hueShiftRad !== 0) {
        [nr, ng, nb] = rotateHue(nr, ng, nb, hueShiftRad + (v === 'color-waves' ? (x / w) * 3 : 0));
      }

      if (grainAmp > 0) {
        const g = (rnd() - 0.5) * grainAmp;
        nr += g;
        ng += g;
        nb += g;
      }

      nr *= scanDip;
      ng *= scanDip;
      nb *= scanDip;

      if (fam === 'flash') {
        const pulse = Math.pow(Math.abs(Math.sin(t * 3.8)), 3);
        const boost = pulse * 95 * clamp(strength, 0, 1.6);
        nr += boost;
        ng += boost;
        nb += boost;
      }

      const [sr, sg, sb] = adjustSatContrastBright(nr, ng, nb, brightDelta, contrastFactor, satFactor);
      data[i] = clampByte(src[i] + (sr - src[i]) * mix);
      data[i + 1] = clampByte(src[i + 1] + (sg - src[i + 1]) * mix);
      data[i + 2] = clampByte(src[i + 2] + (sb - src[i + 2]) * mix);
    }
  }
}

// Reusable offscreen scratch buffers
let scratchA: HTMLCanvasElement | null = null;
let scratchB: HTMLCanvasElement | null = null;

function ensureScratch(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D, HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  if (!scratchA) scratchA = document.createElement('canvas');
  if (!scratchB) scratchB = document.createElement('canvas');
  if (scratchA.width !== w || scratchA.height !== h) {
    scratchA.width = w;
    scratchA.height = h;
  }
  if (scratchB.width !== w || scratchB.height !== h) {
    scratchB.width = w;
    scratchB.height = h;
  }
  const ca = scratchA.getContext('2d', { willReadFrequently: true });
  const cb = scratchB.getContext('2d', { willReadFrequently: true });
  if (!ca || !cb) return null;
  return [scratchA, ca, scratchB, cb];
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.3);
  ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s, 0, -s * 0.42);
  ctx.bezierCurveTo(s * 0.55, -s, s, -s * 0.35, 0, s * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawButterfly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flap: number, angle: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.fillStyle = color;
  const wScale = 0.25 + Math.abs(Math.sin(flap)) * 0.85;
  ctx.scale(wScale, 1);
  ctx.beginPath();
  ctx.ellipse(-s * 0.55, -s * 0.25, s * 0.65, s * 0.42, -0.4, 0, Math.PI * 2);
  ctx.ellipse(s * 0.55, -s * 0.25, s * 0.65, s * 0.42, 0.4, 0, Math.PI * 2);
  ctx.ellipse(-s * 0.4, s * 0.32, s * 0.44, s * 0.32, 0.3, 0, Math.PI * 2);
  ctx.ellipse(s * 0.4, s * 0.32, s * 0.44, s * 0.32, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Full real-time Canvas2D renderer used identically by BOTH live preview AND final export.
 * Supports all 4 sections, 57 categories, 0–200% intensity, preview quality scaling, and
 * honest non-fake handling for generative AI effects marked `requires-model`.
 */
export function applyEffectToFrame(
  ctx: CanvasRenderingContext2D,
  effectKind: string,
  localTime: number,
  duration: number,
  width: number,
  height: number,
  intensity = 1,
  opts?: EffectRenderOptions,
): void {
  if (typeof document === 'undefined') return;
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const def = getEffectDefinition(effectKind);

  // Unknown legacy GlitchLab ID -> delegate cleanly
  if (!def) {
    applyGlitchEffectToFrame(ctx, effectKind, localTime, duration, w, h, clamp(intensity, 0, 1));
    return;
  }

  const params = createDefaultEffectParams({
    ...def.defaultParams,
    ...(opts?.params ?? {}),
    intensity: clamp(intensity, 0, 2),
  });
  if (params.intensity <= 0.0001 || params.opacity <= 0.0001) return;

  // Honest AI model notice (never fakes generative AI with CSS filters!)
  if (def.family === 'ai-model' || def.availability === 'requires-model') {
    if (!opts?.isExport && !opts?.suppressModelBadge) {
      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
      ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.004);
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.setLineDash([]);
      const pad = 10;
      const label = `${def.name} · AI Model Required`;
      ctx.font = `700 ${Math.max(11, Math.round(Math.min(w, h) * 0.028))}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(pad, pad, tw + 20, Math.max(24, Math.round(Math.min(w, h) * 0.055)));
      ctx.fillStyle = '#E9D5FF';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pad + 10, pad + Math.max(12, Math.round(Math.min(w, h) * 0.0275)));
      ctx.restore();
    }
    return;
  }

  // Delegate legacy glitch kinds for exact parity with existing Glitch FX engine
  if (def.legacyGlitchKind && def.variant !== 'pixel-sort' && def.variant !== 'corrupt-line' && def.variant !== 'error-screen' && def.variant !== 'horiz-glitch' && def.variant !== 'vert-glitch' && def.variant !== 'broken-screen') {
    applyGlitchEffectToFrame(ctx, def.legacyGlitchKind, localTime, duration, w, h, clamp(params.intensity * params.opacity, 0, 1));
    return;
  }

  const prog = duration > 0 ? clamp(localTime / duration, 0, 1) : 0;
  const spd = Math.max(0.05, params.speed);
  const t = localTime * spd;
  const s = params.intensity; // 0..2
  const op = clamp(params.opacity, 0, 1);
  const [ar, ag, ab] = parseHexRgb(params.color || def.accentHex);
  const color = params.color || def.accentHex;
  const fam = def.family;
  const v = def.variant;
  const rnd = mulberry32(params.seed);

  // Quality scaling only on preview; exports always run at full 1.0 resolution
  const qScale = opts?.isExport ? 1.0 : EFFECT_PREVIEW_QUALITY_SCALE[opts?.previewQuality ?? 'balanced'];
  const pw = Math.max(64, Math.min(w, Math.round(w * qScale)));
  const ph = Math.max(64, Math.min(h, Math.round(h * qScale)));

  const needsPixelPass =
    fam === 'distortion-warp' ||
    fam === 'lens-optics' ||
    fam === 'tilt-shift' ||
    fam === 'cartoon-art' ||
    fam === 'glitch-digital' ||
    fam === 'body-stroke' ||
    fam === 'body-funny' ||
    fam === 'body-background' ||
    fam === 'body-portrait' ||
    fam === 'body-hair' ||
    fam === 'body-mood' ||
    fam === 'photo-scene' ||
    fam === 'retro-film' ||
    fam === 'vhs' ||
    fam === 'crt-tv' ||
    fam === 'hdr' ||
    fam === 'color-shift' ||
    fam === 'body-hallucination';

  // Run true pixel pass on scaled offscreen scratch buffer
  if (needsPixelPass) {
    const bufs = ensureScratch(pw, ph);
    if (bufs) {
      const [cA, ctxA] = bufs;
      ctxA.clearRect(0, 0, pw, ph);
      ctxA.drawImage(ctx.canvas, 0, 0, w, h, 0, 0, pw, ph);
      const img = ctxA.getImageData(0, 0, pw, ph);
      applyEffectPixels(img.data, pw, ph, def, params, localTime);
      ctxA.putImageData(img, 0, 0);
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.drawImage(cA, 0, 0, pw, ph, 0, 0, w, h);
      ctx.restore();
    }
  }

  // Additional Canvas2D spatial/vector/particle/geometry passes
  ctx.save();
  ctx.globalCompositeOperation = mapBlendMode(params.blendMode);
  ctx.globalAlpha = clamp(op * (s > 1 ? 1 : 0.3 + s * 0.7), 0, 1);

  if (fam === 'pulse' || fam === 'whiplash' || fam === 'shake-zoom' || fam === 'photo-motion' || fam === 'd3d-transform') {
    const bufs = ensureScratch(w, h);
    if (bufs) {
      const [cA, ctxA] = bufs;
      ctxA.clearRect(0, 0, w, h);
      ctxA.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      let dx = 0;
      let dy = 0;
      let sc = 1;
      let rot = (params.rotation * Math.PI) / 180;
      const mot = (params.motionStrength / 50) * s;

      if (fam === 'pulse') {
        const beat = Math.abs(Math.sin(t * 4.2));
        sc = 1 + (params.scale - 0.92) * 0.28 * beat * s;
      } else if (fam === 'whiplash') {
        const ang = (params.direction * Math.PI) / 180;
        const whip = Math.sin(t * 6.5) * 0.045 * mot;
        dx = Math.cos(ang) * whip * w;
        dy = Math.sin(ang) * whip * h;
        sc = 1 + 0.08 * clamp(s, 0, 1.5);
      } else if (fam === 'shake-zoom') {
        const jitter = mulberry32(params.seed + Math.floor(t * 28));
        dx = (v === 'v-shake' ? 0 : (jitter() - 0.5) * 0.055 * mot) * w;
        dy = (v === 'h-shake' ? 0 : (jitter() - 0.5) * 0.055 * mot) * h;
        sc = 1 + (v === 'zoom-shake' ? 0.14 : 0.06) * clamp(s, 0, 1.6);
        rot += (jitter() - 0.5) * 0.03 * mot;
      } else if (fam === 'photo-motion') {
        if (v === 'zoom-in' || v === '3d-zoom') sc = 1 + prog * 0.25 * s;
        else if (v === 'zoom-out') sc = 1.25 * s - prog * 0.25 * s;
        else if (v === 'pan-left') {
          sc = 1.18;
          dx = (0.5 - prog) * 0.12 * w * s;
        } else if (v === 'pan-right') {
          sc = 1.18;
          dx = (prog - 0.5) * 0.12 * w * s;
        } else if (v === 'parallax') {
          sc = 1.16;
          dx = Math.sin(t * 1.4) * 0.05 * w * s;
          dy = Math.cos(t * 1.1) * 0.03 * h * s;
        } else if (v === 'swing') {
          sc = 1.12;
          rot += Math.sin(t * 2.1) * 0.07 * s;
        } else {
          sc = 1.08;
          dx = Math.sin(t * 0.8) * 0.03 * w * s;
        }
      } else if (fam === 'd3d-transform') {
        const phase = Math.sin(t * 2.0);
        sc = 1 + (v === '3d-zoom' ? 0.18 * Math.abs(phase) : 0.05) * s;
        rot += (v === 'swing' || v === 'pendulum' || v === '3d-tilt' || v === 'camera-sway' ? phase * 0.12 : 0) * s;
        const sx = v === '3d-rotate' || v === '3d-flip' || v === '3d-cube' ? Math.max(0.22, Math.abs(Math.cos(t * 1.8))) : 1;
        ctx.scale(sx * sc, sc);
        if (v === '3d-tunnel') {
          for (let k = 4; k >= 1; k--) {
            const ks = 1 - k * 0.14 + (t % 1) * 0.14;
            ctx.save();
            ctx.globalAlpha = 0.28 / k;
            ctx.scale(ks, ks);
            ctx.drawImage(cA, -w * 0.5, -h * 0.5, w, h);
            ctx.restore();
          }
        }
        ctx.rotate(rot);
        ctx.drawImage(cA, -w * 0.5, -h * 0.5, w, h);
        if (v === '3d-float') {
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 3;
          ctx.strokeRect(-w * 0.44, -h * 0.44, w * 0.88, h * 0.88);
        }
        ctx.restore();
        ctx.restore();
        return;
      }

      ctx.translate(dx, dy);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.drawImage(cA, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    }
  } else if (fam === 'ghost' || fam === 'body-clone') {
    const bufs = ensureScratch(w, h);
    if (bufs) {
      const [cA, ctxA] = bufs;
      ctxA.clearRect(0, 0, w, h);
      ctxA.drawImage(ctx.canvas, 0, 0, w, h);
      const count = v === 'clone-triple' || v === 'motion-echo' ? 3 : 2;
      const offStep = w * (0.08 + 0.08 * clamp(s, 0, 1.5));
      for (let k = 1; k <= count; k++) {
        ctx.save();
        ctx.globalAlpha = clamp((0.52 / k) * s * op, 0, 0.72);
        const dir = k % 2 === 1 ? 1 : -1;
        const ox = dir * offStep * (fam === 'ghost' ? Math.sin(t * 2.5 + k) * 0.8 : 0.75 * k);
        if (v === 'clone-mirror') {
          ctx.translate(w, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(cA, ox, 0, w, h);
        if (v === 'clone-neon') {
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = `rgba(${ar},${ag},${ab},0.28)`;
          ctx.fillRect(ox, 0, w, h);
        }
        ctx.restore();
      }
    }
  } else if (fam === 'mirror-split' || fam === 'kaleidoscope') {
    const bufs = ensureScratch(w, h);
    if (bufs) {
      const [cA, ctxA] = bufs;
      ctxA.clearRect(0, 0, w, h);
      ctxA.drawImage(ctx.canvas, 0, 0, w, h);
      ctx.clearRect(0, 0, w, h);
      if (fam === 'kaleidoscope') {
        const segs = 8;
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        const r = Math.hypot(w, h) * 0.55;
        for (let k = 0; k < segs; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI * 2) / segs + t * 0.35);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r, -Math.PI / segs, Math.PI / segs);
          ctx.closePath();
          ctx.clip();
          if (k % 2 === 1) ctx.scale(1, -1);
          ctx.drawImage(cA, -w * 0.5, -h * 0.5, w, h);
          ctx.restore();
        }
        ctx.restore();
      } else if (v === 'split-2' || v === 'split-h') {
        ctx.drawImage(cA, 0, 0, w, h, 0, 0, w * 0.5, h);
        ctx.drawImage(cA, 0, 0, w, h, w * 0.5, 0, w * 0.5, h);
      } else if (v === 'split-v') {
        ctx.drawImage(cA, 0, 0, w, h, 0, 0, w, h * 0.5);
        ctx.drawImage(cA, 0, 0, w, h, 0, h * 0.5, w, h * 0.5);
      } else if (v === 'split-3' || v === 'split-rgb') {
        for (let k = 0; k < 3; k++) {
          ctx.drawImage(cA, 0, 0, w, h, (w / 3) * k, 0, w / 3, h);
          if (v === 'split-rgb') {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.fillStyle = k === 0 ? 'rgba(239,68,68,0.28)' : k === 1 ? 'rgba(34,197,94,0.28)' : 'rgba(59,130,246,0.28)';
            ctx.fillRect((w / 3) * k, 0, w / 3, h);
            ctx.restore();
          }
        }
      } else if (v === 'split-4') {
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 2; c++) {
            ctx.drawImage(cA, 0, 0, w, h, c * w * 0.5, r * h * 0.5, w * 0.5, h * 0.5);
          }
        }
      } else if (v === 'split-9') {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            ctx.drawImage(cA, 0, 0, w, h, (c * w) / 3, (r * h) / 3, w / 3, h / 3);
          }
        }
      } else if (v === 'mirror-h') {
        ctx.drawImage(cA, 0, 0, w * 0.5, h, 0, 0, w * 0.5, h);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(cA, 0, 0, w * 0.5, h, 0, 0, w * 0.5, h);
        ctx.restore();
      } else if (v === 'split-diag') {
        ctx.drawImage(cA, 0, 0, w, h);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(cA, w * 0.08 * Math.sin(t * 2), h * 0.05, w, h);
        ctx.restore();
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, w * 0.005);
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(w, 0);
        ctx.stroke();
      } else {
        // moving / collage split
        const slide = Math.sin(t * 2.1) * 0.1 * w;
        ctx.drawImage(cA, 0, 0, w * 0.5, h, slide * 0.5, 0, w * 0.5, h);
        ctx.drawImage(cA, w * 0.5, 0, w * 0.5, h, w * 0.5 - slide * 0.5, 0, w * 0.5, h);
      }
    }
  } else if (fam === 'opening-reveal') {
    const p = clamp(prog * spd, 0, 1);
    if (v === 'fade-in') {
      ctx.fillStyle = `rgba(0,0,0,${clamp((1 - p) * s, 0, 1)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (v === 'fade-out') {
      ctx.fillStyle = `rgba(0,0,0,${clamp(p * s, 0, 1)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (v === 'curtain-open' || v === 'curtain-close') {
      const f = v === 'curtain-open' ? 1 - p : p;
      const cw = w * 0.52 * clamp(f * s, 0, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, h);
      ctx.fillRect(w - cw, 0, cw, h);
    } else if (v === 'shutter-open' || v === 'shutter-close') {
      const f = v === 'shutter-open' ? 1 - p : p;
      const sh = h * 0.52 * clamp(f * s, 0, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, sh);
      ctx.fillRect(0, h - sh, w, sh);
    } else if (v === 'circle-open' || v === 'circle-close') {
      const f = v === 'circle-open' ? p : 1 - p;
      const rad = Math.hypot(w, h) * 0.55 * clamp(f, 0.02, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(w * 0.5, h * 0.5, rad, 0, Math.PI * 2, true);
      ctx.fillStyle = color;
      ctx.fill('evenodd');
      ctx.restore();
    } else if (v === 'light-burst') {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.5);
      const a = clamp((0.3 + 0.5 * (1 - p)) * s, 0, 0.92);
      grad.addColorStop(0, `rgba(255,255,255,${a})`);
      grad.addColorStop(0.35, `rgba(${ar},${ag},${ab},${a * 0.65})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (fam === 'light-leak' || fam === 'light-rays' || fam === 'anamorphic' || fam === 'nightclub' || fam === 'flash') {
    ctx.globalCompositeOperation = 'screen';
    const glow = clamp((params.glowStrength / 60) * s, 0, 1.5);
    if (fam === 'anamorphic') {
      const yy = h * (0.5 + params.posY * 0.35);
      const grad = ctx.createLinearGradient(0, yy - h * 0.06, 0, yy + h * 0.06);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, `rgba(${ar},${ag},${ab},${clamp(0.52 * glow, 0, 0.9)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, yy - h * 0.08, w, h * 0.16);
      drawFourPointStar(ctx, w * (0.5 + params.posX * 0.35), yy, Math.min(w, h) * 0.16 * clamp(s, 0.4, 1.5), '#FFFFFF', clamp(0.65 * glow, 0, 0.9));
    } else if (fam === 'light-rays') {
      const ox = w * (0.5 + params.posX * 0.5);
      const oy = h * (0.5 + params.posY * 0.5);
      const count = 7;
      for (let k = 0; k < count; k++) {
        const ang = (k / count) * Math.PI * 1.1 + 0.15 + Math.sin(t * 0.7 + k) * 0.08;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(ang);
        const grad = ctx.createLinearGradient(0, 0, Math.hypot(w, h), 0);
        grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.28 * glow, 0, 0.7)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.hypot(w, h), -w * 0.09);
        ctx.lineTo(Math.hypot(w, h), w * 0.09);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (fam === 'nightclub') {
      const beat = 0.5 + 0.5 * Math.sin(t * 6.5);
      if (v === 'laser-beams') {
        for (let k = 0; k < 5; k++) {
          ctx.strokeStyle = k % 2 === 0 ? `rgba(${ar},${ag},${ab},${clamp(0.7 * glow, 0, 0.95)})` : `rgba(56,189,248,${clamp(0.65 * glow, 0, 0.9)})`;
          ctx.lineWidth = Math.max(2, w * 0.006);
          ctx.beginPath();
          ctx.moveTo(w * (0.1 + k * 0.2), 0);
          ctx.lineTo(w * (0.5 + Math.sin(t * 3 + k * 1.2) * 0.55), h);
          ctx.stroke();
        }
      } else if (v === 'strobe' || v === 'rave-strobe' || v === 'beat-flash' || v === 'club-flash') {
        const flash = Math.pow(beat, 3) * clamp(0.45 * s, 0, 0.85);
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${flash})`;
        ctx.fillRect(0, 0, w, h);
      } else {
        const grad = ctx.createRadialGradient(w * (0.5 + Math.sin(t * 1.7) * 0.35), h * (0.5 + Math.cos(t * 1.3) * 0.25), 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.65);
        grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.45 * glow * (0.6 + beat * 0.4), 0, 0.85)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (fam === 'light-leak') {
      const fx = v === 'warm-edge' ? w * 0.15 : w * (0.5 + Math.sin(t * 0.8) * 0.3);
      const fy = v === 'warm-edge' ? h * 0.2 : h * (0.5 + Math.cos(t * 0.6) * 0.22);
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, Math.hypot(w, h) * 0.62);
      grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.48 * glow, 0, 0.85)})`);
      grad.addColorStop(0.55, `rgba(${ar},${Math.round(ag * 0.65)},${Math.round(ab * 0.5)},${clamp(0.18 * glow, 0, 0.45)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (fam === 'shockwave') {
    const rad = ((t * 0.9) % 1) * Math.hypot(w, h) * 0.58;
    ctx.strokeStyle = `rgba(${ar},${ag},${ab},${clamp((1 - (rad / (Math.hypot(w, h) * 0.58))) * 0.85 * s, 0, 0.95)})`;
    ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.03 * clamp(s, 0.4, 1.8));
    ctx.beginPath();
    ctx.arc(w * (0.5 + params.posX * 0.35), h * (0.5 + params.posY * 0.35), rad, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fam === 'scan') {
    ctx.globalCompositeOperation = 'screen';
    if (v === 'radar-scan') {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rad = Math.min(w, h) * 0.42;
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.5)`;
      ctx.lineWidth = 2;
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (rad * k) / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const a = t * 2.4;
      ctx.arc(cx, cy, rad, a - 0.55, a);
      ctx.closePath();
      ctx.fillStyle = `rgba(${ar},${ag},${ab},${clamp(0.32 * s, 0, 0.72)})`;
      ctx.fill();
    } else if (v === 'face-scan' || v === 'viewfinder') {
      const bx = w * 0.28;
      const by = h * 0.2;
      const bw = w * 0.44;
      const bh = h * 0.6;
      const bl = Math.min(bw, bh) * 0.2;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(2, w * 0.005);
      ctx.beginPath();
      ctx.moveTo(bx, by + bl); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by);
      ctx.moveTo(bx + bw - bl, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + bl);
      ctx.moveTo(bx, by + bh - bl); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bl, by + bh);
      ctx.moveTo(bx + bw - bl, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - bl);
      ctx.stroke();
      const sy = by + ((t * 0.8) % 1) * bh;
      ctx.fillStyle = `rgba(${ar},${ag},${ab},0.55)`;
      ctx.fillRect(bx, sy, bw, 3);
    } else {
      const barY = ((t * 0.55) % 1) * h;
      const grad = ctx.createLinearGradient(0, barY - 22, 0, barY + 22);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, `rgba(${ar},${ag},${ab},${clamp(0.75 * s, 0, 0.95)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY - 22, w, 44);
      if (v === 'grid-scan' || v === 'digital-scan') {
        ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.22)`;
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += Math.max(20, w / 14)) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += Math.max(20, h / 14)) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      }
    }
  } else if (fam === 'stars' || fam === 'sparkle' || fam === 'bokeh' || fam === 'particle-system' || fam === 'confetti-fireworks' || fam === 'butterflies') {
    const count = Math.max(8, Math.round((params.particleDensity / 100) * 46));
    const baseSize = Math.max(3, (params.particleSize / 100) * Math.min(w, h) * 0.055 * clamp(s, 0.5, 1.5));
    const pts: Array<[number, number]> = [];
    for (let k = 0; k < count; k++) {
      const rx = rnd();
      const ry = rnd();
      const ph2 = rnd() * Math.PI * 2;
      let px = rx * w;
      let py = ry * h;

      if (fam === 'butterflies') {
        px = ((rx + t * 0.09 * (k % 2 === 0 ? 1 : -1)) % 1 + 1) % 1 * w;
        py = ((ry + Math.sin(t * 2 + ph2) * 0.05) % 1 + 1) % 1 * h;
        const bc = v === 'butterflies-rainbow' ? `hsl(${(k * 42 + t * 90) % 360},90%,70%)` : color;
        drawButterfly(ctx, px, py, baseSize * 1.15, t * 14 + ph2, Math.sin(t * 2 + k) * 0.35, bc, 0.86);
      } else if (fam === 'bokeh') {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${clamp(0.18 * s, 0.06, 0.38)})`;
        ctx.beginPath();
        ctx.arc(px + Math.sin(t + ph2) * 14, py + Math.cos(t * 0.8 + ph2) * 10, baseSize * (0.8 + (k % 3) * 0.45), 0, Math.PI * 2);
        ctx.fill();
      } else if (fam === 'stars' || fam === 'sparkle') {
        const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * 4.5 + ph2));
        if (v === 'shooting' && k < 5) {
          const sx = ((rx + t * 0.65) % 1.2) * w;
          const sy = ((ry + t * 0.38) % 1.2) * h;
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - w * 0.1, sy - h * 0.05);
          ctx.stroke();
        } else {
          drawFourPointStar(ctx, px, py, baseSize * 0.7 * (0.6 + twinkle * 0.6), color, twinkle * 0.9);
          pts.push([px, py]);
        }
      } else if (v === 'hearts-float' || v === 'hearts-rain' || v === 'hearts-burst') {
        const hy = v === 'hearts-rain' ? ((ry + t * 0.35) % 1) * h : ((ry - t * 0.22) % 1 + 1) % 1 * h;
        drawHeart(ctx, px + Math.sin(t * 2 + ph2) * 12, hy, baseSize * 0.9, color, 0.78);
      } else if (fam === 'confetti-fireworks') {
        if (v === 'fireworks') {
          if (k < 4) {
            const bx = (0.2 + k * 0.2) * w;
            const by = (0.22 + (k % 2) * 0.24) * h;
            const frac = ((t * 0.8 + k * 0.35) % 1);
            for (let m = 0; m < 12; m++) {
              const ang = (m / 12) * Math.PI * 2;
              const rr = frac * Math.min(w, h) * 0.18;
              ctx.fillStyle = `hsl(${(k * 90 + m * 22) % 360},95%,65%)`;
              ctx.globalAlpha = 1 - frac;
              ctx.beginPath();
              ctx.arc(bx + Math.cos(ang) * rr, by + Math.sin(ang) * rr, 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          const cy = ((ry + t * 0.38) % 1) * h;
          ctx.save();
          ctx.translate(px + Math.sin(t * 3 + ph2) * 14, cy);
          ctx.rotate(t * 4 + ph2);
          ctx.fillStyle = v === 'gold-confetti' ? '#FBBF24' : `hsl(${(k * 47) % 360},90%,62%)`;
          if (v === 'balloons') {
            ctx.beginPath(); ctx.ellipse(0, 0, baseSize * 0.5, baseSize * 0.7, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillRect(-baseSize * 0.35, -baseSize * 0.2, baseSize * 0.7, baseSize * 0.4);
          }
          ctx.restore();
        }
      } else {
        // Sparks / fire embers / electric / fireflies / motes
        const up = v === 'sparks' || v === 'fire-sparks' || v === 'gold-sparks';
        const dy = up ? ((ry - t * 0.42) % 1 + 1) % 1 * h : ((ry + Math.sin(t + ph2) * 0.08) % 1 + 1) % 1 * h;
        const dx = ((rx + Math.cos(t * 1.4 + ph2) * 0.05) % 1 + 1) % 1 * w;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(1.5, baseSize * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (v === 'constellation' && pts.length > 2) {
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.38)`;
      ctx.lineWidth = 1.2;
      for (let k = 0; k < pts.length - 1; k += 2) {
        ctx.beginPath();
        ctx.moveTo(pts[k][0], pts[k][1]);
        ctx.lineTo(pts[k + 1][0], pts[k + 1][1]);
        ctx.stroke();
      }
    }
  } else if (fam === 'nature-weather') {
    const count = Math.max(10, Math.round((params.particleDensity / 100) * 65));
    if (v === 'rain' || v === 'heavy-rain' || v === 'thunderstorm') {
      ctx.strokeStyle = `rgba(186,230,253,${clamp(0.55 * s, 0.2, 0.85)})`;
      ctx.lineWidth = Math.max(1, w * 0.0025);
      for (let k = 0; k < count; k++) {
        const rx = ((rnd() + t * 0.12) % 1) * w;
        const ry = ((rnd() + t * 1.65) % 1) * h;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 26);
        ctx.stroke();
      }
    } else if (v === 'snow' || v === 'blizzard' || v === 'scene-snow') {
      ctx.fillStyle = `rgba(255,255,255,${clamp(0.8 * s, 0.3, 0.95)})`;
      for (let k = 0; k < count; k++) {
        const rx = ((rnd() + Math.sin(t + k) * 0.03) % 1 + 1) % 1 * w;
        const ry = ((rnd() + t * 0.32) % 1) * h;
        ctx.beginPath();
        ctx.arc(rx, ry, 2 + (k % 3) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v === 'fog' || v === 'mist' || v === 'clouds' || v === 'forest-mist' || v === 'sandstorm') {
      for (let k = 0; k < 4; k++) {
        const gx = ((k * 0.35 + t * 0.05) % 1.4 - 0.2) * w;
        const grad = ctx.createRadialGradient(gx, h * (0.35 + k * 0.18), 0, gx, h * (0.35 + k * 0.18), w * 0.45);
        grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.28 * s, 0.1, 0.55)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (v === 'autumn-leaves' || v === 'sakura' || v === 'petals') {
      for (let k = 0; k < Math.min(34, count); k++) {
        const rx = ((rnd() + Math.sin(t * 1.6 + k) * 0.07 + t * 0.08) % 1 + 1) % 1 * w;
        const ry = ((rnd() + t * 0.28) % 1) * h;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(t * 2 + k);
        ctx.fillStyle = v === 'autumn-leaves' ? (k % 2 === 0 ? '#EA580C' : '#D97706') : color;
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (v === 'lightning' || v === 'thunderstorm') {
      if (Math.sin(t * 5.2) > 0.72) {
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = Math.max(2, w * 0.008);
        ctx.beginPath();
        let lx = w * (0.35 + 0.3 * rnd());
        let ly = 0;
        ctx.moveTo(lx, ly);
        for (let m = 0; m < 6; m++) {
          lx += (rnd() - 0.5) * w * 0.18;
          ly += h / 6;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }
    }
  } else if (fam === 'motion-lines') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.58;
    ctx.strokeStyle = `rgba(${ar},${ag},${ab},${clamp(0.55 * s, 0.18, 0.88)})`;
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    for (let k = 0; k < 28; k++) {
      const ang = (k / 28) * Math.PI * 2 + Math.sin(t * 8 + k) * 0.04;
      const r0 = maxR * (0.48 + (k % 3) * 0.08);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();
    }
  } else if (fam === 'texture-overlay') {
    if (v === 'scratches' || v === 'film-damage') {
      ctx.strokeStyle = `rgba(255,255,255,${clamp(0.26 * s, 0.08, 0.52)})`;
      ctx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        const sx = ((rnd() + t * 0.03) % 1) * w;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (rnd() - 0.5) * 6, h);
        ctx.stroke();
      }
    } else if (v === 'canvas' || v === 'crosshatch' || v === 'paper') {
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},${clamp(0.14 * s, 0.05, 0.3)})`;
      ctx.lineWidth = 1;
      const step = Math.max(8, Math.round(14 * params.scale));
      for (let x = 0; x < w; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      if (v === 'canvas' || v === 'crosshatch') {
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = `rgba(${ar},${ag},${ab},${clamp(0.28 * s, 0.08, 0.5)})`;
      for (let k = 0; k < 80; k++) {
        ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }
  } else if (fam === 'halloween') {
    if (v === 'red-moon') {
      const grad = ctx.createRadialGradient(w * 0.72, h * 0.24, 0, w * 0.72, h * 0.24, Math.min(w, h) * 0.22);
      grad.addColorStop(0, 'rgba(239,68,68,0.85)');
      grad.addColorStop(0.65, 'rgba(185,28,28,0.55)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (v === 'blood-drip') {
      ctx.fillStyle = 'rgba(185,28,28,0.82)';
      for (let k = 0; k < 12; k++) {
        const dx = (k / 11) * w;
        const dh = h * (0.1 + 0.16 * rnd() + ((t * 0.06) % 0.12)) * clamp(s, 0.4, 1.5);
        ctx.beginPath();
        ctx.roundRect(dx - 6, 0, 12, dh, [0, 0, 8, 8]);
        ctx.fill();
      }
    } else if (v === 'bats') {
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      for (let k = 0; k < 9; k++) {
        const bx = ((rnd() + t * 0.18) % 1) * w;
        const by = (0.12 + rnd() * 0.45) * h + Math.sin(t * 5 + k) * 8;
        drawButterfly(ctx, bx, by, 10 + (k % 3) * 3, t * 14 + k, 0, '#0F172A', 0.9);
      }
    } else if (v === 'creepy-eyes') {
      const blink = Math.abs(Math.sin(t * 1.4)) > 0.12 ? 1 : 0.15;
      ctx.fillStyle = `rgba(250,204,21,${0.9 * blink})`;
      ctx.beginPath(); ctx.ellipse(w * 0.42, h * 0.44, 12, 5 * blink, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.58, h * 0.44, 12, 5 * blink, 0, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'spider-web') {
      ctx.strokeStyle = 'rgba(226,232,240,0.48)';
      ctx.lineWidth = 1.5;
      for (let k = 0; k <= 5; k++) {
        const ang = (k / 5) * (Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * w * 0.42, Math.sin(ang) * h * 0.42);
        ctx.stroke();
      }
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(0, 0, r * Math.min(w, h) * 0.08, 0, Math.PI * 0.5);
        ctx.stroke();
      }
    } else {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.78, 0, w * 0.5, h * 0.78, w * 0.65);
      grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.38 * s, 0.12, 0.7)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (fam === 'body-energy' || fam === 'body-role' || fam === 'body-mask') {
    const cx = w * 0.5;
    const cy = h * 0.48;
    ctx.globalCompositeOperation = 'screen';
    if (fam === 'body-mask') {
      ctx.fillStyle = v === 'shadow-mask' ? 'rgba(2,6,23,0.82)' : `rgba(${ar},${ag},${ab},${clamp(0.55 * s, 0.25, 0.85)})`;
      ctx.fillRect(w * 0.26, h * 0.34, w * 0.48, h * 0.11);
    } else if (v === 'angel-wings') {
      ctx.fillStyle = `rgba(254,249,195,${clamp(0.42 * s, 0.15, 0.72)})`;
      ctx.beginPath(); ctx.ellipse(cx - w * 0.22, cy, w * 0.18, h * 0.09, -0.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + w * 0.22, cy, w * 0.18, h * 0.09, 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'force-field' || v === 'energy-ball' || v === 'magic-aura') {
      const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.1, cx, cy, Math.min(w, h) * 0.44);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.75, `rgba(${ar},${ag},${ab},${clamp(0.35 * s, 0.15, 0.7)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.46, 0, Math.PI * 2); ctx.fill();
    } else if (v === 'laser-eyes') {
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},0.88)`;
      ctx.lineWidth = Math.max(3, w * 0.01);
      ctx.beginPath(); ctx.moveTo(cx - w * 0.09, h * 0.38); ctx.lineTo(0, h * 0.56); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + w * 0.09, h * 0.38); ctx.lineTo(w, h * 0.56); ctx.stroke();
    } else {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.5);
      grad.addColorStop(0, `rgba(${ar},${ag},${ab},${clamp(0.32 * s, 0.12, 0.65)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.restore();
}
