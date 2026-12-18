import { hash2D, hashInt, mulberry32 } from './glitchTextEngine';

/**
 * 100% Offline Deterministic Frame-Buffer Glitch VFX Engine.
 * Reuses a single cached offscreen canvas per dimension so real-time mobile
 * playback & export stay silky fast with ZERO external downloads.
 *
 * Covers all video, analog, motion, distortion, flicker, and advanced glitch
 * styles from the 50-style encyclopedia (#1–#27 and #41–#50) plus legacy kinds.
 */

let fxScratchCanvas: HTMLCanvasElement | null = null;
let fxTinyCanvas: HTMLCanvasElement | null = null;
let fxPrevFrameCanvas: HTMLCanvasElement | null = null;
let lastPrevClipKey = '';

function ensureFxCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!fxScratchCanvas) fxScratchCanvas = document.createElement('canvas');
  if (fxScratchCanvas.width !== w || fxScratchCanvas.height !== h) {
    fxScratchCanvas.width = w;
    fxScratchCanvas.height = h;
  }
  return fxScratchCanvas;
}

function ensureTinyCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!fxTinyCanvas) fxTinyCanvas = document.createElement('canvas');
  const tw = Math.max(8, w);
  const th = Math.max(8, h);
  if (fxTinyCanvas.width !== tw || fxTinyCanvas.height !== th) {
    fxTinyCanvas.width = tw;
    fxTinyCanvas.height = th;
  }
  return fxTinyCanvas;
}

function ensurePrevCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!fxPrevFrameCanvas) fxPrevFrameCanvas = document.createElement('canvas');
  if (fxPrevFrameCanvas.width !== w || fxPrevFrameCanvas.height !== h) {
    fxPrevFrameCanvas.width = w;
    fxPrevFrameCanvas.height = h;
  }
  return fxPrevFrameCanvas;
}

export function clearGlitchFxBuffers(): void {
  fxScratchCanvas = null;
  fxTinyCanvas = null;
  fxPrevFrameCanvas = null;
  lastPrevClipKey = '';
}

/**
 * Snapshot helper for true RGB-channel/slice/warp/melt/mosaic/echo post-processing.
 * Copies current rendered scene pixels into scratch canvas before mutating ctx.
 */
function snapshotFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): HTMLCanvasElement | null {
  const scratch = ensureFxCanvas(width, height);
  if (!scratch) return null;
  const sctx = scratch.getContext('2d');
  if (!sctx) return null;
  sctx.clearRect(0, 0, width, height);
  sctx.drawImage(ctx.canvas, 0, 0, width, height);
  return scratch;
}

