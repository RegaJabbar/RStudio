import type { Keyframe, TextStyleConfig } from '../models/types';

/**
 * Deterministic 32-bit integer hash (Murmur3 finalizer mix).
 * Guarantees identical glitch/noise/particle frames across live scrubbing
 * and offline hardware video export without flickering randomly on re-renders.
 */
export function hashInt(n: number): number {
  let x = n | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Deterministic 2D hash returning float in [0, 1).
 */
export function hash2D(x: number, y: number, seed = 0): number {
  return hashInt(Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041));
}

/**
 * Seeded fast PRNG (Mulberry32).
 */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ERROR_GLYPH_POOL = '█▓▒░╳#$%&@?!01/<>[]=+*~';
const ERROR_CODES = ['ERR::0x4F', 'SYS_FAULT', 'MEM_CRC!', 'SIG_LOST', 'HTTP_503', 'DEV_ERR'];

export interface CorruptedTextResult {
  displayText: string;
  corruptedMask: boolean[]; // true at character indices currently showing error glyphs
  interrupted: boolean; // brief digital dropout burst
  errorCode: string;
  statusTag: string;
  cursorVisible: boolean;
}

/**
 * Deterministically corrupts & decodes text characters for the Error Text Animation.
 * Safe for both LTR and RTL (Arabic / Kurdish Sorani) scripts: preserves whitespace/newlines
 * and locks original characters cleanly once progress >= 0.94.
 */
export function corruptTextDeterministic(
  text: string,
  progress: number, // 0..1 (1 = fully resolved)
  timeSec: number,
  seed = 1337
): CorruptedTextResult {
  const p = Math.max(0, Math.min(1, progress));
  const frameStep = Math.floor(timeSec * 20);
  const codeIdx = Math.floor(hashInt(seed + Math.floor(timeSec * 6)) * ERROR_CODES.length);
  const errorCode = ERROR_CODES[codeIdx];

  if (p >= 0.94) {
    return {
      displayText: text,
      corruptedMask: new Array(text.length).fill(false),
      interrupted: false,
      errorCode,
      statusTag: 'OK',
      cursorVisible: false,
    };
  }

  // Brief digital interruption blackout frames while early in reveal
  const interruptRoll = hashInt(seed * 31 + frameStep * 17);
  const interrupted = p < 0.72 && interruptRoll > 0.87;

  // Non-linear decode threshold: characters settle left-to-right with jitter
  const chars = Array.from(text);
  const total = Math.max(1, chars.length);
  const outChars: string[] = [];
  const mask: boolean[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\n' || ch === ' ' || ch === '\t') {
      outChars.push(ch);
      mask.push(false);
      continue;
    }

    const orderNoise = (hashInt(seed + i * 7919) - 0.5) * 0.28;
    const settleAt = 0.22 + (i / total) * 0.68 + orderNoise;
    const glitchFlicker = p > settleAt && p < 0.88 && hash2D(i, frameStep, seed + 9) > 0.93;

    if (p < settleAt * 0.35 && hash2D(i, frameStep, seed) > 0.45) {
      // Not yet revealed — render block cursor fragment or thin dot
      outChars.push(hash2D(i, frameStep, seed + 3) > 0.5 ? '░' : '▒');
      mask.push(true);
    } else if (p < settleAt || glitchFlicker) {
      const gIdx = Math.floor(hash2D(i, frameStep, seed + 5) * ERROR_GLYPH_POOL.length);
      outChars.push(ERROR_GLYPH_POOL[gIdx]);
      mask.push(true);
    } else {
      outChars.push(ch);
      mask.push(false);
    }
  }

  return {
    displayText: outChars.join(''),
    corruptedMask: mask,
    interrupted,
    errorCode,
    statusTag: p < 0.5 ? 'FAULT' : 'DECODING',
    cursorVisible: Math.floor(timeSec * 8) % 2 === 0,
  };
}

