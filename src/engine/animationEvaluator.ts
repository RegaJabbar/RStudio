import type { Clip, ClipAnimationConfig } from '../models/types';
import {
  createIdentityAnimTransform,
  type EvaluatedAnimTransform,
} from './animationTypes';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const easeOutCubic = (p: number): number => 1 - Math.pow(1 - p, 3);
const easeInCubic = (p: number): number => p * p * p;
const easeInOutSine = (p: number): number => -(Math.cos(Math.PI * p) - 1) / 2;
const easeOutBack = (p: number, s = 1.70158): number => {
  const t = p - 1;
  return 1 + (s + 1) * t * t * t + s * t * t;
};
const easeOutElastic = (p: number): number => {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * c4) + 1;
};
const easeOutBounce = (x: number): number => {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
};

function applyInAnimation(
  res: EvaluatedAnimTransform,
  inId: string,
  p: number
): void {
  const eo = easeOutCubic(p);
  const ei = easeInCubic(p);
  const el = easeOutElastic(p);
  const bn = easeOutBounce(p);
  const bk = easeOutBack(p, 1.85);
  const inv = 1 - eo;

  switch (inId) {
    // ── 1. Basic & Opacity ────────────────────────────────────────────────
    case 'in-fade-in':
      res.opacity *= 0.1 + 0.9 * p;
      break;
    case 'in-fade-zoom':
      res.opacity *= clamp01(p * 1.15);
      res.scaleX *= 0.78 + 0.22 * eo;
      res.scaleY *= 0.78 + 0.22 * eo;
      break;
    case 'in-flash-in':
      res.flashAlpha += Math.max(0, 1 - p * 1.45) * 0.95;
      res.scaleX *= 1.12 - 0.12 * eo;
      res.scaleY *= 1.12 - 0.12 * eo;
      break;
    case 'in-blur-in':
      res.blur += inv * 18;
      res.opacity *= clamp01(0.18 + p * 0.95);
      res.scaleX *= 1.06 - 0.06 * eo;
      res.scaleY *= 1.06 - 0.06 * eo;
      break;
    case 'in-dissolve':
      res.opacity *= clamp01(Math.pow(p, 0.75));
      res.blur += inv * 5;
      res.sprayAmount = Math.max(res.sprayAmount, inv * 0.32);
      break;
    case 'in-soft-in':
      res.opacity *= easeInOutSine(p);
      res.scaleX *= 0.96 + 0.04 * easeInOutSine(p);
      res.scaleY *= 0.96 + 0.04 * easeInOutSine(p);
      res.blur += (1 - easeInOutSine(p)) * 4;
      break;
    case 'in-flicker-in': {
      const flicker = p < 0.78 ? (Math.sin(p * 42) > 0.05 ? 0.95 : 0.12) : 1;
      res.opacity *= flicker;
      res.glowAlpha += p < 0.78 ? 0.25 * flicker : 0;
      break;
    }
    case 'in-light-sweep':
      res.lightSweepProgress = eo;
      res.clipPercent = Math.min(1, Math.max(0.05, eo * 1.05));
      break;

    // ── 2. Zoom & Scaling ─────────────────────────────────────────────────
    case 'in-zoom-in':
      res.scaleX *= 0.48 + 0.52 * eo;
      res.scaleY *= 0.48 + 0.52 * eo;
      res.opacity *= clamp01(0.25 + p * 1.5);
      break;
    case 'in-zoom-out':
      res.scaleX *= 1.65 - 0.65 * eo;
      res.scaleY *= 1.65 - 0.65 * eo;
      res.opacity *= clamp01(0.2 + p * 1.6);
      break;
    case 'in-pulsing-zooms': {
      const pulse = Math.sin(p * Math.PI * 3.5) * (1 - p) * 0.24;
      const base = 0.65 + 0.35 * eo + pulse;
      res.scaleX *= Math.max(0.2, base);
      res.scaleY *= Math.max(0.2, base);
      res.opacity *= clamp01(p * 2.2);
      break;
    }
    case 'in-mini-zoom':
      res.scaleX *= 1.18 - 0.18 * eo;
      res.scaleY *= 1.18 - 0.18 * eo;
      break;
    case 'in-diamond-zoom':
      res.maskShape = 'diamond';
      res.maskProgress = clamp01(0.02 + eo * 1.05);
      res.scaleX *= 0.8 + 0.2 * eo;
      res.scaleY *= 0.8 + 0.2 * eo;
      break;
    case 'in-scale-up':
      res.scaleX *= Math.max(0.05, eo);
      res.scaleY *= Math.max(0.05, eo);
      res.opacity *= clamp01(p * 1.8);
      break;
    case 'in-pop-up': {
      const s = Math.max(0.1, bk);
      res.scaleX *= s;
      res.scaleY *= s;
      res.opacity *= clamp01(p * 3);
      break;
    }
    case 'in-elastic-in':
      res.scaleX *= Math.max(0.1, el);
      res.scaleY *= Math.max(0.1, 0.85 + 0.15 * eo - Math.sin(p * Math.PI * 4) * (1 - p) * 0.28);
      break;
    case 'in-stretch-in':
      res.scaleX *= 1.9 - 0.9 * eo;
      res.scaleY *= 0.5 + 0.5 * eo;
      res.opacity *= clamp01(p * 2.1);
      break;

    // ── 3. Directional & Sliding ──────────────────────────────────────────
    case 'in-slide-left':
      res.offsetX += inv * 0.92;
      break;
    case 'in-slide-right':
      res.offsetX -= inv * 0.92;
      break;
    case 'in-slide-up':
      res.offsetY += inv * 0.92;
      break;
    case 'in-slide-down':
      res.offsetY -= inv * 0.92;
      break;
    case 'in-scroll-up':
      res.offsetY += inv * 0.65;
      res.maskShape = 'wipe-up';
      res.maskProgress = Math.max(0.04, eo);
      break;
    case 'in-wipe-left':
      res.maskShape = 'wipe-left';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-wipe-right':
    case 'in-wipe-in':
    case 'txt-slide-reveal':
      res.maskShape = 'wipe-right';
      res.maskProgress = Math.max(0.02, eo);
      res.clipPercent = Math.max(0.02, eo);
      break;
    case 'in-wipe-up':
      res.maskShape = 'wipe-up';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-wipe-down':
      res.maskShape = 'wipe-down';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-stripe-merge':
      res.splitMode = 'stripe-merge';
      res.splitProgress = inv;
      break;
    case 'in-mask-reveal':
      res.maskShape = 'mask-reveal';
      res.maskProgress = Math.max(0.02, eo);
      break;

    // ── 4. Rotation & Flipping ────────────────────────────────────────────
    case 'in-rotate-in':
      res.rotation += inv * -48;
      res.scaleX *= 0.58 + 0.42 * eo;
      res.scaleY *= 0.58 + 0.42 * eo;
      break;
    case 'in-spin-in':
      res.rotation += inv * -360;
      res.scaleX *= 0.38 + 0.62 * eo;
      res.scaleY *= 0.38 + 0.62 * eo;
      break;
    case 'in-rotate-open':
      res.rotation += inv * -90;
      res.maskShape = 'radial';
      res.maskProgress = Math.max(0.03, eo);
      res.scaleX *= 0.6 + 0.4 * eo;
      res.scaleY *= 0.6 + 0.4 * eo;
      break;
    case 'in-flip-horizontal':
    case 'in-flip-in':
      res.scaleX *= Math.max(0.04, Math.sin(p * (Math.PI / 2)));
      res.skewY += inv * 12;
      break;
    case 'in-flip-vertical':
      res.scaleY *= Math.max(0.04, Math.sin(p * (Math.PI / 2)));
      res.skewX += inv * 12;
      break;
    case 'in-roll-in':
      res.offsetX -= inv * 0.85;
      res.rotation += inv * -270;
      break;
    case 'in-fold-open':
      res.scaleY *= Math.max(0.04, eo);
      res.skewX += inv * -18;
      res.opacity *= clamp01(p * 1.9);
      break;
    case 'in-vortex-rotate':
      res.rotation += inv * -540;
      res.scaleX *= Math.max(0.04, eo * eo);
      res.scaleY *= Math.max(0.04, eo * eo);
      res.blur += inv * 8;
      res.opacity *= clamp01(p * 1.6);
      break;

    // ── 5. Bounce & Elastic ───────────────────────────────────────────────
    case 'in-bounce-in':
    case 'txt-pop-bounce': {
      const s = 0.1 + 0.9 * bn;
      res.scaleX *= Math.max(0.1, s);
      res.scaleY *= Math.max(0.1, s);
      res.opacity *= clamp01(p * 2.5);
      break;
    }
    case 'in-jump-open':
      res.offsetY += (1 - bn) * 0.48;
      res.scaleX *= 0.72 + 0.28 * bn;
      res.scaleY *= 0.68 + 0.32 * bn;
      res.opacity *= clamp01(p * 2.6);
      break;
    case 'in-pop-in': {
      const s = 0.22 + 0.78 * eo + Math.sin(p * Math.PI) * 0.14;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'in-swing-left':
      res.offsetX -= inv * 0.45;
      res.rotation += Math.sin(p * Math.PI * 2.6) * (1 - p) * -28;
      break;
    case 'in-swing-right':
      res.offsetX += inv * 0.45;
      res.rotation += Math.sin(p * Math.PI * 2.6) * (1 - p) * 28;
      break;
    case 'in-shake-in':
      res.offsetX += Math.sin(p * Math.PI * 9) * (1 - p) * 0.06;
      res.offsetY += Math.cos(p * Math.PI * 7) * (1 - p) * 0.04;
      break;
    case 'in-shake-down':
      res.offsetY -= inv * 0.72;
      res.offsetX += Math.sin(p * Math.PI * 10) * (1 - p) * 0.055;
      break;
    case 'in-rebound':
      res.offsetY += (1 - easeOutBack(p, 2.6)) * 0.42;
      res.scaleX *= 0.8 + 0.2 * easeOutBack(p, 2.2);
      res.scaleY *= 0.8 + 0.2 * easeOutBack(p, 2.2);
      break;
    case 'in-drop-in':
      res.offsetY -= inv * 0.85;
      res.scaleY *= 1 + (1 - p) * 0.15;
      break;
    case 'in-swing-in':
      res.rotation += Math.sin(p * Math.PI * 2.5) * (1 - p) * 22;
      break;

    // ── 6. Text-Specific Entrance ─────────────────────────────────────────
    case 'txt-typewriter':
      res.typewriterRatio = Math.max(0.04, p);
      res.letterRevealMode = 'in';
      break;
    case 'in-txt-ink-print':
      res.inkSpreadAmount = inv;
      res.maskShape = 'wipe-right';
      res.maskProgress = Math.max(0.05, eo);
      res.opacity *= clamp01(0.2 + p * 1.3);
      break;
    case 'in-txt-flutter':
      res.textFlutterAmp = inv * 14;
      res.rotation += Math.sin(p * Math.PI * 4) * (1 - p) * 8;
      res.offsetY -= inv * 0.16;
      res.opacity *= clamp01(p * 1.7);
      break;
    case 'in-txt-donut':
      res.maskShape = 'donut';
      res.maskProgress = Math.max(0.02, eo);
      res.rotation += inv * 32;
      break;
    case 'in-txt-scream': {
      const surge = p < 0.35 ? 1.85 - (p / 0.35) * 0.7 : 1.15 - ((p - 0.35) / 0.65) * 0.15;
      res.scaleX *= surge;
      res.scaleY *= surge;
      res.offsetX += Math.sin(p * Math.PI * 14) * (1 - p) * 0.038;
      res.offsetY += Math.cos(p * Math.PI * 12) * (1 - p) * 0.025;
      res.opacity *= clamp01(p * 3);
      break;
    }
    case 'in-txt-flip-up':
      res.scaleY *= Math.max(0.05, Math.sin(p * Math.PI * 0.5));
      res.offsetY += inv * 0.22;
      res.opacity *= clamp01(p * 1.8);
      break;
    case 'in-txt-wave':
      res.textWaveAmp = inv * 24;
      res.opacity *= clamp01(p * 1.6);
      break;
    case 'in-txt-trail':
      res.offsetX -= inv * 0.55;
      res.textTrailAlpha = inv * 0.65;
      res.opacity *= clamp01(p * 1.5);
      break;
    case 'in-txt-blur-in':
      res.blur += inv * 20;
      res.trackingDelta += inv * 12;
      res.opacity *= clamp01(0.15 + p * 1.1);
      break;
    case 'in-txt-zoom-in':
      res.scaleX *= 0.38 + 0.62 * eo;
      res.scaleY *= 0.38 + 0.62 * eo;
      res.opacity *= clamp01(p * 1.7);
      break;
    case 'in-txt-pop-up': {
      const s = Math.max(0.1, easeOutBack(p, 2.3));
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetY += inv * 0.12;
      res.opacity *= clamp01(p * 3);
      break;
    }
    case 'in-txt-bounce-up':
      res.offsetY += (1 - bn) * 0.44;
      res.opacity *= clamp01(p * 2.2);
      break;
    case 'in-txt-word-by-word':
      res.wordRevealRatio = Math.max(0.01, p);
      res.wordRevealMode = 'in';
      break;
    case 'in-txt-letter-by-letter':
      res.typewriterRatio = Math.max(0.03, p);
      res.letterRevealMode = 'in';
      break;

    // ── 7. Cinematic & Special Entrance ───────────────────────────────────
    case 'in-smoke-reveal':
      res.smokeProgress = eo;
      res.blur += inv * 9;
      res.opacity *= clamp01(0.12 + p * 1.05);
      break;
    case 'in-light-leak-in':
      res.lightLeakAlpha = Math.sin(p * Math.PI) * 0.92;
      res.opacity *= clamp01(p * 1.3);
      res.scaleX *= 1.08 - 0.08 * eo;
      res.scaleY *= 1.08 - 0.08 * eo;
      break;
    case 'in-flash-zoom':
      res.flashAlpha += Math.max(0, 1 - p * 1.6) * 0.95;
      res.scaleX *= 1.55 - 0.55 * eo;
      res.scaleY *= 1.55 - 0.55 * eo;
      break;
    case 'in-camera-focus':
      res.blur += Math.pow(1 - p, 1.8) * 22 + Math.sin(p * Math.PI * 2.5) * (1 - p) * 4;
      res.scaleX *= 1.12 - 0.12 * easeInOutSine(p);
      res.scaleY *= 1.12 - 0.12 * easeInOutSine(p);
      res.opacity *= clamp01(0.2 + p * 1.2);
      break;
    case 'in-motion-blur-in':
      res.offsetX -= inv * 0.6;
      res.blur += inv * 16;
      res.skewX += inv * -14;
      break;
    case 'in-radial-reveal':
    case 'in-mask-expansion':
      res.maskShape = 'radial';
      res.maskProgress = Math.max(0.02, eo);
      res.maskExpandProgress = Math.max(0.03, eo);
      break;
    case 'in-circular-reveal':
      res.maskShape = 'circle';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-shutter-reveal':
      res.maskShape = 'shutter';
      res.maskProgress = Math.max(0.02, eo);
      res.rotation += inv * 24;
      break;
    case 'in-horizontal-open':
      res.maskShape = 'horizontal-open';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-vertical-open':
      res.maskShape = 'vertical-open';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-portrait-open':
      res.maskShape = 'portrait';
      res.maskProgress = Math.max(0.02, eo);
      break;
    case 'in-star-reveal':
      res.maskShape = 'star';
      res.maskProgress = Math.max(0.02, eo);
      res.rotation += inv * -30;
      break;

    // ── Legacy / Glitch In Animations ─────────────────────────────────────
    case 'in-zoom-blur':
      res.scaleX *= 1.38 - 0.38 * eo;
      res.scaleY *= 1.38 - 0.38 * eo;
      res.blur += inv * 14;
      break;
    case 'in-shatter-reveal':
      res.shatterProgress = eo;
      res.opacity *= clamp01(0.25 + p * 1.2);
      break;
    case 'in-particle-reveal':
      res.particleProgress = eo;
      res.opacity *= clamp01(0.15 + p * 1.1);
      break;
    case 'in-glitch-in':
      res.glitchOffset += (1 - p) * Math.sin(p * 42) * 18;
      res.opacity *= p > 0.15 ? 1 : 0.4;
      break;
    case 'in-static-noise': {
      const decay = Math.pow(1 - p, 1.35);
      res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, Math.min(1, decay * 1.12));
      res.glitchOffset += decay * Math.sin(p * 68) * 14;
      res.rgbSplitAmount = Math.max(res.rgbSplitAmount, decay * 0.72);
      res.opacity *= p < 0.14 ? (Math.sin(p * 95) > 0 ? 0.92 : 0.38) : 1;
      break;
    }
    case 'in-error-text': {
      res.errorTextProgress = p;
      const stutter = Math.sin(p * 52) * Math.cos(p * 19);
      if (Math.abs(stutter) > 0.78 && p < 0.76) {
        res.offsetX += stutter * 0.018;
        res.glitchOffset += stutter * 14;
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.85);
      }
      res.opacity *= p < 0.12 ? 0.55 + p * 3.5 : 1;
      break;
    }
    case 'in-rgb-glitch-text': {
      const decay = Math.pow(1 - p, 1.3);
      const snap = Math.sin(p * 64) * Math.cos(p * 23);
      res.rgbSplitAmount = Math.max(res.rgbSplitAmount, Math.min(1, 0.25 + decay * 1.15));
      res.glitchOffset += decay * snap * 22;
      res.offsetX += decay * snap * 0.012;
      res.scaleX *= 1 + decay * 0.08;
      res.opacity *= p < 0.08 ? 0.55 + p * 5 : 1;
      break;
    }
    case 'in-corrupted-text': {
      res.corruptedTextProgress = p;
      const burst = Math.sin(p * 48) * Math.cos(p * 17);
      if (Math.abs(burst) > 0.72 && p < 0.78) {
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.55);
        res.glitchOffset += burst * 9;
      }
      res.opacity *= p < 0.1 ? 0.5 + p * 5 : 1;
      break;
    }
    case 'in-sliced-text-glitch': {
      res.slicedTextProgress = p;
      const decay = Math.pow(1 - p, 1.5);
      res.rgbSplitAmount = Math.max(res.rgbSplitAmount, decay * 0.65);
      res.scaleX *= 1.08 - 0.08 * eo;
      res.opacity *= p < 0.1 ? 0.4 + p * 6 : 1;
      break;
    }
    case 'in-pixel-dissolve':
      res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, Math.pow(1 - p, 1.45));
      break;
    default:
      res.opacity *= 0.15 + 0.85 * p;
      break;
  }
  void ei;
}