function drawScanlines(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gap: number,
  alpha: number,
  scrollY = 0
): void {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(3)})`;
  const off = ((scrollY % gap) + gap) % gap;
  for (let y = off; y < height; y += gap) {
    ctx.fillRect(0, y, width, Math.max(1, Math.floor(gap * 0.42)));
  }
  ctx.restore();
}

function drawStaticSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  intensity: number,
  bandY?: number,
  bandH?: number
): void {
  const frameSeed = Math.floor(timeSec * 24);
  const rand = mulberry32(frameSeed * 7919 + 1337);
  const y0 = bandY ?? 0;
  const h = bandH ?? height;
  const count = Math.round(110 + intensity * 240);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const gx = rand() * width;
    const gy = y0 + rand() * h;
    const gw = 2 + rand() * (10 + intensity * 26);
    const gh = rand() > 0.72 ? 3 : 1.5;
    const bright = rand() > 0.42 ? 255 : 0;
    const a = (0.14 + rand() * 0.58) * intensity;
    ctx.fillStyle = `rgba(${bright},${bright},${bright},${a.toFixed(2)})`;
    ctx.fillRect(gx, gy, gw, gh);
  }
  ctx.restore();
}

function drawRgbSliceSplit(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  width: number,
  height: number,
  shiftPx: number,
  alpha = 0.55
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  ctx.drawImage(src, -shiftPx, 0, width, height);
  ctx.fillStyle = 'rgba(6, 182, 212, 0.24)';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  ctx.drawImage(src, shiftPx, 0, width, height);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawHorizontalChannelSplit(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  width: number,
  height: number,
  shiftX: number,
  shiftY = 0
): void {
  // Fast crisp additive red/cyan separation via compositing tint masks
  ctx.save();
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.78;
  ctx.drawImage(src, -shiftX, -shiftY, width, height);
  ctx.fillStyle = 'rgba(255, 0, 72, 0.22)';
  ctx.fillRect(-shiftX, -shiftY, width, height);
  ctx.drawImage(src, shiftX, shiftY, width, height);
  ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
  ctx.fillRect(shiftX, shiftY, width, height);
  ctx.globalAlpha = 0.85;
  ctx.drawImage(src, 0, 0, width, height);
  ctx.restore();
}

function drawScreenTearSlices(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  width: number,
  height: number,
  slices: number,
  maxShift: number,
  timeSec: number,
  seed: number,
  seamFlash = true
): void {
  const frameSeed = Math.floor(timeSec * 18);
  const sh = height / slices;
  ctx.save();
  for (let i = 0; i < slices; i++) {
    const sy = i * sh;
    const roll = hash2D(i, frameSeed, seed);
    const shift = roll > 0.52 ? (hash2D(i, frameSeed, seed + 19) - 0.5) * 2 * maxShift : 0;
    ctx.drawImage(src, 0, sy, width, sh + 0.5, shift, sy, width, sh + 0.5);
    if (seamFlash && Math.abs(shift) > maxShift * 0.45) {
      ctx.fillStyle = hash2D(i, frameSeed, seed + 41) > 0.5 ? 'rgba(34,211,238,0.65)' : 'rgba(255,255,255,0.7)';
      ctx.fillRect(0, sy, width, 1.5);
    }
  }
  ctx.restore();
}

function drawPixelMosaicRegion(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  width: number,
  height: number,
  blockSize: number,
  rx = 0,
  ry = 0,
  rw = width,
  rh = height
): void {
  const cols = Math.max(4, Math.round(rw / Math.max(4, blockSize)));
  const rows = Math.max(4, Math.round(rh / Math.max(4, blockSize)));
  const tiny = ensureTinyCanvas(cols, rows);
  if (!tiny) return;
  const tctx = tiny.getContext('2d');
  if (!tctx) return;
  tctx.clearRect(0, 0, cols, rows);
  tctx.drawImage(src, rx, ry, rw, rh, 0, 0, cols, rows);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tiny, 0, 0, cols, rows, rx, ry, rw, rh);
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number, strength: number): void {
  ctx.save();
  const g = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.22,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.68
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${Math.min(0.95, strength).toFixed(2)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawHudBrackets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  timeSec: number,
  label = 'CYBER::LINK'
): void {
  const pad = Math.round(Math.min(width, height) * 0.055);
  const cLen = Math.round(Math.min(width, height) * 0.075);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // TL
  ctx.moveTo(pad, pad + cLen); ctx.lineTo(pad, pad); ctx.lineTo(pad + cLen, pad);
  // TR
  ctx.moveTo(width - pad - cLen, pad); ctx.lineTo(width - pad, pad); ctx.lineTo(width - pad, pad + cLen);
  // BL
  ctx.moveTo(pad, height - pad - cLen); ctx.lineTo(pad, height - pad); ctx.lineTo(pad + cLen, height - pad);
  // BR
  ctx.moveTo(width - pad - cLen, height - pad); ctx.lineTo(width - pad, height - pad); ctx.lineTo(width - pad, height - pad - cLen);
  ctx.stroke();

  ctx.font = '700 10px "JetBrains Mono", "Courier New", monospace';
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const blink = Math.floor(timeSec * 4) % 2 === 0 ? '●' : '○';
  ctx.fillText(`${blink} ${label} // ${timeSec.toFixed(2)}s`, pad + 6, pad + 6);
  ctx.restore();
}