export interface PixelTile {
  x: number; // local center-relative x
  y: number; // local center-relative y
  size: number;
  r: number;
  g: number;
  b: number;
  a: number;
  scatterX: number; // deterministic displacement vector (-1..1)
  scatterY: number;
  rotSpeed: number; // radians at full scatter
  delay: number; // 0..0.42 stagger delay
  tintKind: number; // 0 = natural, 1 = cyan, 2 = magenta
}

// Lightweight offscreen cache so 60fps pixel dissolve doesn't re-read ImageData every frame
let pixelSampleCache = new Map<string, PixelTile[]>();
let scratchTextCanvas: HTMLCanvasElement | null = null;
let scratchSliceCanvas: HTMLCanvasElement | null = null;
const MAX_PIXEL_CACHE_ENTRIES = 24;

export function clearGlitchCaches(): void {
  pixelSampleCache.clear();
}

/**
 * Generates deterministic scatter/assemble tiles directly from a text canvas alpha mask.
 * Cached by text + font + style key to keep real-time mobile playback fast.
 */
export function getOrSamplePixelDissolveTiles(
  text: string,
  font: string,
  fontSize: number,
  color: string,
  maxW: number,
  totalH: number,
  lineH: number,
  lines: string[],
  alignment: CanvasTextAlign,
  strokeColor: string,
  strokeWidth: number
): PixelTile[] {
  if (typeof document === 'undefined') return [];

  const tileSize = Math.max(4, Math.min(10, Math.round(fontSize / 7.5)));
  const cw = Math.max(64, Math.min(960, Math.ceil(maxW + 64)));
  const ch = Math.max(48, Math.min(540, Math.ceil(totalH + 48)));
  const key = `${text}|${font}|${color}|${strokeColor}|${strokeWidth}|${alignment}|${tileSize}|${cw}x${ch}`;

  const cached = pixelSampleCache.get(key);
  if (cached) return cached;

  if (!scratchTextCanvas) {
    scratchTextCanvas = document.createElement('canvas');
  }
  if (scratchTextCanvas.width !== cw || scratchTextCanvas.height !== ch) {
    scratchTextCanvas.width = cw;
    scratchTextCanvas.height = ch;
  }
  const sctx = scratchTextCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return [];

  sctx.clearRect(0, 0, cw, ch);
  sctx.save();
  sctx.translate(cw / 2, ch / 2);
  sctx.font = font;
  sctx.textBaseline = 'middle';
  sctx.textAlign = alignment;
  sctx.fillStyle = color || '#FFFFFF';
  sctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';

  lines.forEach((line, idx) => {
    const ly = -totalH / 2 + lineH * (idx + 0.5);
    const lx = alignment === 'left' ? -maxW / 2 : alignment === 'right' ? maxW / 2 : 0;
    if (strokeWidth > 0) {
      sctx.strokeStyle = strokeColor || '#000000';
      sctx.lineWidth = strokeWidth * 2;
      sctx.strokeText(line, lx, ly);
    }
    sctx.fillText(line, lx, ly);
  });
  sctx.restore();

  const tiles: PixelTile[] = [];
  try {
    const imgData = sctx.getImageData(0, 0, cw, ch).data;
    const step = tileSize;
    let seedIdx = 1;
    // Cap particle count smoothly on huge titles to stay 60fps on mobile devices
    const maxTiles = 460;
    const estCols = Math.ceil(cw / step);
    const estRows = Math.ceil(ch / step);
    const stride = estCols * estRows > 2600 ? 2 : 1;
    const effStep = step * stride;

    for (let py = 0; py < ch; py += effStep) {
      for (let px = 0; px < cw; px += effStep) {
        // Sample center of tile cell
        const sx = Math.min(cw - 1, px + Math.floor(effStep / 2));
        const sy = Math.min(ch - 1, py + Math.floor(effStep / 2));
        const idx = (sy * cw + sx) * 4;
        const a = imgData[idx + 3];
        if (a < 55) continue;

        const r1 = hashInt(seedIdx * 2654435761);
        const r2 = hashInt(seedIdx * 1597334677);
        const r3 = hashInt(seedIdx * 3812015801);
        const r4 = hashInt(seedIdx * 974152339);
        const localX = px + effStep / 2 - cw / 2;
        const localY = py + effStep / 2 - ch / 2;
        const horizBias = localX / Math.max(1, cw / 2);

        tiles.push({
          x: localX,
          y: localY,
          size: effStep,
          r: imgData[idx],
          g: imgData[idx + 1],
          b: imgData[idx + 2],
          a: a / 255,
          scatterX: (r1 - 0.5) * 2.1 + horizBias * 0.45,
          scatterY: (r2 - 0.5) * 1.9 - 0.35,
          rotSpeed: (r3 - 0.5) * Math.PI * 2.4,
          delay: Math.min(0.42, Math.abs(horizBias) * 0.24 + r4 * 0.2),
          tintKind: r4 > 0.88 ? 1 : r4 < 0.12 ? 2 : 0,
        });
        seedIdx++;
        if (tiles.length >= maxTiles) break;
      }
      if (tiles.length >= maxTiles) break;
    }
  } catch {
    return [];
  }

  if (pixelSampleCache.size >= MAX_PIXEL_CACHE_ENTRIES) {
    const firstKey = pixelSampleCache.keys().next().value;
    if (firstKey) pixelSampleCache.delete(firstKey);
  }
  pixelSampleCache.set(key, tiles);
  return tiles;
}