function applyOutAnimation(
  res: EvaluatedAnimTransform,
  outId: string,
  p: number
): void {
  const ei = easeInCubic(p);
  const eo = easeOutCubic(p);
  const rem = 1 - p;
  const remEase = 1 - ei;

  switch (outId) {
    // ── 1. Basic & Opacity ────────────────────────────────────────────────
    case 'out-fade-out':
    case 'txt-fade-out':
      res.opacity *= rem;
      if (outId === 'txt-fade-out') res.offsetY -= p * 0.04;
      break;
    case 'out-fade-zoom-out':
      res.opacity *= rem;
      res.scaleX *= 1 - 0.35 * ei;
      res.scaleY *= 1 - 0.35 * ei;
      break;
    case 'out-flash-out':
      res.flashAlpha += p * 0.92;
      res.opacity *= 1 - p * 0.65;
      break;
    case 'out-blur-out':
      res.blur += p * 18;
      res.opacity *= rem;
      break;
    case 'out-dissolve-out':
      res.opacity *= clamp01(Math.pow(rem, 0.8));
      res.sprayAmount = Math.max(res.sprayAmount, p * 0.38);
      res.blur += p * 5;
      break;
    case 'out-soft-out':
      res.opacity *= 1 - easeInOutSine(p);
      res.scaleX *= 1 - 0.04 * easeInOutSine(p);
      res.scaleY *= 1 - 0.04 * easeInOutSine(p);
      break;
    case 'out-flicker-out':
      res.opacity *= p > 0.2 ? (Math.sin(p * 44) > 0.1 ? rem * 1.1 : 0.08) : 1;
      break;
    case 'out-light-sweep-out':
      res.lightSweepProgress = eo;
      res.maskShape = 'wipe-left';
      res.maskProgress = Math.max(0.01, remEase);
      break;

    // ── 2. Zoom & Scaling ─────────────────────────────────────────────────
    case 'out-zoom-in-out': {
      const s = p < 0.35 ? 1 + (p / 0.35) * 0.32 : Math.max(0.02, 1.32 * (1 - (p - 0.35) / 0.65));
      res.scaleX *= s;
      res.scaleY *= s;
      res.opacity *= p > 0.55 ? (1 - (p - 0.55) / 0.45) : 1;
      break;
    }
    case 'out-zoom-out':
      res.scaleX *= Math.max(0.05, 1 - 0.68 * ei);
      res.scaleY *= Math.max(0.05, 1 - 0.68 * ei);
      res.opacity *= rem;
      break;
    case 'out-mini-zoom-out':
      res.scaleX *= 1 - 0.16 * eo;
      res.scaleY *= 1 - 0.16 * eo;
      res.opacity *= rem;
      break;
    case 'out-scale-down':
      res.scaleX *= Math.max(0.02, 1 - ei);
      res.scaleY *= Math.max(0.02, 1 - ei);
      res.opacity *= clamp01(1 - ei * 0.9);
      break;
    case 'out-zoom-pop-out': {
      const s = p < 0.24 ? 1 + (p / 0.24) * 0.18 : Math.max(0.02, 1.18 * (1 - (p - 0.24) / 0.76));
      res.scaleX *= s;
      res.scaleY *= s;
      res.opacity *= clamp01(1 - Math.pow(p, 2));
      break;
    }
    case 'out-zoom-elastic-out':
      res.scaleX *= Math.max(0.02, remEase + Math.sin(p * Math.PI * 3.5) * rem * 0.22);
      res.scaleY *= Math.max(0.02, remEase - Math.sin(p * Math.PI * 3.5) * rem * 0.18);
      res.opacity *= clamp01(1 - ei);
      break;
    case 'out-stretch-out':
      res.scaleX *= 1 + ei * 0.95;
      res.scaleY *= Math.max(0.04, 1 - ei * 0.9);
      res.opacity *= rem;
      break;
    case 'out-pulsing-zoom-out':
      res.scaleX *= Math.max(0.04, rem * (1 + Math.sin(p * Math.PI * 5) * 0.18));
      res.scaleY *= Math.max(0.04, rem * (1 + Math.sin(p * Math.PI * 5) * 0.18));
      res.opacity *= rem;
      break;

    // ── 3. Directional & Sliding ──────────────────────────────────────────
    case 'out-slide-left':
      res.offsetX -= ei * 0.95;
      break;
    case 'out-slide-right':
      res.offsetX += ei * 0.95;
      break;
    case 'out-slide-up':
      res.offsetY -= ei * 0.95;
      break;
    case 'out-slide-down':
      res.offsetY += ei * 0.95;
      break;
    case 'out-scroll-up':
      res.offsetY -= ei * 0.65;
      res.maskShape = 'wipe-up';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-wipe-left':
      res.maskShape = 'wipe-left';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-wipe-right':
      res.maskShape = 'wipe-right';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-wipe-up':
      res.maskShape = 'wipe-up';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-wipe-down':
      res.maskShape = 'wipe-down';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-stripe-split':
      res.splitMode = 'stripe-split';
      res.splitProgress = ei;
      res.opacity *= 1 - p * 0.5;
      break;
    case 'out-mask-close':
      res.maskShape = 'mask-close';
      res.maskProgress = Math.max(0.01, remEase);
      break;

    // ── 4. Rotation & Flipping ────────────────────────────────────────────
    case 'out-rotate-out':
      res.rotation += ei * 52;
      res.scaleX *= Math.max(0.08, 1 - 0.5 * ei);
      res.scaleY *= Math.max(0.08, 1 - 0.5 * ei);
      res.opacity *= rem;
      break;
    case 'out-spin-out':
      res.rotation += ei * 360;
      res.scaleX *= Math.max(0.04, 1 - 0.72 * ei);
      res.scaleY *= Math.max(0.04, 1 - 0.72 * ei);
      res.opacity *= rem;
      break;
    case 'out-rotate-exit':
      res.rotation += ei * -120;
      res.offsetX += ei * 0.65;
      res.opacity *= rem;
      break;
    case 'out-flip-horizontal':
      res.scaleX *= Math.max(0.02, Math.cos(p * (Math.PI / 2)));
      res.skewY += p * 12;
      res.opacity *= clamp01(1 - ei * 0.8);
      break;
    case 'out-flip-vertical':
      res.scaleY *= Math.max(0.02, Math.cos(p * (Math.PI / 2)));
      res.skewX += p * 12;
      res.opacity *= clamp01(1 - ei * 0.8);
      break;
    case 'out-flip-exit':
      res.scaleX *= Math.max(0.02, Math.cos(p * Math.PI * 0.5));
      res.scaleY *= 1 - 0.35 * ei;
      res.rotation += p * 25;
      res.opacity *= rem;
      break;
    case 'out-roll-out':
      res.offsetX += ei * 0.85;
      res.rotation += ei * 270;
      res.opacity *= clamp01(1 - p * 0.7);
      break;
    case 'out-fold-out':
      res.scaleY *= Math.max(0.02, remEase);
      res.skewX += p * 18;
      res.opacity *= clamp01(1 - ei * 0.85);
      break;
    case 'out-vortex-out':
      res.rotation += ei * 540;
      res.scaleX *= Math.max(0.02, remEase * remEase);
      res.scaleY *= Math.max(0.02, remEase * remEase);
      res.blur += ei * 10;
      res.opacity *= rem;
      break;

    // ── 5. Bounce & Elastic ───────────────────────────────────────────────
    case 'out-bounce-out':
      res.offsetY += easeOutBounce(p) * 0.65;
      res.scaleX *= Math.max(0.2, 1 - 0.4 * ei);
      res.scaleY *= Math.max(0.2, 1 - 0.4 * ei);
      res.opacity *= rem;
      break;
    case 'out-pop-down':
      res.offsetY += p < 0.25 ? -0.08 * (p / 0.25) : 0.72 * ((p - 0.25) / 0.75) ** 2;
      res.scaleX *= Math.max(0.15, 1 - 0.5 * ei);
      res.scaleY *= Math.max(0.15, 1 - 0.5 * ei);
      res.opacity *= clamp01(1 - p * 0.9);
      break;
    case 'out-pop-out': {
      const s = p < 0.3 ? 1 + (p / 0.3) * 0.12 : Math.max(0, 1.12 * (1 - (p - 0.3) / 0.7));
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'out-swing-out':
      res.rotation += Math.sin(p * Math.PI * 2.5) * p * 26;
      res.opacity *= rem;
      break;
    case 'out-swing-left':
      res.offsetX -= ei * 0.62;
      res.rotation += Math.sin(p * Math.PI * 2.4) * -18 * p;
      res.opacity *= rem;
      break;
    case 'out-swing-right':
      res.offsetX += ei * 0.62;
      res.rotation += Math.sin(p * Math.PI * 2.4) * 18 * p;
      res.opacity *= rem;
      break;
    case 'out-shake-out':
      res.offsetX += Math.sin(p * Math.PI * 12) * p * 0.065;
      res.offsetY += Math.cos(p * Math.PI * 9) * p * 0.045;
      res.opacity *= rem;
      break;
    case 'out-shake-down':
      res.offsetY += ei * 0.72;
      res.offsetX += Math.sin(p * Math.PI * 11) * 0.045 * (1 - p * 0.3);
      res.opacity *= clamp01(1 - p * 0.8);
      break;
    case 'out-rebound-out':
      res.offsetY += (p < 0.3 ? -0.14 * (p / 0.3) : 0.85 * ((p - 0.3) / 0.7) ** 2);
      res.opacity *= rem;
      break;
    case 'out-elastic-out':
      res.scaleX *= Math.max(0.02, 1 - ei + Math.sin(p * Math.PI * 4) * rem * 0.32);
      res.scaleY *= Math.max(0.02, 1 - ei - Math.sin(p * Math.PI * 4) * rem * 0.24);
      res.opacity *= clamp01(1 - ei);
      break;
    case 'out-spring-out':
      res.scaleX *= Math.max(0.04, 1 + Math.sin(p * Math.PI * 5) * rem * 0.22 - ei * 0.92);
      res.scaleY *= Math.max(0.04, 1 + Math.sin(p * Math.PI * 5) * rem * 0.22 - ei * 0.92);
      res.opacity *= rem;
      break;
    case 'out-slingshot-out':
      if (p < 0.35) {
        res.offsetX -= (p / 0.35) * 0.14;
        res.scaleX *= 0.92;
      } else {
        const sp = (p - 0.35) / 0.65;
        res.offsetX += sp * sp * 1.15;
        res.skewX += sp * 18;
        res.opacity *= 1 - sp * 0.7;
      }
      break;

    // ── 6. Text-Specific Exit ─────────────────────────────────────────────
    case 'out-txt-typewriter':
      res.typewriterRatio = Math.max(0, rem);
      res.letterRevealMode = 'out';
      break;
    case 'out-txt-ink-dissolve':
      res.inkSpreadAmount = p;
      res.blur += p * 6;
      res.opacity *= rem;
      break;
    case 'out-txt-flutter':
      res.textFlutterAmp = p * 16;
      res.offsetY -= ei * 0.24;
      res.rotation += Math.sin(p * Math.PI * 4) * p * 10;
      res.opacity *= rem;
      break;
    case 'out-txt-donut':
      res.maskShape = 'donut';
      res.maskProgress = Math.max(0.01, remEase);
      res.rotation -= p * 36;
      break;
    case 'out-txt-scream':
      res.scaleX *= 1 + ei * 1.25;
      res.scaleY *= 1 + ei * 1.25;
      res.offsetX += Math.sin(p * Math.PI * 16) * p * 0.04;
      res.opacity *= rem;
      break;
    case 'out-txt-flip-down':
      res.scaleY *= Math.max(0.03, Math.cos(p * Math.PI * 0.5));
      res.offsetY += ei * 0.25;
      res.opacity *= rem;
      break;
    case 'out-txt-wave':
      res.textWaveAmp = p * 26;
      res.opacity *= rem;
      break;
    case 'out-txt-trail':
      res.offsetX += ei * 0.55;
      res.textTrailAlpha = p * 0.72;
      res.opacity *= rem;
      break;
    case 'out-txt-blur':
      res.blur += p * 20;
      res.trackingDelta += p * 10;
      res.opacity *= rem;
      break;
    case 'out-txt-zoom-out':
      res.scaleX *= Math.max(0.05, 1 - 0.65 * ei);
      res.scaleY *= Math.max(0.05, 1 - 0.65 * ei);
      res.opacity *= rem;
      break;
    case 'out-txt-pop-out': {
      const s = p < 0.25 ? 1 + (p / 0.25) * 0.16 : Math.max(0.02, 1.16 * (1 - (p - 0.25) / 0.75));
      res.scaleX *= s;
      res.scaleY *= s;
      res.opacity *= rem;
      break;
    }
    case 'out-txt-bounce-down':
      res.offsetY += easeOutBounce(p) * 0.45;
      res.opacity *= rem;
      break;
    case 'out-txt-word-by-word':
      res.wordRevealRatio = Math.max(0, rem);
      res.wordRevealMode = 'out';
      break;
    case 'out-txt-letter-by-letter':
      res.typewriterRatio = Math.max(0, rem);
      res.letterRevealMode = 'out';
      break;
    case 'out-txt-random-chars':
      res.randomCharsOutProgress = p;
      res.opacity *= clamp01(1 - Math.pow(p, 1.8));
      break;
    case 'out-txt-tracking-out':
      res.trackingDelta += ei * 24;
      res.blur += p * 4;
      res.opacity *= rem;
      break;

    // ── 7. Cinematic & Special Exit ───────────────────────────────────────
    case 'out-smoke-out':
      res.smokeProgress = rem;
      res.blur += p * 11;
      res.opacity *= rem;
      break;
    case 'out-light-leak-out':
      res.lightLeakAlpha = p * 0.92;
      res.opacity *= clamp01(1 - p * 0.85);
      break;
    case 'out-flash-zoom-out':
      res.flashAlpha += p * 0.95;
      res.scaleX *= 1 + ei * 0.6;
      res.scaleY *= 1 + ei * 0.6;
      res.opacity *= rem;
      break;
    case 'out-camera-defocus':
      res.blur += p * p * 24;
      res.scaleX *= 1 + p * 0.14;
      res.scaleY *= 1 + p * 0.14;
      res.opacity *= clamp01(1 - ei * 0.95);
      break;
    case 'out-motion-blur-out':
      res.offsetX += ei * 0.62;
      res.blur += p * 16;
      res.skewX += p * 14;
      res.opacity *= rem;
      break;
    case 'out-radial-dissolve':
      res.maskShape = 'radial';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-circular-close':
      res.maskShape = 'circle';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-shutter-close':
      res.maskShape = 'shutter';
      res.maskProgress = Math.max(0.01, remEase);
      res.rotation += p * 22;
      break;
    case 'out-horizontal-close':
      res.maskShape = 'horizontal-open';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-vertical-close':
      res.maskShape = 'vertical-open';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-portrait-close':
      res.maskShape = 'portrait';
      res.maskProgress = Math.max(0.01, remEase);
      break;
    case 'out-star-close':
      res.maskShape = 'star';
      res.maskProgress = Math.max(0.01, remEase);
      res.rotation += p * 32;
      break;
    case 'out-ink-spread-out':
      res.inkSpreadAmount = p;
      res.opacity *= clamp01(1 - Math.pow(p, 1.4));
      break;
    case 'out-water-dissolve':
      res.waterDissolveAmount = p;
      res.blur += p * 6;
      res.opacity *= clamp01(1 - p * 0.85);
      break;
    case 'out-particle-disintegration':
      res.particleProgress = rem;
      res.sprayAmount = Math.max(res.sprayAmount, p * 0.9);
      res.opacity *= clamp01(1 - p * 0.9);
      break;
    case 'out-shrink-disappear':
      res.scaleX *= Math.max(0.01, remEase);
      res.scaleY *= Math.max(0.01, remEase);
      res.opacity *= clamp01(1 - ei);
      break;

    // ── 8. Specialized Exit Styles ────────────────────────────────────────
    case 'out-suction-out':
      res.scaleX *= Math.max(0.02, 1 - ei * 0.95);
      res.scaleY *= Math.max(0.02, 1 - ei * 0.95);
      res.skewX += p * 22;
      res.rotation += ei * 180;
      res.opacity *= clamp01(1 - ei);
      break;
    case 'out-spray-out':
      res.sprayAmount = p;
      res.opacity *= clamp01(1 - Math.pow(p, 1.3));
      break;
    case 'out-circular-scan-out':
      res.maskShape = 'circular-scan';
      res.maskProgress = Math.max(0.01, rem);
      break;
    case 'out-blur-roll-out':
      res.rotation += ei * 320;
      res.blur += p * 18;
      res.offsetX += ei * 0.4;
      res.opacity *= rem;
      break;
    case 'out-shadow-dissolve':
      res.shadowAlpha = Math.sin(p * Math.PI) * 0.85;
      res.opacity *= rem;
      res.offsetY += p * 0.04;
      break;
    case 'out-ghost-out':
      res.ghostAlpha = p * 0.85;
      res.offsetY -= p * 0.08;
      res.opacity *= rem * 0.9;
      break;
    case 'out-double-exposure-out':
      res.doubleExposureAlpha = Math.sin(p * Math.PI) * 0.9;
      res.opacity *= rem;
      break;
    case 'out-outline-disappear':
      res.outlineOnlyAmount = p;
      res.opacity *= clamp01(1 - Math.pow(p, 1.5));
      break;
    case 'out-glow-out':
      res.glowAlpha = Math.sin(p * Math.PI) * 0.95;
      res.opacity *= clamp01(1 - ei);
      break;
    case 'out-neon-flicker-out': {
      const flick = p < 0.72 ? (Math.sin(p * 48) > 0 ? 1 : 0.1) : (1 - (p - 0.72) / 0.28) * 0.25;
      res.opacity *= flick;
      res.glowAlpha += flick * 0.4;
      break;
    }

    // ── Legacy / Glitch Out Animations ────────────────────────────────────
    case 'out-glitch-out':
      res.glitchOffset += p * Math.sin(p * 45) * 22;
      res.opacity *= rem;
      break;
    case 'out-static-noise':
      res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, Math.min(1, p * 1.15));
      res.glitchOffset += p * Math.sin(p * 62) * 18;
      res.rgbSplitAmount = Math.max(res.rgbSplitAmount, p * 0.85);
      res.opacity *= 1 - Math.pow(p, 2.2) * 0.92;
      break;
    case 'out-pixel-dissolve':
      res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, Math.pow(p, 1.15));
      break;
    default:
      res.opacity *= rem;
      break;
  }
}