function drawMatrixRain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  intensity: number
): void {
  const glyphs = 'アイウエオカキクケコ0101サシスセソ79XYZ';
  const colW = Math.max(14, Math.round(width / 30));
  const cols = Math.ceil(width / colW);
  ctx.save();
  ctx.font = `700 ${Math.round(colW * 0.85)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c++) {
    const speed = 110 + hashInt(c * 131 + 7) * 200;
    const offset = hashInt(c * 571 + 19) * height * 1.4;
    const headY = ((timeSec * speed + offset) % (height + 160)) - 80;
    const tailLen = 5 + Math.floor(hashInt(c * 97) * 9);
    for (let j = 0; j < tailLen; j++) {
      const y = headY - j * colW;
      if (y < -20 || y > height + 20) continue;
      const alpha = (1 - j / tailLen) * (0.28 + intensity * 0.62);
      const chIdx = Math.floor(hash2D(c, j + Math.floor(timeSec * 10), 42) * glyphs.length);
      ctx.fillStyle =
        j === 0
          ? `rgba(220, 255, 232, ${Math.min(0.95, alpha * 1.35).toFixed(2)})`
          : `rgba(0, 255, 65, ${alpha.toFixed(2)})`;
      ctx.fillText(glyphs[chIdx], c * colW + colW * 0.5, y);
    }
  }
  ctx.restore();
}

/**
 * Full-frame offline Glitch Post-Processor.
 * Applied directly to the active frame buffer whenever an `effect` clip renders.
 * Supports all 37 non-transition, non-text styles (#1–#27, #41–#50) + legacy kinds.
 */
export function applyGlitchEffectToFrame(
  ctx: CanvasRenderingContext2D,
  kind: string,
  localTime: number,
  duration: number,
  width: number,
  height: number,
  intensity = 0.85
): void {
  const k = Math.max(0.05, Math.min(1, intensity));
  const frameSeed = Math.floor(localTime * 24);
  const clipProg = Math.max(0, Math.min(1, localTime / Math.max(0.2, duration)));

  // Legacy quick effects
  if (kind === 'vhs-scanlines') {
    drawScanlines(ctx, width, height, 6, 0.22 * k, localTime * 28);
    return;
  }
  if (kind === 'light-leak') {
    ctx.save();
    const g = ctx.createRadialGradient(width * 0.15, height * 0.2, 10, width * 0.15, height * 0.2, width * 0.85);
    g.addColorStop(0, `rgba(249, 115, 22, ${(0.35 + 0.12 * Math.sin(localTime * 2)) * k})`);
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return;
  }

  const src = snapshotFrame(ctx, width, height);
  if (!src) return;

  switch (kind) {
    // 1. RGB Split Glitch
    case 'rgb-glitch':
    case 'rgb-split': {
      const pulse = Math.abs(Math.sin(localTime * 11)) > 0.35 ? 1 : 0.35;
      const shift = (8 + k * 24) * pulse;
      drawHorizontalChannelSplit(ctx, src, width, height, shift, Math.sin(localTime * 17) * 3 * k);
      break;
    }

    // 2. Pixel Glitch
    case 'pixel-glitch': {
      const step = Math.floor(localTime * 8);
      const block = Math.round(12 + k * 34 + (step % 3) * 8);
      drawPixelMosaicRegion(ctx, src, width, height, block);
      // Random crisp band reverting clean for selective corruption look
      const bandY = hashInt(step * 43) * height * 0.7;
      const bandH = height * (0.14 + hashInt(step * 91) * 0.16);
      ctx.drawImage(src, 0, bandY, width, bandH, 0, bandY, width, bandH);
      break;
    }

    // 3. Screen Tear Glitch
    case 'screen-tear': {
      drawScreenTearSlices(ctx, src, width, height, 10, (18 + k * 56), localTime, 303, true);
      break;
    }

    // 4. Data Corruption Glitch
    case 'data-corruption': {
      drawScreenTearSlices(ctx, src, width, height, 12, 26 * k, localTime, 404, false);
      const count = 4 + Math.round(k * 5);
      for (let i = 0; i < count; i++) {
        const bx = hash2D(i, frameSeed, 11) * width * 0.75;
        const by = hash2D(i, frameSeed, 22) * height * 0.85;
        const bw = width * (0.18 + hash2D(i, frameSeed, 33) * 0.36);
        const bh = 12 + hash2D(i, frameSeed, 44) * 38;
        if (i % 3 === 0) {
          drawPixelMosaicRegion(ctx, src, width, height, 18 + Math.round(k * 20), bx, by, bw, bh);
        } else {
          ctx.save();
          ctx.globalCompositeOperation = i % 2 === 0 ? 'difference' : 'screen';
          ctx.fillStyle = i % 2 === 0 ? `rgba(255,0,170,${(0.65 * k).toFixed(2)})` : `rgba(0,255,65,${(0.55 * k).toFixed(2)})`;
          ctx.fillRect(bx, by, bw, bh);
          ctx.restore();
        }
      }
      break;
    }

    // 5. Buffering Glitch
    case 'buffering-glitch': {
      ctx.save();
      ctx.filter = `blur(${(1.5 + k * 2.5).toFixed(1)}px) brightness(${Math.round(88 - k * 22)}%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      // Subtle dimmed overlay + crisp rotating loading ring
      ctx.save();
      ctx.fillStyle = `rgba(9, 9, 11, ${(0.28 + k * 0.2).toFixed(2)})`;
      ctx.fillRect(0, 0, width, height);
      const r = Math.min(width, height) * 0.068;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(4, r * 0.16);
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
      ctx.stroke();

      const startAng = localTime * Math.PI * 2.8;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, r, startAng, startAng + Math.PI * 1.15);
      ctx.stroke();
      ctx.restore();
      break;
    }

    // 6. TV Static Glitch
    case 'tv-static': {
      ctx.save();
      ctx.filter = `grayscale(${Math.round(45 + k * 55)}%) contrast(${Math.round(108 + k * 28)}%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      drawStaticSnow(ctx, width, height, localTime, Math.min(1, 0.35 + k * 0.65));
      drawScanlines(ctx, width, height, 4, 0.14 * k, localTime * 40);
      break;
    }

    // 7. VHS Glitch
    case 'vhs-glitch': {
      ctx.save();
      ctx.filter = `contrast(92%) saturate(${Math.round(100 - k * 25)}%) sepia(14%) brightness(102%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      drawRgbSliceSplit(ctx, src, width, height, 4 + k * 6, 0.32 * k);
      // Rolling tracking noise bar
      const barH = height * 0.1;
      const barY = height - ((localTime * height * 0.38) % (height + barH));
      drawStaticSnow(ctx, width, height, localTime, k, barY, barH);
      drawScanlines(ctx, width, height, 5, 0.14 * k, localTime * 15);
      // Authentic VCR play stamp
      ctx.save();
      ctx.font = `700 ${Math.max(12, Math.round(width * 0.032))}px "Courier New", monospace`;
      ctx.fillStyle = 'rgba(241,245,249,0.82)';
      ctx.fillText('PLAY ▶', width * 0.06, height * 0.08);
      ctx.fillText('SP · 00:0' + Math.floor(localTime % 10) + ':24', width * 0.06, height * 0.93);
      ctx.restore();
      break;
    }

    // 8. CRT Glitch
    case 'crt-glitch': {
      ctx.save();
      ctx.filter = `contrast(${Math.round(112 + k * 18)}%) brightness(104%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      drawScanlines(ctx, width, height, 4, 0.28 * k, 0);
      // Vertical rolling phosphor refresh bar
      const rollY = ((localTime * 0.55) % 1) * height;
      const grad = ctx.createLinearGradient(0, rollY - 40, 0, rollY + 40);
      grad.addColorStop(0, 'rgba(6,182,212,0)');
      grad.addColorStop(0.5, `rgba(165,243,252,${(0.24 * k).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(6,182,212,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, rollY - 40, width, 80);
      drawVignette(ctx, width, height, 0.65 * k + 0.18);
      // Curved monitor frame mask corners
      ctx.save();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(10, Math.round(width * 0.045));
      ctx.beginPath();
      ctx.roundRect(0, 0, width, height, Math.round(Math.min(width, height) * 0.08));
      ctx.stroke();
      ctx.restore();
      break;
    }

    // 9. Signal Interference Glitch
    case 'signal-interference': {
      const jitterX = (hashInt(frameSeed * 37) - 0.5) * 18 * k;
      ctx.save();
      ctx.filter = `saturate(${Math.round(100 - k * 45)}%)`;
      ctx.drawImage(src, jitterX, 0, width, height);
      ctx.restore();
      // Traveling hash lines & dark sync bands
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const y = hash2D(i, frameSeed, 71) * height;
        const h = hash2D(i, frameSeed, 73) > 0.7 ? 14 : 2;
        ctx.fillStyle =
          hash2D(i, frameSeed, 79) > 0.45
            ? `rgba(255,255,255,${(0.26 * k).toFixed(2)})`
            : `rgba(0,0,0,${(0.45 * k).toFixed(2)})`;
        ctx.fillRect(0, y, width, h);
      }
      ctx.restore();
      drawScanlines(ctx, width, height, 3, 0.15 * k, localTime * 60);
      break;
    }

    // 10. Old TV Glitch (True vertical hold roll wrap + monochrome + bezel)
    case 'old-tv': {
      const gap = Math.round(height * 0.065);
      const rollOff = ((localTime * 1.15) % 1) * (height + gap);
      ctx.save();
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, width, height);
      ctx.filter = `grayscale(100%) contrast(${Math.round(125 + k * 25)}%) sepia(18%) brightness(${Math.round(92 + (hashInt(frameSeed * 19) - 0.5) * 24)})`;
      ctx.drawImage(src, 0, rollOff, width, height);
      ctx.drawImage(src, 0, rollOff - height - gap, width, height);
      ctx.restore();
      drawStaticSnow(ctx, width, height, localTime, 0.35 * k);
      drawVignette(ctx, width, height, 0.78);
      break;
    }

    // 11. Shake Glitch
    case 'shake-glitch': {
      const amp = (12 + k * 28) * (0.65 + 0.35 * Math.sin(localTime * 31));
      const ox = (hashInt(frameSeed * 53) - 0.5) * 2 * amp;
      const oy = (hashInt(frameSeed * 79) - 0.5) * 2 * amp;
      const rot = (hashInt(frameSeed * 107) - 0.5) * 0.075 * k;
      ctx.save();
      ctx.translate(width / 2 + ox, height / 2 + oy);
      ctx.rotate(rot);
      ctx.scale(1.16, 1.16);
      ctx.drawImage(src, -width / 2, -height / 2, width, height);
      ctx.restore();
      break;
    }

    // 12. Zoom Glitch
    case 'zoom-glitch': {
      const p = (localTime * 2.5) % 1;
      const punch = Math.pow(1 - p, 2.2);
      const scale = 1 + punch * 0.42 * k;
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.drawImage(src, -width / 2, -height / 2, width, height);
      if (punch > 0.25) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = punch * 0.32;
        ctx.scale(1.06, 1.06);
        ctx.drawImage(src, -width / 2, -height / 2, width, height);
      }
      ctx.restore();
      break;
    }

    // 13. Stutter Glitch
    case 'stutter-glitch': {
      const prev = ensurePrevCanvas(width, height);
      const stepBucket = Math.floor(localTime * 7);
      const shouldCapture = lastPrevClipKey !== `${kind}-${stepBucket}`;
      if (prev && shouldCapture) {
        const pctx = prev.getContext('2d');
        pctx?.clearRect(0, 0, width, height);
        pctx?.drawImage(src, 0, 0, width, height);
        lastPrevClipKey = `${kind}-${stepBucket}`;
      }
      const zoomBump = 1 + (stepBucket % 3) * 0.035 * k;
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(zoomBump, zoomBump);
      ctx.drawImage(prev || src, -width / 2, -height / 2, width, height);
      ctx.restore();
      break;
    }

    // 14. Ghost Glitch
    case 'ghost-glitch': {
      ctx.save();
      ctx.drawImage(src, 0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      const drift = 16 + Math.sin(localTime * 4) * 18 * k;
      ctx.globalAlpha = 0.42 * k;
      ctx.drawImage(src, -drift, -drift * 0.2, width * 1.02, height * 1.02);
      ctx.globalAlpha = 0.24 * k;
      ctx.drawImage(src, -drift * 1.9, drift * 0.25, width * 1.05, height * 1.05);
      ctx.restore();
      break;
    }

    // 15. Reverse Glitch
    case 'reverse-glitch': {
      ctx.save();
      ctx.filter = `saturate(${Math.round(100 - k * 40)}%) contrast(112%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      drawScanlines(ctx, width, height, 5, 0.18 * k, -localTime * 90);
      drawStaticSnow(ctx, width, height, localTime, 0.4 * k, ((1 - clipProg) * height) % height, height * 0.07);
      ctx.save();
      ctx.font = `700 ${Math.max(12, Math.round(width * 0.036))}px "Courier New", monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillText('◀◀ REW', width * 0.06, height * 0.09);
      ctx.restore();
      break;
    }

    // 16. Chromatic Aberration Glitch (True Radial Edge Split — center stays sharp!)
    case 'chromatic-aberration': {
      const spread = 0.018 + 0.035 * k * (0.65 + 0.35 * Math.sin(localTime * 5));
      ctx.save();
      ctx.fillStyle = '#050508';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.72;
      ctx.drawImage(src, -width * spread, -height * spread, width * (1 + spread * 2), height * (1 + spread * 2));
      ctx.fillStyle = 'rgba(255, 0, 64, 0.18)';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(src, width * spread * 0.5, height * spread * 0.5, width * (1 - spread), height * (1 - spread));
      ctx.fillStyle = 'rgba(0, 238, 255, 0.18)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 0.86;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      break;
    }

    // 17. Wave Glitch (True horizontal row sinusoidal ripple)
    case 'wave-glitch': {
      const strips = 36;
      const sh = height / strips;
      const amp = 8 + k * 24;
      ctx.save();
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < strips; i++) {
        const y = i * sh;
        const dx = Math.sin(i * 0.42 + localTime * 7.5) * amp;
        ctx.drawImage(src, 0, y, width, sh + 1, dx - amp * 0.25, y, width + amp * 0.5, sh + 1);
      }
      ctx.restore();
      break;
    }

    // 18. Melt Glitch (Downward stretched liquid pixel drip)
    case 'melt-glitch': {
      ctx.save();
      ctx.drawImage(src, 0, 0, width, height);
      const cols = 18;
      const cw = width / cols;
      for (let c = 0; c < cols; c++) {
        const dripRatio = hashInt(c * 97 + 13);
        const startY = height * (0.28 + dripRatio * 0.25);
        const stretchH = height * (0.18 + dripRatio * 0.55) * (0.5 + 0.5 * clipProg) * k;
        ctx.drawImage(src, c * cw, startY, cw + 0.5, 18, c * cw, startY, cw + 0.5, stretchH);
      }
      ctx.restore();
      break;
    }

    // 19. Warp Glitch (Radial concentric barrel/swirl expansion)
    case 'warp-glitch': {
      const rings = 5;
      const strength = 0.26 * k * (0.7 + 0.3 * Math.sin(localTime * 6));
      ctx.save();
      ctx.drawImage(src, 0, 0, width, height);
      for (let r = rings; r >= 1; r--) {
        const frac = r / rings;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2, (width * 0.6) * frac, (height * 0.6) * frac, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(width / 2, height / 2);
        const sc = 1 + (1 - frac) * strength;
        ctx.scale(sc, sc);
        ctx.rotate((1 - frac) * 0.08 * k * Math.sin(localTime * 5));
        ctx.drawImage(src, -width / 2, -height / 2, width, height);
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    // 20. Datamosh Glitch (Smear persistence + chunky diff blocks)
    case 'datamosh-glitch': {
      const prev = ensurePrevCanvas(width, height);
      if (prev) {
        ctx.save();
        ctx.globalAlpha = 0.55 * k;
        const dx = Math.sin(localTime * 3.5) * 14 * k;
        ctx.drawImage(prev, dx, 0, width, height);
        ctx.restore();
      }
      // Blocky difference displacement patches
      for (let i = 0; i < 6; i++) {
        const bx = hash2D(i, frameSeed, 13) * width * 0.72;
        const by = hash2D(i, frameSeed, 29) * height * 0.8;
        const bw = width * (0.16 + hash2D(i, frameSeed, 47) * 0.24);
        const bh = height * (0.08 + hash2D(i, frameSeed, 61) * 0.14);
        ctx.save();
        ctx.globalAlpha = 0.72 * k;
        ctx.drawImage(src, bx, by, bw, bh, bx + (hash2D(i, frameSeed, 71) - 0.5) * 40 * k, by + 10 * k, bw, bh);
        ctx.restore();
      }
      if (prev) {
        const pctx = prev.getContext('2d');
        pctx?.clearRect(0, 0, width, height);
        pctx?.drawImage(ctx.canvas, 0, 0, width, height);
      }
      break;
    }

    // 21. Fragment Glitch (Geometric offset shard slices)
    case 'fragment-glitch': {
      ctx.save();
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 0.55;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.globalAlpha = 1;
      const shards = 6;
      for (let i = 0; i < shards; i++) {
        const sx = (i % 3) * (width / 3);
        const sy = Math.floor(i / 3) * (height / 2);
        const sw = width / 3;
        const sh = height / 2;
        const ox = (hash2D(i, frameSeed, 21) - 0.5) * 34 * k;
        const oy = (hash2D(i, frameSeed, 31) - 0.5) * 26 * k;
        const rot = (hash2D(i, frameSeed, 41) - 0.5) * 0.1 * k;
        ctx.save();
        ctx.translate(sx + sw / 2 + ox, sy + sh / 2 + oy);
        ctx.rotate(rot);
        ctx.scale(1.06, 1.06);
        ctx.drawImage(src, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
        ctx.strokeStyle = 'rgba(34,211,238,0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
        ctx.restore();
      }
      ctx.restore();
      break;
    }

    // 22. Double Image Glitch (50/50 dual-frame oscillating split)
    case 'double-image': {
      const sepX = Math.sin(localTime * 3.8) * (16 + k * 36);
      const sepY = Math.cos(localTime * 2.6) * (6 + k * 10);
      ctx.save();
      ctx.drawImage(src, -sepX, -sepY, width, height);
      ctx.globalAlpha = 0.5;
      ctx.drawImage(src, sepX, sepY, width, height);
      ctx.restore();
      break;
    }

    // 23. Strobe Glitch (Rapid bright/black rhythmic alternation)
    case 'strobe-glitch': {
      const phase = Math.floor(localTime * 16) % 3;
      if (phase === 0) {
        ctx.fillStyle = `rgba(255,255,255,${(0.75 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
      } else if (phase === 1) {
        ctx.fillStyle = `rgba(0,0,0,${(0.85 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
      }
      break;
    }

    // 24. Flicker Glitch (Irregular dying fluorescent voltage drops)
    case 'flicker-glitch': {
      const drop = hashInt(Math.floor(localTime * 15) * 89 + 17);
      if (drop > 0.55) {
        const dark = (drop - 0.55) * 1.9 * k;
        ctx.fillStyle = `rgba(5, 12, 10, ${Math.min(0.88, dark).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
      }
      break;
    }

    // 25. Flash Glitch (Instant white spike + exponential decay)
    case 'flash-glitch': {
      const p = (localTime * 1.8) % 1;
      const alpha = Math.pow(1 - p, 2.8) * Math.min(1, 0.45 + k * 0.55);
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(224,242,254,${(alpha * 0.6).toFixed(2)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    // 26. Blackout Glitch (Razor dead-black frame voids)
    case 'blackout-glitch': {
      const roll = hashInt(Math.floor(localTime * 10) * 61);
      if (roll > 0.66 - k * 0.16) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
      }
      break;
    }

    // 27. Color Flicker Glitch (Rapid neon wash cycling)
    case 'color-flicker': {
      const palette = ['#06B6D4', '#EC4899', '#A855F7', '#FACC15', '#10B981'];
      const idx = Math.floor(localTime * 14) % palette.length;
      ctx.save();
      ctx.globalCompositeOperation = idx === 2 ? 'difference' : 'overlay';
      ctx.globalAlpha = 0.55 * k;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    // 41. Velocity Glitch
    case 'velocity-glitch': {
      const beat = Math.pow(Math.max(0, Math.sin(localTime * 6.28)), 4);
      const scale = 1 + beat * 0.24 * k;
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.drawImage(src, -width / 2, -height / 2, width, height);
      ctx.restore();
      if (beat > 0.25) {
        drawRgbSliceSplit(ctx, src, width, height, beat * 16 * k, beat * 0.45);
        ctx.fillStyle = `rgba(255,255,255,${(beat * 0.25 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
      }
      break;
    }

    // 42. Smooth Glitch
    case 'smooth-glitch': {
      const wave = Math.sin(localTime * 2.6);
      drawRgbSliceSplit(ctx, src, width, height, wave * 6 * k, 0.34 * k);
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = `rgba(224,242,254,${(0.18 * Math.abs(wave) * k).toFixed(2)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      break;
    }

    // 43. Fast Color Glitch
    case 'fast-color-glitch': {
      const step = Math.floor(localTime * 16);
      const hues = [0, 90, 180, -90];
      ctx.save();
      ctx.filter = `hue-rotate(${hues[step % hues.length]}deg) saturate(${Math.round(130 + k * 45)}%) contrast(120%)`;
      const scale = 1 + (step % 2) * 0.08 * k;
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);
      ctx.drawImage(src, -width / 2, -height / 2, width, height);
      ctx.restore();
      if (step % 4 === 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'difference';
        ctx.fillStyle = `rgba(255,255,255,${(0.65 * k).toFixed(2)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
      break;
    }

    // 44. Cutout Glitch (Dimmed BG + offset cyan/magenta silhouette clones)
    case 'cutout-glitch': {
      ctx.save();
      ctx.filter = `grayscale(70%) brightness(65%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      const split = Math.sin(localTime * 6) * 34 * k;
      // Left cyan clone oval
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(width / 2 - split, height / 2, width * 0.28, height * 0.36, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(src, -split, 0, width, height);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.36)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      // Right magenta clone oval
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(width / 2 + split, height / 2, width * 0.28, height * 0.36, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(src, split, 0, width, height);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.36)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      // Crisp center foreground
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(width / 2, height / 2, width * 0.27, height * 0.35, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      break;
    }

    // 45. Matrix Glitch (Deep emerald phosphor grade + real digital code rain)
    case 'matrix-glitch': {
      ctx.save();
      ctx.filter = `grayscale(80%) contrast(132%) brightness(82%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = '#00FF41';
      ctx.globalAlpha = 0.55 * k;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      drawMatrixRain(ctx, width, height, localTime, k);
      drawScanlines(ctx, width, height, 4, 0.2 * k, localTime * 10);
      break;
    }

    // 46. Misery Glitch (Cold desaturated gloomy echo + dark vignette + blink)
    case 'misery-glitch': {
      ctx.save();
      ctx.filter = `grayscale(68%) contrast(120%) brightness(84%)`;
      ctx.drawImage(src, 0, 0, width, height);
      ctx.globalAlpha = 0.22 * k;
      ctx.drawImage(src, Math.sin(localTime * 1.8) * 14, 0, width, height);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      drawVignette(ctx, width, height, 0.72);
      drawStaticSnow(ctx, width, height, localTime, 0.14 * k);
      break;
    }

    // 47. Ghosting Glitch (Tri-channel cyan/magenta/violet fanned echoes)
    case 'ghosting-glitch': {
      const fan = 18 + Math.sin(localTime * 4) * 20 * k;
      ctx.save();
      ctx.filter = 'brightness(72%)';
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      const ghosts = [
        { ox: -fan * 1.6, scale: 1.09, tint: 'rgba(139,92,246,0.34)', alpha: 0.34 * k },
        { ox: -fan * 0.85, scale: 1.05, tint: 'rgba(236,72,153,0.38)', alpha: 0.42 * k },
        { ox: fan * 0.9, scale: 1.04, tint: 'rgba(6,182,212,0.42)', alpha: 0.48 * k },
      ];
      for (const g of ghosts) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = g.alpha;
        ctx.translate(width / 2 + g.ox, height / 2);
        ctx.scale(g.scale, g.scale);
        ctx.drawImage(src, -width / 2, -height / 2, width, height);
        ctx.fillStyle = g.tint;
        ctx.fillRect(-width / 2, -height / 2, width, height);
        ctx.restore();
      }
      break;
    }

    // 48. VHS RGB Glitch (Faded tape + rolling static bar + beat-reactive RGB split)
    case 'vhs-rgb': {
      const beat = Math.pow(Math.max(0, Math.sin(localTime * 5.2)), 3);
      ctx.save();
      ctx.filter = 'contrast(94%) saturate(88%) sepia(12%)';
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();
      drawHorizontalChannelSplit(ctx, src, width, height, 4 + beat * 20 * k, 1.5);
      const barY = height - ((localTime * height * 0.45) % (height + 50));
      drawStaticSnow(ctx, width, height, localTime, k * 0.9, barY, height * 0.09);
      drawScanlines(ctx, width, height, 4, 0.16 * k, localTime * 20);
      break;
    }

    // 49. Cyberpunk Glitch (Teal/Magenta grade + tears + prism + locked HUD brackets)
    case 'cyberpunk-glitch': {
      drawScreenTearSlices(ctx, src, width, height, 8, Math.sin(localTime * 9) > 0.5 ? 24 * k : 4, localTime, 909, true);
      ctx.save();
      ctx.globalCompositeOperation = 'overlay';
      const cg = ctx.createLinearGradient(0, 0, width, height);
      cg.addColorStop(0, `rgba(6, 182, 212, ${(0.34 * k).toFixed(2)})`);
      cg.addColorStop(1, `rgba(236, 72, 153, ${(0.34 * k).toFixed(2)})`);
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
      drawRgbSliceSplit(ctx, src, width, height, 6 + Math.sin(localTime * 14) * 6 * k, 0.3 * k);
      drawHudBrackets(ctx, width, height, '#22D3EE', localTime, 'NEO::SYS');
      break;
    }

    // 50. Analog Horror Glitch (Lo-fi green/mono VHS + heavy grain + dark vignette + erratic shocks)
    case 'analog-horror': {
      const shock = hashInt(Math.floor(localTime * 8) * 199) > 0.88;
      ctx.save();
      ctx.filter = `grayscale(88%) contrast(${shock ? 175 : 132}%) brightness(${shock ? 65 : 80}%) sepia(16%)`;
      const z = 1 + clipProg * 0.08 * k;
      ctx.translate(width / 2, height / 2);
      ctx.scale(z, z);
      ctx.drawImage(src, -width / 2, -height / 2, width, height);
      ctx.restore();
      drawStaticSnow(ctx, width, height, localTime, shock ? 0.92 : 0.25 * k);
      drawVignette(ctx, width, height, 0.8);
      if (shock) {
        drawScanlines(ctx, width, height, 3, 0.35, localTime * 70);
      }
      ctx.save();
      ctx.font = `700 ${Math.max(11, Math.round(width * 0.03))}px "Courier New", monospace`;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
      ctx.fillText('REC ●  03:12 AM', width * 0.06, height * 0.075);
      ctx.restore();
      break;
    }

    default:
      break;
  }
}
