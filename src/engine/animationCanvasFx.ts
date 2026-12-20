import type { AnimMaskShape, EvaluatedAnimTransform } from './animationTypes';

let splitScratchCanvas: HTMLCanvasElement | null = null;

function getSplitScratch(w: number, h: number): { canvas: HTMLCanvasElement; sctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!splitScratchCanvas) splitScratchCanvas = document.createElement('canvas');
  const cw = Math.max(2, Math.round(w));
  const ch = Math.max(2, Math.round(h));
  if (splitScratchCanvas.width !== cw || splitScratchCanvas.height !== ch) {
    splitScratchCanvas.width = cw;
    splitScratchCanvas.height = ch;
  }
  const sctx = splitScratchCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.clearRect(0, 0, cw, ch);
  return { canvas: splitScratchCanvas, sctx };
}

function buildStarPath(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points = 5
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Applies geometric, directional, and cinematic clipping masks centered at (0,0).
 */
export function applyAnimMaskClip(
  ctx: CanvasRenderingContext2D,
  shape: AnimMaskShape,
  rawProgress: number,
  boxW: number,
  boxH: number
): void {
  if (shape === 'none' || rawProgress >= 0.995) return;
  const p = Math.max(0.005, Math.min(1, rawProgress));
  const hw = boxW * 0.52;
  const hh = boxH * 0.52;
  const maxR = Math.hypot(hw, hh) * 1.06;

  ctx.beginPath();
  switch (shape) {
    case 'wipe-right':
      ctx.rect(-hw, -hh, boxW * 1.04 * p, boxH * 1.04);
      break;
    case 'wipe-left':
      ctx.rect(hw - boxW * 1.04 * p, -hh, boxW * 1.04 * p, boxH * 1.04);
      break;
    case 'wipe-down':
      ctx.rect(-hw, -hh, boxW * 1.04, boxH * 1.04 * p);
      break;
    case 'wipe-up':
      ctx.rect(-hw, hh - boxH * 1.04 * p, boxW * 1.04, boxH * 1.04 * p);
      break;
    case 'horizontal-open':
      ctx.rect(-hw * p, -hh, hw * 2 * p, hh * 2);
      break;
    case 'vertical-open':
      ctx.rect(-hw, -hh * p, hw * 2, hh * 2 * p);
      break;
    case 'portrait': {
      const pw = Math.min(hw, hh * 0.62) * (0.25 + 0.75 * p);
      const ph = hh * (0.35 + 0.65 * p);
      ctx.roundRect(-pw, -ph, pw * 2, ph * 2, Math.max(8, (1 - p) * 48));
      break;
    }
    case 'diamond': {
      const dx = hw * 1.48 * p;
      const dy = hh * 1.48 * p;
      ctx.moveTo(0, -dy);
      ctx.lineTo(dx, 0);
      ctx.lineTo(0, dy);
      ctx.lineTo(-dx, 0);
      ctx.closePath();
      break;
    }
    case 'circle':
    case 'radial':
    case 'mask-reveal':
    case 'mask-close': {
      ctx.arc(0, 0, maxR * p, 0, Math.PI * 2);
      break;
    }
    case 'shutter': {
      const sides = 6;
      const r = maxR * p;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 + (1 - p) * 0.7;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'circular-scan': {
      const start = -Math.PI / 2;
      const end = start + Math.PI * 2 * p;
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, start, end);
      ctx.closePath();
      break;
    }
    case 'donut': {
      const outer = maxR * (0.2 + 0.85 * p);
      const inner = Math.max(0, outer * (1 - p) * 0.68);
      ctx.arc(0, 0, outer, 0, Math.PI * 2, false);
      if (inner > 2) {
        ctx.moveTo(inner, 0);
        ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
      }
      ctx.clip('evenodd');
      return;
    }
    case 'star': {
      buildStarPath(ctx, maxR * 1.15 * p, maxR * 0.52 * p, 5);
      break;
    }
  }
  ctx.clip();
}

/**
 * Renders genuine split-panel, blinds, sliding doors, checkerboard, puzzle,
 * domino, slice-rotate, trisect, cube, magic-cube, and 3D card animations.
 */
export function renderSplitAnd3DLayer(
  ctx: CanvasRenderingContext2D,
  animEval: EvaluatedAnimTransform,
  boxW: number,
  boxH: number,
  drawCenteredSource: (targetCtx: CanvasRenderingContext2D) => void
): boolean {
  const mode = animEval.splitMode;
  const k = Math.max(0, Math.min(1, animEval.splitProgress));
  if (mode === 'none') return false;
  if (mode !== 'cube' && mode !== 'magic-cube' && mode !== 'card-3d' && k <= 0.008) return false;

  const pad = 28;
  const cw = Math.max(8, Math.round(boxW + pad * 2));
  const ch = Math.max(8, Math.round(boxH + pad * 2));
  const scratch = getSplitScratch(cw, ch);
  if (!scratch) return false;

  scratch.sctx.save();
  scratch.sctx.translate(cw / 2, ch / 2);
  drawCenteredSource(scratch.sctx);
  scratch.sctx.restore();

  const src = scratch.canvas;
  const x0 = -cw / 2;
  const y0 = -ch / 2;
  const v = animEval.splitVariant || 1;

  if (mode === 'stripe-merge' || mode === 'stripe-split') {
    const count = 6;
    const stripH = ch / count;
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const slide = mode === 'stripe-merge' ? dir * k * cw * 0.8 : dir * k * cw * 0.9;
      ctx.save();
      ctx.globalAlpha *= mode === 'stripe-split' ? Math.max(0, 1 - k * 0.9) : 1;
      ctx.drawImage(src, 0, i * stripH, cw, stripH, x0 + slide, y0 + i * stripH, cw, stripH);
      ctx.restore();
    }
    return true;
  }

  if (mode === 'blinds') {
    const count = 7;
    const stripH = ch / count;
    for (let i = 0; i < count; i++) {
      const openScale = Math.max(0.06, 1 - k * 0.88);
      const cy = y0 + (i + 0.5) * stripH;
      ctx.save();
      ctx.translate(0, cy);
      ctx.scale(1, openScale);
      ctx.drawImage(src, 0, i * stripH, cw, stripH, x0, -stripH / 2, cw, stripH);
      ctx.restore();
    }
    return true;
  }

  if (mode === 'sliding-doors') {
    const halfW = cw / 2;
    const shift = k * halfW * (v === 2 ? 0.52 : 0.42);
    ctx.drawImage(src, 0, 0, halfW, ch, x0 - shift, y0, halfW, ch);
    ctx.drawImage(src, halfW, 0, halfW, ch, x0 + halfW + shift, y0, halfW, ch);
    return true;
  }

  if (mode === 'split-vertical') {
    const halfH = ch / 2;
    const shift = k * halfH * (v === 2 ? 0.55 : 0.36);
    const sway = v === 2 ? k * 14 : 0;
    ctx.drawImage(src, 0, 0, cw, halfH, x0 - sway, y0 - shift, cw, halfH);
    ctx.drawImage(src, 0, halfH, cw, halfH, x0 + sway, y0 + halfH + shift, cw, halfH);
    return true;
  }

  if (mode === 'bisect') {
    if (v === 1) {
      const halfW = cw / 2;
      const shift = k * halfW * 0.38;
      ctx.drawImage(src, 0, 0, halfW, ch, x0 - shift, y0 - k * 18, halfW, ch);
      ctx.drawImage(src, halfW, 0, halfW, ch, x0 + halfW + shift, y0 + k * 18, halfW, ch);
    } else {
      const halfH = ch / 2;
      ctx.drawImage(src, 0, 0, cw, halfH, x0 - k * cw * 0.22, y0 - k * 24, cw, halfH);
      ctx.drawImage(src, 0, halfH, cw, halfH, x0 + k * cw * 0.22, y0 + halfH + k * 24, cw, halfH);
    }
    return true;
  }

  if (mode === 'trisect' || mode === 'triplets') {
    const thirdW = cw / 3;
    for (let i = 0; i < 3; i++) {
      const offY = i === 0 ? -k * 52 : i === 2 ? k * 52 : k * (v === 2 ? -22 : 16);
      const offX = (i - 1) * k * (mode === 'triplets' ? 32 : 24);
      ctx.save();
      ctx.translate(offX, offY);
      if (mode === 'triplets' && v === 2) {
        ctx.rotate((i - 1) * k * 0.14);
      }
      ctx.drawImage(src, i * thirdW, 0, thirdW, ch, x0 + i * thirdW, y0, thirdW, ch);
      ctx.restore();
    }
    return true;
  }

  if (mode === 'checker' || mode === 'revolving-checker') {
    const cols = 4;
    const rows = 4;
    const tw = cw / cols;
    const th = ch / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const parity = (r + c) % 2 === 0 ? 1 : -1;
        const cx = x0 + (c + 0.5) * tw;
        const cy = y0 + (r + 0.5) * th;
        ctx.save();
        ctx.translate(cx + (mode === 'checker' ? parity * k * (v === 2 ? 28 : 20) : 0), cy);
        if (mode === 'revolving-checker') {
          ctx.rotate(parity * k * (v === 2 ? Math.PI * 0.5 : Math.PI * 0.35));
          const s = Math.max(0.25, 1 - k * 0.32);
          ctx.scale(s, s);
        }
        ctx.drawImage(src, c * tw, r * th, tw, th, -tw / 2, -th / 2, tw, th);
        ctx.restore();
      }
    }
    return true;
  }

  if (mode === 'puzzle') {
    const cols = 3;
    const rows = 3;
    const tw = cw / cols;
    const th = ch / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const dx = ((c - 1) * 34 + Math.sin(idx * 2.3) * 18) * k;
        const dy = ((r - 1) * 34 + Math.cos(idx * 1.9) * 18) * k;
        const rot = ((idx % 2 === 0 ? 1 : -1) * k * 0.28);
        ctx.save();
        ctx.translate(x0 + (c + 0.5) * tw + dx, y0 + (r + 0.5) * th + dy);
        ctx.rotate(rot);
        ctx.drawImage(src, c * tw, r * th, tw, th, -tw / 2, -th / 2, tw, th);
        ctx.restore();
      }
    }
    return true;
  }

  if (mode === 'slice-rotate' || mode === 'domino') {
    const count = mode === 'domino' ? 4 : 3;
    const sw = cw / count;
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const delayFactor = mode === 'domino' ? Math.max(0, Math.min(1, k * 1.4 - i * 0.14)) : k;
      ctx.save();
      ctx.translate(x0 + (i + 0.5) * sw, 0);
      ctx.rotate(dir * delayFactor * (mode === 'domino' ? 0.36 : v === 2 ? -0.28 : 0.28));
      ctx.translate(0, dir * delayFactor * (v === 2 ? -24 : 24));
      ctx.drawImage(src, i * sw, 0, sw, ch, -sw / 2, y0, sw, ch);
      ctx.restore();
    }
    return true;
  }

  if (mode === 'cube' || mode === 'magic-cube') {
    const angle = k * Math.PI * (v % 2 === 0 ? 1 : 2);
    const faceScaleX = Math.max(0.08, Math.abs(Math.cos(angle)));
    const depthScale = 0.8 + Math.abs(Math.cos(angle)) * 0.2;
    const skew = Math.sin(angle) * (mode === 'magic-cube' ? 0.38 : 0.24) * (v % 2 === 0 ? -1 : 1);
    const tilt = mode === 'magic-cube' ? Math.sin(k * Math.PI * 2) * 0.22 : (v >= 3 ? Math.sin(angle) * 0.14 : 0);

    // Subtle adjacent cube side shading
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${(0.28 * Math.abs(Math.sin(angle))).toFixed(2)})`;
    ctx.transform(faceScaleX, skew, tilt, depthScale, 0, 0);
    ctx.drawImage(src, x0, y0, cw, ch);
    ctx.fillRect(x0 + pad, y0 + pad, boxW, boxH);
    ctx.restore();
    return true;
  }

  if (mode === 'card-3d') {
    const angle = k * Math.PI * (v % 2 === 0 ? 2 : 1.5);
    const sx = Math.max(0.1, Math.abs(Math.cos(angle)));
    const sy = 0.86 + Math.sin(k * Math.PI) * 0.14;
    const skewY = Math.sin(angle) * (0.14 + (v % 3) * 0.06);
    const rot = (v >= 4 ? Math.sin(k * Math.PI * 2) * 0.16 : 0);
    ctx.save();
    ctx.rotate(rot);
    ctx.transform(sx, skewY, 0, sy, 0, 0);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 22;
    ctx.drawImage(src, x0, y0, cw, ch);
    ctx.restore();
    return true;
  }

  return false;
}

/**
 * Draws atmospheric post-layer overlays (light leak, glow, shadow fade,
 * water ripple dissolve, ink spread, spray particles, ghost/double exposure).
 */
export function renderAtmosphericAnimOverlays(
  ctx: CanvasRenderingContext2D,
  animEval: EvaluatedAnimTransform,
  boxW: number,
  boxH: number,
  localTime: number
): void {
  const hw = boxW * 0.5;
  const hh = boxH * 0.5;

  if (animEval.lightLeakAlpha > 0.02) {
    ctx.save();
    const g = ctx.createLinearGradient(-hw, -hh, hw, hh);
    g.addColorStop(0, `rgba(251, 146, 60, ${(animEval.lightLeakAlpha * 0.72).toFixed(2)})`);
    g.addColorStop(0.45, `rgba(253, 224, 71, ${(animEval.lightLeakAlpha * 0.42).toFixed(2)})`);
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, boxW, boxH);
    ctx.restore();
  }

  if (animEval.glowAlpha > 0.02) {
    ctx.save();
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.max(boxW, boxH) * 0.65);
    g.addColorStop(0, `rgba(255, 255, 255, ${(animEval.glowAlpha * 0.68).toFixed(2)})`);
    g.addColorStop(0.5, `rgba(56, 189, 248, ${(animEval.glowAlpha * 0.25).toFixed(2)})`);
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, boxW, boxH);
    ctx.restore();
  }

  if (animEval.shadowAlpha > 0.02) {
    ctx.save();
    const g = ctx.createRadialGradient(0, 0, boxW * 0.12, 0, 0, Math.max(boxW, boxH) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${(animEval.shadowAlpha * 0.85).toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, boxW, boxH);
    ctx.restore();
  }

  if (animEval.waterDissolveAmount > 0.04) {
    const k = animEval.waterDissolveAmount;
    ctx.save();
    ctx.strokeStyle = `rgba(186, 230, 253, ${(k * 0.55).toFixed(2)})`;
    ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      const r = (Math.max(boxW, boxH) * 0.16 * i * (0.4 + k * 0.9)) + Math.sin(localTime * 6 + i) * 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (animEval.inkSpreadAmount > 0.04) {
    const k = animEval.inkSpreadAmount;
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${(k * 0.42).toFixed(2)})`;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const dist = (1 - k * 0.3) * hw * 0.38;
      const rx = Math.cos(ang) * dist;
      const ry = Math.sin(ang) * dist * 0.65;
      const rad = Math.max(12, Math.min(boxW, boxH) * (0.12 + k * 0.24));
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (animEval.sprayAmount > 0.04) {
    const k = animEval.sprayAmount;
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + k * 1.4;
      const dist = (0.15 + (i % 5) * 0.18) * k * Math.max(boxW, boxH) * 0.6;
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist;
      const sz = 2 + (i % 4) * 1.4;
      ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${(k * 0.72).toFixed(2)})` : `rgba(56,189,248,${(k * 0.65).toFixed(2)})`;
      ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
    }
    ctx.restore();
  }

  if (animEval.doubleExposureAlpha > 0.03) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(animEval.doubleExposureAlpha * 0.35).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw + 12 * animEval.doubleExposureAlpha, -hh - 8 * animEval.doubleExposureAlpha, boxW, boxH);
    ctx.restore();
  }

  if (animEval.ghostAlpha > 0.03) {
    ctx.save();
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, `rgba(255,255,255,${(animEval.ghostAlpha * 0.28).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-hw, -hh, boxW, boxH);
    ctx.restore();
  }
}