function applyComboAnimation(
  res: EvaluatedAnimTransform,
  comboId: string,
  p: number,
  t: number
): void {
  const sinPI = Math.sin(p * Math.PI);
  const sin2PI = Math.sin(p * Math.PI * 2);
  const sin4PI = Math.sin(p * Math.PI * 4);
  const envelope = Math.sin(p * Math.PI); // peaks at mid-clip

  switch (comboId) {
    // ── 1. Zoom & Scaling Combo ───────────────────────────────────────────
    case 'combo-zoom-in-out': {
      const s = 1 + Math.sin(p * Math.PI * 2) * 0.22;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'combo-pulse-zoom': {
      const s = 1 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.16;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'combo-bounce-zoom': {
      const s = 0.85 + Math.abs(Math.sin(p * Math.PI * 3.5)) * 0.3 * (1 - p * 0.25);
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3.5)) * 0.05;
      break;
    }
    case 'combo-elastic-zoom':
      res.scaleX *= 1 + Math.sin(p * Math.PI * 5) * envelope * 0.28;
      res.scaleY *= 1 - Math.sin(p * Math.PI * 5) * envelope * 0.2;
      break;
    case 'combo-pop-zoom': {
      const beat = (p * 4) % 1;
      const s = 1 + Math.exp(-beat * 5) * 0.26;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'combo-mini-zoom-shake': {
      const s = 1.05 + sinPI * 0.12;
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetX += Math.sin(p * Math.PI * 16) * 0.015;
      res.offsetY += Math.cos(p * Math.PI * 13) * 0.01;
      break;
    }
    case 'combo-zoom-rotation': {
      const s = 0.92 + sinPI * 0.3;
      res.scaleX *= s;
      res.scaleY *= s;
      res.rotation += sin2PI * 22;
      break;
    }
    case 'combo-zoom-flash': {
      const s = 1 + sinPI * 0.24;
      res.scaleX *= s;
      res.scaleY *= s;
      res.flashAlpha += Math.pow(Math.max(0, Math.sin(p * Math.PI * 4)), 6) * 0.72;
      break;
    }
    case 'combo-zoom-blur': {
      const s = 1 + sinPI * 0.32;
      res.scaleX *= s;
      res.scaleY *= s;
      res.blur += Math.abs(Math.cos(p * Math.PI)) * 6;
      break;
    }
    case 'combo-zoom-swing': {
      const s = 1 + sinPI * 0.16;
      res.scaleX *= s;
      res.scaleY *= s;
      res.rotation += sin2PI * 14;
      break;
    }
    case 'combo-zoom-jump':
      res.scaleX *= 1 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.18;
      res.scaleY *= 1 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.18;
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3)) * 0.09;
      break;
    case 'combo-zoom-rebound': {
      const s = p < 0.5 ? 1 + (p / 0.5) * 0.34 : 1.34 - easeOutBack((p - 0.5) / 0.5, 2.2) * 0.34;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'combo-zoom-shake-out':
      res.scaleX *= 1 + sinPI * 0.2;
      res.scaleY *= 1 + sinPI * 0.2;
      res.offsetX += Math.sin(p * Math.PI * 20) * p * 0.028;
      break;
    case 'combo-zoom-wave':
      res.scaleX *= 1 + Math.sin(p * Math.PI * 4) * 0.12;
      res.scaleY *= 1 + Math.cos(p * Math.PI * 4) * 0.12;
      res.textWaveAmp = 10;
      break;
    case 'combo-zoom-and-fade':
      res.scaleX *= 0.85 + p * 0.32;
      res.scaleY *= 0.85 + p * 0.32;
      res.opacity *= 0.35 + sinPI * 0.65;
      break;

    // ── 2. Rotation & Movement Combo ──────────────────────────────────────
    case 'combo-spin-and-zoom':
      res.rotation += p * 360;
      res.scaleX *= 0.8 + sinPI * 0.42;
      res.scaleY *= 0.8 + sinPI * 0.42;
      break;
    case 'combo-spin-bounce':
      res.rotation += sin2PI * 180;
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3)) * 0.08;
      break;
    case 'combo-spin-shake':
      res.rotation += p * 180 + Math.sin(p * Math.PI * 18) * 6;
      res.offsetX += Math.sin(p * Math.PI * 18) * 0.014;
      break;
    case 'combo-spin-and-slide':
      res.rotation += sin2PI * 95;
      res.offsetX += Math.sin(p * Math.PI * 2) * 0.22;
      break;
    case 'combo-swing-rotation':
      res.rotation += Math.sin(p * Math.PI * 4) * 18 + p * 120;
      break;
    case 'combo-roll-and-bounce':
      res.offsetX += (p - 0.5) * 0.32;
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3)) * 0.09;
      res.rotation += (p - 0.5) * 260;
      break;
    case 'combo-flip-and-zoom':
      res.scaleX *= Math.max(0.08, Math.abs(Math.cos(p * Math.PI * 2)));
      res.scaleY *= 0.9 + sinPI * 0.25;
      break;
    case 'combo-flip-and-spin':
      res.scaleX *= Math.max(0.08, Math.abs(Math.cos(p * Math.PI * 2)));
      res.rotation += sin2PI * 90;
      break;
    case 'combo-rotate-and-fade':
      res.rotation += (p - 0.5) * 90;
      res.opacity *= 0.3 + sinPI * 0.7;
      break;
    case 'combo-rotate-and-shake':
      res.rotation += sin2PI * 20 + Math.sin(p * Math.PI * 20) * 5;
      res.offsetY += Math.cos(p * Math.PI * 16) * 0.012;
      break;
    case 'combo-360-spin':
      res.rotation += easeInOutSine(p) * 360;
      break;
    case 'combo-vortex-spin':
      res.rotation += p * 540;
      res.scaleX *= 0.55 + sinPI * 0.65;
      res.scaleY *= 0.55 + sinPI * 0.65;
      res.skewX += sin4PI * 12;
      break;
    case 'combo-twist-and-zoom':
      res.skewX += sin2PI * 20;
      res.rotation += sin2PI * 18;
      res.scaleX *= 1 + sinPI * 0.22;
      res.scaleY *= 1 + sinPI * 0.22;
      break;
    case 'combo-roll-and-slide':
      res.offsetX += sin2PI * 0.24;
      res.rotation += sin2PI * 110;
      break;
    case 'combo-flip-bounce':
      res.scaleX *= Math.max(0.08, Math.abs(Math.cos(p * Math.PI * 2)));
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3)) * 0.07;
      break;

    // ── 3A. Wave, Bounce & Distortion ─────────────────────────────────────
    case 'combo-slide-and-wave':
      res.offsetX += (1 - easeOutCubic(Math.min(1, p * 2))) * 0.35;
      res.skewY += sin4PI * 8;
      res.textWaveAmp = 14;
      break;
    case 'combo-wave-and-slide':
      res.skewX += sin4PI * 9;
      res.offsetX -= easeInCubic(Math.max(0, (p - 0.5) * 2)) * 0.35;
      res.textWaveAmp = 14;
      break;
    case 'combo-enlarge-and-bounce':
      res.scaleX *= 1 + easeOutBounce(p) * 0.24;
      res.scaleY *= 1 + easeOutBounce(p) * 0.24;
      break;
    case 'combo-shrink-and-bounce':
      res.scaleX *= Math.max(0.45, 1.2 - easeOutBounce(p) * 0.36);
      res.scaleY *= Math.max(0.45, 1.2 - easeOutBounce(p) * 0.36);
      break;
    case 'combo-distort-and-stretch':
      res.skewX += sin2PI * 22;
      res.scaleX *= 1 + sinPI * 0.28;
      res.scaleY *= 1 - sinPI * 0.16;
      break;
    case 'combo-stretch-and-distort':
      res.scaleY *= 1 + sinPI * 0.28;
      res.scaleX *= 1 - sinPI * 0.16;
      res.skewY += sin4PI * 16;
      break;
    case 'combo-pendulum-1':
      res.rotation += Math.sin(p * Math.PI * 4) * 18;
      res.offsetX += Math.sin(p * Math.PI * 4) * 0.05;
      break;
    case 'combo-pendulum-2':
      res.rotation += Math.cos(p * Math.PI * 3) * 24 * (1 - p * 0.2);
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 3)) * 0.04;
      break;
    case 'combo-distort-left':
      res.skewX += -sinPI * 26;
      res.offsetX -= sinPI * 0.08;
      break;
    case 'combo-distort-right':
      res.skewX += sinPI * 26;
      res.offsetX += sinPI * 0.08;
      break;
    case 'combo-wobble':
      res.skewX += Math.sin(p * Math.PI * 6) * 12;
      res.skewY += Math.cos(p * Math.PI * 5) * 9;
      res.rotation += Math.sin(p * Math.PI * 6) * 6;
      break;
    case 'combo-zoom-1':
      res.scaleX *= 0.8 + easeOutCubic(p) * 0.32;
      res.scaleY *= 0.8 + easeOutCubic(p) * 0.32;
      break;
    case 'combo-zoom-2':
      res.scaleX *= 1.28 - easeInOutSine(p) * 0.28;
      res.scaleY *= 1.28 - easeInOutSine(p) * 0.28;
      break;
    case 'combo-bounce-1':
      res.offsetY -= Math.abs(Math.sin(p * Math.PI * 4)) * 0.09 * (1 - p * 0.2);
      break;
    case 'combo-sway-in':
      res.offsetX -= (1 - easeOutCubic(p)) * 0.28;
      res.rotation += Math.sin(p * Math.PI * 3) * (1 - p) * 14;
      break;
    case 'combo-sway-out':
      res.offsetX += easeInCubic(p) * 0.28;
      res.rotation += Math.sin(p * Math.PI * 3) * p * 14;
      break;
    case 'combo-spinning-top-1':
      res.rotation += easeInOutSine(p) * 720;
      res.skewX += Math.sin(p * Math.PI * 6) * 8;
      break;
    case 'combo-spinning-top-2':
      res.rotation -= easeInOutSine(p) * 720;
      res.scaleX *= 0.85 + sinPI * 0.25;
      res.scaleY *= 0.85 + sinPI * 0.25;
      break;

    // ── 3B. Train, Pan & Fall ─────────────────────────────────────────────
    case 'combo-train-1':
      res.offsetX += (p - 0.5) * 0.72;
      break;
    case 'combo-train-2':
      res.offsetX -= (p - 0.5) * 0.72;
      break;
    case 'combo-train-3':
      res.offsetY += (p - 0.5) * 0.72;
      break;
    case 'combo-train-4':
      res.offsetY -= (p - 0.5) * 0.72;
      break;
    case 'combo-left-zoom':
      res.offsetX -= (p - 0.5) * 0.24;
      res.scaleX *= 1.1 + sinPI * 0.18;
      res.scaleY *= 1.1 + sinPI * 0.18;
      break;
    case 'combo-pan-right':
      res.offsetX += (p - 0.5) * 0.26;
      res.scaleX *= 1.18;
      res.scaleY *= 1.18;
      break;
    case 'combo-right-zoom':
      res.offsetX += (p - 0.5) * 0.24;
      res.scaleX *= 1.1 + sinPI * 0.18;
      res.scaleY *= 1.1 + sinPI * 0.18;
      break;
    case 'combo-pan-left':
      res.offsetX -= (p - 0.5) * 0.26;
      res.scaleX *= 1.18;
      res.scaleY *= 1.18;
      break;
    case 'combo-fall-right':
      res.offsetX += p * p * 0.55;
      res.rotation += p * p * 32;
      break;
    case 'combo-fall-bottom-right':
      res.offsetX += p * p * 0.42;
      res.offsetY += p * p * 0.48;
      res.rotation += p * p * 26;
      break;
    case 'combo-funhouse-mirror-1':
      res.scaleX *= 1 + Math.sin(p * Math.PI * 3) * 0.36;
      res.scaleY *= 1 - Math.sin(p * Math.PI * 3) * 0.28;
      res.skewX += Math.cos(p * Math.PI * 3) * 14;
      break;
    case 'combo-fall-left':
      res.offsetX -= p * p * 0.55;
      res.rotation -= p * p * 32;
      break;
    case 'combo-fall-bottom-left':
      res.offsetX -= p * p * 0.42;
      res.offsetY += p * p * 0.48;
      res.rotation -= p * p * 26;
      break;

    // ── 3C. Split, Bounce & Rolling ───────────────────────────────────────
    case 'combo-split-up-down-1':
      res.splitMode = 'split-vertical';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-split-up-down-2':
      res.splitMode = 'split-vertical';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-bisect-2':
      res.splitMode = 'bisect';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-yoyo-1':
      res.offsetY += Math.sin(p * Math.PI * 4) * 0.14;
      res.scaleY *= 1 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.08;
      break;
    case 'combo-yoyo-2':
      res.offsetX += Math.sin(p * Math.PI * 4) * 0.14;
      res.scaleX *= 1 + Math.abs(Math.sin(p * Math.PI * 4)) * 0.08;
      break;
    case 'combo-bounce-2':
      res.offsetY -= Math.abs(Math.cos(p * Math.PI * 3.5)) * 0.11;
      res.scaleY *= 0.94 + Math.abs(Math.cos(p * Math.PI * 3.5)) * 0.12;
      break;
    case 'combo-zoom-roll':
      res.rotation += sin2PI * 160;
      res.scaleX *= 0.88 + sinPI * 0.34;
      res.scaleY *= 0.88 + sinPI * 0.34;
      break;
    case 'combo-3d-card-1':
    case 'combo-3d-card-2':
    case 'combo-3d-card-3':
    case 'combo-3d-card-4':
    case 'combo-3d-card-5':
    case 'combo-3d-card-6': {
      const v = Number(comboId.slice(-1)) || 1;
      res.splitMode = 'card-3d';
      res.splitProgress = p;
      res.splitVariant = v;
      break;
    }
    case 'combo-slice-rotate-1':
      res.splitMode = 'slice-rotate';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-slice-rotate-2':
      res.splitMode = 'slice-rotate';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-bisect-domino-1':
      res.splitMode = 'domino';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-bisect-domino-2':
      res.splitMode = 'domino';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-sliding-doors-1':
      res.splitMode = 'sliding-doors';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-sliding-doors-2':
      res.splitMode = 'sliding-doors';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-blinds':
      res.splitMode = 'blinds';
      res.splitProgress = envelope;
      break;
    case 'combo-roll-in-out-1':
      res.offsetX += p < 0.5 ? (1 - easeOutCubic(p * 2)) * -0.55 : easeInCubic((p - 0.5) * 2) * 0.55;
      res.rotation += (p - 0.5) * 320;
      break;
    case 'combo-roll-in-out-2':
      res.offsetX += p < 0.5 ? (1 - easeOutCubic(p * 2)) * 0.55 : easeInCubic((p - 0.5) * 2) * -0.55;
      res.rotation -= (p - 0.5) * 320;
      break;
    case 'combo-zoom-spin':
      if (p < 0.25) res.rotation -= (1 - p / 0.25) * 180;
      if (p > 0.75) res.rotation += ((p - 0.75) / 0.25) * 180;
      res.scaleX *= 1 + sinPI * 0.2;
      res.scaleY *= 1 + sinPI * 0.2;
      break;
    case 'combo-smaller':
      res.scaleX *= Math.max(0.32, 1.05 - p * 0.65);
      res.scaleY *= Math.max(0.32, 1.05 - p * 0.65);
      break;
    case 'combo-fall-spin':
      res.offsetY += p * p * 0.42;
      res.rotation += p * 280;
      break;
    case 'combo-spin-fall':
      res.rotation += Math.min(1, p * 2) * 220;
      res.offsetY += Math.max(0, (p - 0.35) / 0.65) ** 2 * 0.48;
      break;
    case 'combo-rise-spin':
      res.offsetY -= p * p * 0.42;
      res.rotation += p * 280;
      break;
    case 'combo-spin-rise':
      res.rotation -= Math.min(1, p * 2) * 220;
      res.offsetY -= Math.max(0, (p - 0.35) / 0.65) ** 2 * 0.48;
      break;
    case 'combo-bend-zoom':
      res.skewX += sin2PI * 24;
      res.skewY += sinPI * 10;
      res.scaleX *= 1 + sinPI * 0.25;
      res.scaleY *= 1 + sinPI * 0.25;
      break;
    case 'combo-puzzle':
      res.splitMode = 'puzzle';
      res.splitProgress = envelope;
      break;
    case 'combo-spin-out':
      res.rotation += easeInCubic(p) * 360;
      res.scaleX *= Math.max(0.15, 1 - easeInCubic(p) * 0.8);
      res.scaleY *= Math.max(0.15, 1 - easeInCubic(p) * 0.8);
      break;
    case 'combo-spin-in':
      res.rotation -= (1 - easeOutCubic(p)) * 360;
      res.scaleX *= 0.25 + easeOutCubic(p) * 0.75;
      res.scaleY *= 0.25 + easeOutCubic(p) * 0.75;
      break;
    case 'combo-rotate-fade':
      res.rotation += (p - 0.5) * 140;
      res.opacity *= 0.25 + sinPI * 0.75;
      break;
    case 'combo-funhouse-mirror-2':
      res.scaleX *= 1 - Math.sin(p * Math.PI * 3) * 0.28;
      res.scaleY *= 1 + Math.sin(p * Math.PI * 3) * 0.38;
      res.skewY += Math.sin(p * Math.PI * 4) * 16;
      break;

    // ── 3D. Advanced Movement & Mechanical ────────────────────────────────
    case 'combo-spin':
      res.rotation += p * 360;
      break;
    case 'combo-slip-slide-1':
      res.offsetX += sin2PI * 0.22;
      res.skewX += Math.cos(p * Math.PI * 2) * 16;
      break;
    case 'combo-slip-slide-2':
      res.offsetY += sin2PI * 0.2;
      res.skewY += Math.cos(p * Math.PI * 2) * 14;
      break;
    case 'combo-pirate-ship-1':
    case 'combo-pirate-ship-2':
    case 'combo-pirate-ship-3':
    case 'combo-pirate-ship-4': {
      const v = Number(comboId.slice(-1)) || 1;
      const freq = 1.5 + v * 0.5;
      const amp = 18 + v * 6;
      const swing = Math.sin(p * Math.PI * 2 * freq);
      res.rotation += swing * amp * (v % 2 === 0 ? -1 : 1);
      res.offsetY -= Math.abs(swing) * 0.06;
      res.offsetX += swing * 0.05;
      break;
    }
    case 'combo-check-slide-1':
      res.splitMode = 'checker';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-check-slide-2':
      res.splitMode = 'checker';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-revolving-checker-1':
      res.splitMode = 'revolving-checker';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-revolving-checker-2':
      res.splitMode = 'revolving-checker';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-angle-1':
      res.rotation += -22 + sinPI * 44;
      res.skewX += sin2PI * 12;
      res.scaleX *= 1.1;
      res.scaleY *= 1.1;
      break;
    case 'combo-angle-2':
      res.rotation += 22 - sinPI * 44;
      res.skewY += sin2PI * 12;
      res.scaleX *= 1.1;
      res.scaleY *= 1.1;
      break;
    case 'combo-roller-coaster-1':
      res.offsetX += (p - 0.5) * 0.28;
      res.offsetY += Math.sin(p * Math.PI * 3) * 0.14;
      res.rotation += Math.cos(p * Math.PI * 3) * 18;
      res.scaleX *= 1.08 + sinPI * 0.12;
      res.scaleY *= 1.08 + sinPI * 0.12;
      break;
    case 'combo-roller-coaster-2':
      res.offsetX -= (p - 0.5) * 0.28;
      res.offsetY -= Math.sin(p * Math.PI * 4) * 0.12;
      res.rotation -= Math.cos(p * Math.PI * 4) * 20;
      res.scaleX *= 1.1;
      res.scaleY *= 1.1;
      break;
    case 'combo-quarter-1':
      res.rotation += Math.floor(p * 4) * 90 + easeOutCubic((p * 4) % 1) * 0;
      res.scaleX *= 0.92 + sinPI * 0.16;
      res.scaleY *= 0.92 + sinPI * 0.16;
      break;
    case 'combo-quarter-2':
      res.rotation -= easeInOutSine(p) * 90;
      res.offsetX += sin2PI * 0.08;
      res.offsetY += Math.cos(p * Math.PI * 2) * 0.06;
      break;
    case 'combo-triplets-1':
      res.splitMode = 'triplets';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-triplets-2':
      res.splitMode = 'triplets';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;

    // ── 3E. Smartphone, Crystal & Waltzer ─────────────────────────────────
    case 'combo-smartphone-1':
    case 'combo-smartphone-2':
    case 'combo-smartphone-3': {
      const v = Number(comboId.slice(-1)) || 1;
      res.splitMode = 'card-3d';
      res.splitProgress = p;
      res.splitVariant = v + 2;
      res.scaleX *= 0.78 + sinPI * 0.14;
      res.scaleY *= 0.78 + sinPI * 0.14;
      res.skewY += Math.sin(p * Math.PI * 2) * (6 + v * 3);
      break;
    }
    case 'combo-crystal-1':
      res.maskShape = 'diamond';
      res.maskProgress = 0.65 + sinPI * 0.35;
      res.rotation += sin2PI * 22;
      res.glowAlpha += sinPI * 0.28;
      break;
    case 'combo-crystal-2':
      res.maskShape = 'star';
      res.maskProgress = 0.7 + sinPI * 0.3;
      res.rotation -= sin2PI * 26;
      res.glowAlpha += sinPI * 0.28;
      break;
    case 'combo-waltzer-1':
    case 'combo-waltzer-2':
    case 'combo-waltzer-3':
    case 'combo-waltzer-4': {
      const v = Number(comboId.slice(-1)) || 1;
      const dir = v % 2 === 0 ? -1 : 1;
      const ang = p * Math.PI * 2 * (1 + Math.floor(v / 2));
      res.offsetX += Math.cos(ang) * 0.1 * dir;
      res.offsetY += Math.sin(ang) * 0.1;
      res.rotation += dir * p * (180 + v * 90);
      break;
    }

    // ── 3F. Flip & Cube ───────────────────────────────────────────────────
    case 'combo-flip-1':
      res.scaleX *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 2)));
      break;
    case 'combo-flip-2':
      res.scaleY *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 2)));
      break;
    case 'combo-flip-3':
      res.scaleX *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 2)));
      res.skewY += sin2PI * 16;
      break;
    case 'combo-flip-4':
      res.scaleY *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 2)));
      res.skewX += sin2PI * 16;
      break;
    case 'combo-flip-5':
      res.scaleX *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 3)));
      res.rotation += sin2PI * 14;
      break;
    case 'combo-flip-6':
      res.scaleX *= Math.max(0.05, Math.abs(Math.cos(p * Math.PI * 2)));
      res.scaleY *= Math.max(0.08, Math.abs(Math.cos(p * Math.PI)));
      break;
    case 'combo-cube-1':
    case 'combo-cube-2':
    case 'combo-cube-3':
    case 'combo-cube-4':
    case 'combo-cube-5': {
      const v = Number(comboId.slice(-1)) || 1;
      res.splitMode = 'cube';
      res.splitProgress = p;
      res.splitVariant = v;
      break;
    }

    // ── 3G. Advanced Geometric & 3D ───────────────────────────────────────
    case 'combo-trisect-1':
      res.splitMode = 'trisect';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;
    case 'combo-trisect-2':
      res.splitMode = 'trisect';
      res.splitProgress = envelope;
      res.splitVariant = 2;
      break;
    case 'combo-magic-cube-1':
      res.splitMode = 'magic-cube';
      res.splitProgress = p;
      res.splitVariant = 1;
      break;
    case 'combo-magic-cube-2':
      res.splitMode = 'magic-cube';
      res.splitProgress = p;
      res.splitVariant = 2;
      break;
    case 'combo-bisect-1':
      res.splitMode = 'bisect';
      res.splitProgress = envelope;
      res.splitVariant = 1;
      break;

    // ── Legacy / Glitch Combos ────────────────────────────────────────────
    case 'combo-pendulum-zoom':
      res.scaleX *= 1 + 0.15 * sinPI;
      res.scaleY *= 1 + 0.15 * sinPI;
      res.rotation += sin2PI * 8;
      break;
    case 'combo-cube-flip': {
      const edge = p < 0.2 ? p / 0.2 : p > 0.8 ? (1 - p) / 0.2 : 1;
      res.scaleX *= Math.max(0.08, edge);
      break;
    }
    case 'combo-whip-blur':
      if (p < 0.2) {
        res.offsetX += (1 - p / 0.2) * 0.5;
        res.blur += (1 - p / 0.2) * 10;
      } else if (p > 0.8) {
        const ep = (p - 0.8) / 0.2;
        res.offsetX -= ep * 0.5;
        res.blur += ep * 10;
      }
      break;
    case 'combo-distortion-wave':
      res.scaleX *= 1 + sin4PI * 0.08;
      res.scaleY *= 1 - sin4PI * 0.08;
      break;
    case 'combo-signal-overload': {
      const burst = Math.sin(p * Math.PI * 6);
      const active = burst > 0.58 ? (burst - 0.58) / 0.42 : 0;
      if (active > 0) {
        res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, active * 0.78);
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, active * 0.95);
        res.glitchOffset += Math.sin(t * 70) * 16 * active;
        res.flashAlpha += active > 0.82 ? (active - 0.82) * 1.8 : 0;
        res.scaleX *= 1 + active * 0.05;
      }
      break;
    }
    case 'combo-rgb-surge': {
      const wave = Math.abs(Math.sin(p * Math.PI * 4));
      const surge = wave > 0.55 ? (wave - 0.55) / 0.45 : 0;
      res.rgbSplitAmount = Math.max(res.rgbSplitAmount, surge * 0.9);
      res.glitchOffset += Math.sin(t * 44) * 9 * surge;
      res.offsetX += Math.sin(t * 28) * 0.008 * surge;
      break;
    }
  }
}