/**
 * Renders Pixel Dissolve particle tiles onto the main context.
 * dissolveAmount = 0 -> crisp assembled text; 1 -> fully scattered & vanished squares.
 */
export function renderPixelDissolveParticles(
  ctx: CanvasRenderingContext2D,
  tiles: PixelTile[],
  dissolveAmount: number,
  maxW: number,
  totalH: number
): void {
  const amt = Math.max(0, Math.min(1, dissolveAmount));
  if (tiles.length === 0) return;
  const spreadRadius = Math.max(110, Math.hypot(maxW, totalH) * 0.42);

  ctx.save();
  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i];
    // Staggered per-tile progress so breakup sweeps organically across letters
    const localP = Math.max(0, Math.min(1, (amt - tile.delay * 0.65) / Math.max(0.28, 1 - tile.delay * 0.65)));
    const eased = localP * localP * (3 - 2 * localP);
    if (eased >= 0.995) continue;

    const px = tile.x + tile.scatterX * spreadRadius * eased;
    const py = tile.y + tile.scatterY * spreadRadius * eased * 0.72;
    const scale = 1 - eased * 0.55 + Math.sin(localP * Math.PI) * 0.25;
    const s = Math.max(1.2, tile.size * scale * 0.94);
    const alpha = tile.a * (1 - Math.pow(localP, 1.55));
    if (alpha <= 0.02) continue;

    const baseAlpha = ctx.globalAlpha;
    const angle = eased > 0.04 ? tile.rotSpeed * eased : 0;
    ctx.globalAlpha = baseAlpha * alpha;
    if (tile.tintKind === 1 && eased > 0.12) {
      ctx.fillStyle = '#22D3EE';
    } else if (tile.tintKind === 2 && eased > 0.12) {
      ctx.fillStyle = '#EC4899';
    } else {
      ctx.fillStyle = `rgb(${tile.r},${tile.g},${tile.b})`;
    }
    if (Math.abs(angle) > 0.06) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    } else {
      ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }
    ctx.globalAlpha = baseAlpha;
  }
  ctx.restore();
}

/**
 * Renders television-style static noise, scanline interference, rolling V-hold bar,
 * and horizontal tracking tear slices directly over an offscreen raster of the text.
 */