export function evaluateClipAnimationTransform(
  clip: Clip,
  localTime: number
): EvaluatedAnimTransform {
  const anim: ClipAnimationConfig = clip.animation;
  const dur = Math.max(0.1, clip.duration);
  const t = Math.min(dur, Math.max(0, localTime));
  const res = createIdentityAnimTransform();

  // 1. IN ANIMATION
  if (anim.inId && anim.inDuration > 0 && t < anim.inDuration) {
    const p = clamp01(t / Math.max(0.05, anim.inDuration));
    applyInAnimation(res, anim.inId, p);
  }

  // 2. OUT ANIMATION
  const outStart = Math.max(0, dur - anim.outDuration);
  if (anim.outId && anim.outDuration > 0 && t > outStart) {
    const p = clamp01((t - outStart) / Math.max(0.05, anim.outDuration));
    applyOutAnimation(res, anim.outId, p);
  }

  // 3. COMBO ANIMATION (respects comboDuration if set, except full-clip glitch burst combos)
  if (anim.comboId) {
    const isFullClipGlitch =
      anim.comboId === 'combo-signal-overload' || anim.comboId === 'combo-rgb-surge';
    const cDur =
      !isFullClipGlitch && anim.comboDuration && anim.comboDuration > 0.15
        ? Math.min(dur, anim.comboDuration)
        : dur;
    const p = clamp01(t / Math.max(0.1, cDur));
    applyComboAnimation(res, anim.comboId, p, t);
  }

  // 4. LOOP ANIMATION
  if (anim.loopId) {
    const phase = t * anim.loopSpeed * Math.PI * 2;
    switch (anim.loopId) {
      case 'loop-pulse': {
        const s = 1 + Math.sin(phase) * 0.06;
        res.scaleX *= s;
        res.scaleY *= s;
        break;
      }
      case 'loop-breathe': {
        const s = 1 + Math.sin(phase * 0.5) * 0.04;
        res.scaleX *= s;
        res.scaleY *= s;
        res.opacity *= 0.92 + 0.08 * Math.cos(phase * 0.5);
        break;
      }
      case 'loop-float':
        res.offsetY += Math.sin(phase * 0.6) * 0.025;
        res.offsetX += Math.cos(phase * 0.4) * 0.015;
        break;
      case 'loop-shake':
        res.offsetX += Math.sin(phase * 3.1) * 0.014;
        res.offsetY += Math.cos(phase * 2.7) * 0.014;
        res.rotation += Math.sin(phase * 2.3) * 1.2;
        break;
      case 'loop-swing':
        res.rotation += Math.sin(phase * 0.7) * 6;
        break;
      case 'loop-rotate':
        res.rotation += (t * anim.loopSpeed * 120) % 360;
        break;
      case 'loop-flicker':
        res.opacity *= Math.sin(phase * 4.5) > -0.7 ? 1 : 0.45;
        break;
      case 'loop-vhs-tracking': {
        const trackPulse = Math.pow(Math.max(0, Math.sin(phase * 0.9)), 4);
        res.staticNoiseIntensity = Math.max(res.staticNoiseIntensity, 0.22 + trackPulse * 0.46);
        res.rgbSplitAmount = Math.max(res.rgbSplitAmount, 0.16 + trackPulse * 0.35);
        res.glitchOffset += trackPulse * Math.sin(t * 48) * 8;
        break;
      }
      case 'loop-pixel-dissolve': {
        const pulse = Math.pow(Math.max(0, Math.sin(phase * 0.55)), 3);
        res.pixelDissolveAmount = Math.max(res.pixelDissolveAmount, pulse * 0.42);
        break;
      }
    }
  }

  // 5. CAMERA & AI MOTION
  const pClip = t / dur;
  const camK = anim.cameraIntensity ?? 0.6;
  switch (anim.cameraId) {
    case 'cam-dolly-in': {
      const s = 1 + pClip * 0.22 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'cam-dolly-out': {
      const s = 1 + (1 - pClip) * 0.22 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      break;
    }
    case 'cam-ken-burns': {
      const s = 1 + pClip * 0.2 * camK;
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetX += (pClip - 0.5) * 0.08 * camK;
      res.offsetY += (pClip - 0.5) * 0.05 * camK;
      break;
    }
    case 'cam-handheld':
      res.offsetX += Math.sin(t * 2.1) * 0.012 * camK;
      res.offsetY += Math.cos(t * 1.7) * 0.012 * camK;
      res.rotation += Math.sin(t * 1.3) * 1.1 * camK;
      break;
    case 'cam-orbit':
      res.offsetX += Math.sin(pClip * Math.PI * 2) * 0.03 * camK;
      res.rotation += Math.sin(pClip * Math.PI * 2) * 3.5 * camK;
      res.scaleX *= 1.08;
      res.scaleY *= 1.08;
      break;
  }

  const aiK = anim.aiMotionIntensity ?? 0.5;
  switch (anim.aiMotionId) {
    case 'ai-depth-parallax': {
      const s = 1.06 + Math.sin(pClip * Math.PI) * 0.12 * aiK;
      res.scaleX *= s;
      res.scaleY *= s;
      res.offsetX += Math.sin(pClip * Math.PI * 1.5) * 0.03 * aiK;
      break;
    }
    case 'ai-auto-reframe':
      res.offsetX += Math.sin(pClip * Math.PI) * 0.04 * aiK;
      res.scaleX *= 1.12;
      res.scaleY *= 1.12;
      break;
    case 'ai-lip-sync-bob':
      res.offsetY += Math.abs(Math.sin(t * 9)) * -0.012 * aiK;
      res.scaleY *= 1 + Math.abs(Math.sin(t * 9)) * 0.02 * aiK;
      break;
  }

  // Clamp safety bounds
  res.opacity = clamp01(res.opacity);
  res.scaleX = Math.max(0.01, Math.min(4, res.scaleX));
  res.scaleY = Math.max(0.01, Math.min(4, res.scaleY));
  return res;
}