export function renderStaticNoiseTextLayer(
  ctx: CanvasRenderingContext2D,
  drawGlyphsFn: (targetCtx: CanvasRenderingContext2D) => void,
  boxW: number,
  boxH: number,
  timeSec: number,
  intensity: number // 0..1
): void {
  const k = Math.max(0, Math.min(1, intensity));
  if (typeof document === 'undefined' || k < 0.01) {
    drawGlyphsFn(ctx);
    return;
  }

  const cw = Math.max(80, Math.min(960, Math.ceil(boxW + 64)));
  const ch = Math.max(48, Math.min(540, Math.ceil(boxH + 44)));
  if (!scratchSliceCanvas) {
    scratchSliceCanvas = document.createElement('canvas');
  }
  if (scratchSliceCanvas.width !== cw || scratchSliceCanvas.height !== ch) {
    scratchSliceCanvas.width = cw;
    scratchSliceCanvas.height = ch;
  }
  const sctx = scratchSliceCanvas.getContext('2d');
  if (!sctx) {
    drawGlyphsFn(ctx);
    return;
  }

  const frameSeed = Math.floor(timeSec * 24);
  const rand = mulberry32(frameSeed * 919 + 42);

  // 1. Draw base glyphs cleanly onto scratch canvas
  sctx.clearRect(0, 0, cw, ch);
  sctx.save();
  sctx.translate(cw / 2, ch / 2);
  drawGlyphsFn(sctx);

  // 2. Clip TV snow / analog grain STRICTLY inside letter alpha (`source-atop`)
  sctx.globalCompositeOperation = 'source-atop';
  const grainCount = Math.round(70 + k * 150);
  for (let i = 0; i < grainCount; i++) {
    const gx = -cw / 2 + rand() * cw;
    const gy = -ch / 2 + rand() * ch;
    const gw = 2.0 + rand() * (4.5 + k * 10);
    const gh = rand() > 0.68 ? 3.0 : 1.6;
    const bright = rand() > 0.45 ? 255 : 18;
    const alpha = (0.24 + rand() * 0.62) * k;
    sctx.fillStyle = `rgba(${bright},${bright},${bright},${alpha.toFixed(2)})`;
    sctx.fillRect(gx, gy, gw, gh);
  }

  // Rolling horizontal analog interference band inside letters
  const rollY = (((timeSec * 1.35) % 1) - 0.5) * ch;
  const bandGrad = sctx.createLinearGradient(0, rollY - 12, 0, rollY + 12);
  bandGrad.addColorStop(0, 'rgba(255,255,255,0)');
  bandGrad.addColorStop(0.5, `rgba(224,242,254,${(0.45 * k).toFixed(2)})`);
  bandGrad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = bandGrad;
  sctx.fillRect(-cw / 2, rollY - 12, cw, 24);
  sctx.restore();

  // 3. Analog phosphor chromatic bleed (subtle ghost passes)
  if (k > 0.14) {
    ctx.save();
    const bleedX = (2 + k * 6) * (rand() > 0.5 ? 1 : -1);
    ctx.globalAlpha *= 0.34 * k;
    ctx.drawImage(scratchSliceCanvas, -cw / 2 - bleedX, -ch / 2);
    ctx.globalAlpha *= 0.85;
    ctx.drawImage(scratchSliceCanvas, -cw / 2 + bleedX * 0.8, -ch / 2);
    ctx.restore();
  }

  // 4. Slice-tear horizontal bands onto the main canvas (authentic CRT sync jitter!)
  const sliceCount = Math.max(6, Math.min(18, Math.round(ch / 9)));
  const sliceH = ch / sliceCount;
  for (let i = 0; i < sliceCount; i++) {
    const sy = i * sliceH;
    const tearRoll = hash2D(i, frameSeed, 777);
    const shouldTear = tearRoll > 1 - k * 0.42;
    const shiftX = shouldTear ? (hash2D(i, frameSeed, 991) - 0.5) * 34 * k : (hash2D(i, frameSeed, 313) - 0.5) * 3 * k;
    ctx.drawImage(
      scratchSliceCanvas,
      0,
      sy,
      cw,
      sliceH + 0.5,
      -cw / 2 + shiftX,
      -ch / 2 + sy,
      cw,
      sliceH + 0.5
    );
  }

  // 5. External CRT scanlines & brief horizontal signal-dropout bars
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${(0.16 * k).toFixed(2)})`;
  for (let y = -boxH * 0.52; y < boxH * 0.52; y += 5) {
    if (hash2D(Math.round(y), frameSeed, 55) > 0.65) {
      ctx.fillRect(-boxW * 0.55, y, boxW * 1.1, 1.4);
    }
  }
  const dropoutBars = Math.floor(k * 3);
  for (let b = 0; b < dropoutBars; b++) {
    if (hash2D(b, frameSeed, 404) > 0.62) {
      const by = (hash2D(b, frameSeed, 808) - 0.5) * boxH * 0.85;
      const bw = boxW * (0.28 + hash2D(b, frameSeed, 202) * 0.55);
      const bx = (hash2D(b, frameSeed, 606) - 0.5) * boxW * 0.6;
      ctx.fillStyle = b % 2 === 0 ? `rgba(6,182,212,${(0.45 * k).toFixed(2)})` : `rgba(255,255,255,${(0.55 * k).toFixed(2)})`;
      ctx.fillRect(bx - bw / 2, by, bw, 2.5);
    }
  }
  ctx.restore();
}

/**
 * Draws computer-error corner brackets, fault header badge, and digital interruption blocks.
 */
export function renderErrorTextOverlay(
  ctx: CanvasRenderingContext2D,
  boxW: number,
  boxH: number,
  errorInfo: CorruptedTextResult,
  progress: number, // 0..1
  intensity = 1,
  persistentBadge = false
): void {
  const activeAlpha = persistentBadge ? Math.max(0.75, 1 - progress * 0.25) : Math.max(0, 1 - Math.pow(progress, 2.6));
  if (activeAlpha <= 0.02) return;

  const hw = boxW * 0.54;
  const hh = boxH * 0.56;
  const corner = Math.max(10, Math.min(20, Math.min(hw, hh) * 0.35));

  ctx.save();
  ctx.globalAlpha *= activeAlpha * intensity;

  // Warning corner brackets (red / cyan chromatic offset)
  const drawBrackets = (ox: number, oy: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    // TL
    ctx.moveTo(-hw + ox, -hh + corner + oy);
    ctx.lineTo(-hw + ox, -hh + oy);
    ctx.lineTo(-hw + corner + ox, -hh + oy);
    // TR
    ctx.moveTo(hw - corner + ox, -hh + oy);
    ctx.lineTo(hw + ox, -hh + oy);
    ctx.lineTo(hw + ox, -hh + corner + oy);
    // BL
    ctx.moveTo(-hw + ox, hh - corner + oy);
    ctx.lineTo(-hw + ox, hh + oy);
    ctx.lineTo(-hw + corner + ox, hh + oy);
    // BR
    ctx.moveTo(hw - corner + ox, hh + oy);
    ctx.lineTo(hw + ox, hh + oy);
    ctx.lineTo(hw + ox, hh - corner + oy);
    ctx.stroke();
  };

  drawBrackets(-1.5, 0, '#22D3EE');
  drawBrackets(1.5, 0, '#EF4444');

  // Monospace computer-error tag above top-left corner
  const badgeText = `[${errorInfo.errorCode} · ${errorInfo.statusTag}${errorInfo.cursorVisible ? '_' : ' '}]`;
  ctx.font = '700 11px "JetBrains Mono", "Courier New", monospace';
  const tw = ctx.measureText(badgeText).width + 12;
  ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
  ctx.fillRect(-hw, -hh - 20, tw, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, -hw + 6, -hh - 12);

  // Brief horizontal digital interruption block
  if (errorInfo.interrupted) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.fillRect(-hw * 1.05, -boxH * 0.14, hw * 2.1, Math.max(8, boxH * 0.22));
    ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.fillRect(-hw * 0.8, boxH * 0.08, hw * 1.6, 4);
  }

  ctx.restore();
}

export interface GlitchComboPreset {
  id: string;
  name: string;
  tag: string;
  description: string;
  sample: string;
  stylePatch: Partial<TextStyleConfig>;
  inId: string;
  inDuration: number;
  outId?: string;
  outDuration?: number;
  loopId?: string;
  loopSpeed?: number;
  comboId?: string;
  keyframesFactory: (duration: number) => Keyframe[];
}

/**
 * Category 8: Creative Glitch Animation Combinations & Advanced Styles.
 * Each combo orchestrates multiple effects, animation tracks, styles, and keyframes
 * together as one-tap production presets.
 */
export const GLITCH_COMBOS: GlitchComboPreset[] = [
  {
    id: 'gcombo-signal-hijack',
    name: 'Signal Hijack',
    tag: 'TV Static + Tear',
    description: 'Television noise reveal paired with CRT tracking interference loop and pixel dissolve exit.',
    sample: 'SIGNAL LOST // 03:42',
    stylePatch: {
      visualEffect: 'vhs-static',
      color: '#F8FAFC',
      glowColor: '#22D3EE',
      glowIntensity: 14,
      fontFamily: 'Courier New',
      fontWeight: 900,
      letterSpacing: 3,
      bgOpacity: 0.45,
      bgColor: '#09090B',
    },
    inId: 'in-static-noise',
    inDuration: 0.9,
    loopId: 'loop-vhs-tracking',
    loopSpeed: 1.2,
    outId: 'out-pixel-dissolve',
    outDuration: 0.7,
    keyframesFactory: (dur) => [
      { id: 'gk-sh-1', timeOffset: 0, property: 'scaleX', value: 1.12, easing: 'ease-out' },
      { id: 'gk-sh-2', timeOffset: Math.min(0.45, dur * 0.25), property: 'scaleX', value: 1.0, easing: 'ease-out' },
      { id: 'gk-sh-3', timeOffset: 0, property: 'opacity', value: 0.85, easing: 'linear' },
      { id: 'gk-sh-4', timeOffset: Math.min(0.5, dur * 0.3), property: 'opacity', value: 1.0, easing: 'linear' },
    ],
  },
  {
    id: 'gcombo-system-crash',
    name: 'System Crash 404',
    tag: 'Error + Fault HUD',
    description: 'Broken-character computer error decode with warning brackets, tremor loop, and glitch tear exit.',
    sample: 'FATAL ERROR 404',
    stylePatch: {
      visualEffect: 'terminal-error',
      color: '#FEE2E2',
      glowColor: '#EF4444',
      glowIntensity: 18,
      fontFamily: 'JetBrains Mono',
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 2,
      bgColor: '#09090B',
      bgOpacity: 0.78,
      bgRadius: 4,
    },
    inId: 'in-error-text',
    inDuration: 1.1,
    loopId: 'loop-flicker',
    loopSpeed: 1.4,
    outId: 'out-glitch-out',
    outDuration: 0.5,
    keyframesFactory: (dur) => [
      { id: 'gk-sc-1', timeOffset: 0, property: 'x', value: -0.02, easing: 'linear' },
      { id: 'gk-sc-2', timeOffset: Math.min(0.18, dur * 0.1), property: 'x', value: 0.02, easing: 'linear' },
      { id: 'gk-sc-3', timeOffset: Math.min(0.36, dur * 0.2), property: 'x', value: 0, easing: 'ease-out' },
    ],
  },
  {
    id: 'gcombo-pixel-vaporize',
    name: 'Pixel Vaporize',
    tag: 'Assemble + Scatter',
    description: 'Square particles assemble from space into a Cyber Prism title, pulse, then shatter back into pixels.',
    sample: 'DIGITAL REALITY',
    stylePatch: {
      visualEffect: 'cyber-prism',
      color: '#E0F2FE',
      glowColor: '#22D3EE',
      glowIntensity: 20,
      fontFamily: 'Impact',
      fontWeight: 900,
      letterSpacing: 3,
      bgOpacity: 0,
    },
    inId: 'in-pixel-dissolve',
    inDuration: 1.0,
    loopId: 'loop-pixel-dissolve',
    loopSpeed: 1.0,
    outId: 'out-pixel-dissolve',
    outDuration: 0.9,
    keyframesFactory: (dur) => [
      { id: 'gk-pv-1', timeOffset: 0, property: 'scaleX', value: 0.92, easing: 'ease-out' },
      { id: 'gk-pv-2', timeOffset: 0, property: 'scaleY', value: 0.92, easing: 'ease-out' },
      { id: 'gk-pv-3', timeOffset: Math.min(0.9, dur * 0.4), property: 'scaleX', value: 1.04, easing: 'ease-in-out' },
      { id: 'gk-pv-4', timeOffset: Math.min(0.9, dur * 0.4), property: 'scaleY', value: 1.04, easing: 'ease-in-out' },
      { id: 'gk-pv-5', timeOffset: Math.max(0.95, dur * 0.85), property: 'scaleX', value: 1.12, easing: 'ease-in' },
      { id: 'gk-pv-6', timeOffset: Math.max(0.95, dur * 0.85), property: 'scaleY', value: 1.12, easing: 'ease-in' },
    ],
  },
  {
    id: 'gcombo-overload-surge',
    name: 'Cyber Overload',
    tag: 'RGB Surge + Flash',
    description: 'High-impact combo layering Flash In, Signal Overload chromatic bursts, and Static Noise exit.',
    sample: 'OVERDRIVE MODE',
    stylePatch: {
      visualEffect: 'cyber-prism',
      color: '#FFFFFF',
      glowColor: '#EC4899',
      glowIntensity: 24,
      fontFamily: 'Impact',
      fontWeight: 900,
      textTransform: 'uppercase',
      letterSpacing: 4,
      bgOpacity: 0,
    },
    inId: 'in-glitch-in',
    inDuration: 0.55,
    comboId: 'combo-signal-overload',
    outId: 'out-static-noise',
    outDuration: 0.65,
    keyframesFactory: (dur) => [
      { id: 'gk-co-1', timeOffset: 0, property: 'scaleX', value: 1.24, easing: 'bounce' },
      { id: 'gk-co-2', timeOffset: 0, property: 'scaleY', value: 1.24, easing: 'bounce' },
      { id: 'gk-co-3', timeOffset: Math.min(0.4, dur * 0.25), property: 'scaleX', value: 1.0, easing: 'ease-out' },
      { id: 'gk-co-4', timeOffset: Math.min(0.4, dur * 0.25), property: 'scaleY', value: 1.0, easing: 'ease-out' },
      { id: 'gk-co-5', timeOffset: Math.min(0.6, dur * 0.5), property: 'hue', value: 25, easing: 'ease-in-out' },
      { id: 'gk-co-6', timeOffset: Math.max(0.65, dur * 0.9), property: 'hue', value: 0, easing: 'ease-in-out' },
    ],
  },
  {
    id: 'gcombo-corrupt-broadcast',
    name: 'Corrupt Broadcast',
    tag: 'Error + Static + Surge',
    description: 'Combines Error Text decoding with VHS Static noise texture and harmonic RGB surge.',
    sample: 'BROADCAST INTERCEPT',
    stylePatch: {
      visualEffect: 'vhs-static',
      color: '#E0F2FE',
      glowColor: '#38BDF8',
      glowIntensity: 16,
      fontFamily: 'Courier New',
      fontWeight: 800,
      textTransform: 'uppercase',
      letterSpacing: 2.5,
      bgColor: '#0F172A',
      bgOpacity: 0.68,
    },
    inId: 'in-error-text',
    inDuration: 1.0,
    comboId: 'combo-rgb-surge',
    loopId: 'loop-vhs-tracking',
    loopSpeed: 0.9,
    outId: 'out-static-noise',
    outDuration: 0.6,
    keyframesFactory: (dur) => [
      { id: 'gk-cb-1', timeOffset: 0, property: 'rotation', value: -2, easing: 'ease-out' },
      { id: 'gk-cb-2', timeOffset: Math.min(0.35, dur * 0.2), property: 'rotation', value: 1.5, easing: 'ease-in-out' },
      { id: 'gk-cb-3', timeOffset: Math.min(0.7, dur * 0.35), property: 'rotation', value: 0, easing: 'ease-out' },
    ],
  },
];
