import type { AspectRatio, BlendMode, Clip, MediaAsset, Project } from '../models/types';
import { evaluateClipAnimationTransform } from './animationLibrary';
import { interpolateClipTransformAtTime, type VisualHitBox } from './timelineEngine';
import {
  executeTransitionModule,
  findActiveClipTransitionOverlap,
  getTransitionScratchCanvases,
} from './transitionEngine';

export interface FilterPreset {
  id: string;
  name: string;
  cssFilter: string;
  tint?: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'none', name: 'Original', cssFilter: 'none' },
  { id: 'cyber-teal', name: 'Cyber Teal', cssFilter: 'contrast(1.14) saturate(1.25) hue-rotate(-8deg)', tint: 'rgba(6, 182, 212, 0.08)' },
  { id: 'cinematic-warm', name: 'Cinema Gold', cssFilter: 'contrast(1.1) saturate(1.12) sepia(0.18)', tint: 'rgba(245, 158, 11, 0.08)' },
  { id: 'teal-orange', name: 'Teal & Orange', cssFilter: 'contrast(1.18) saturate(1.28) hue-rotate(-12deg)', tint: 'rgba(249, 115, 22, 0.11)' },
  { id: 'noir-bw', name: 'Noir B&W', cssFilter: 'grayscale(1) contrast(1.28)' },
  { id: 'vintage-film', name: 'Vintage 35mm', cssFilter: 'sepia(0.32) contrast(0.95) brightness(1.04)' },
  { id: 'vivid-pop', name: 'Vivid HDR', cssFilter: 'saturate(1.45) contrast(1.16) brightness(1.03)' },
  { id: 'arctic-blue', name: 'Arctic Crisp', cssFilter: 'saturate(0.9) contrast(1.12) hue-rotate(12deg)', tint: 'rgba(56, 189, 248, 0.09)' },
  { id: 'moody-matte', name: 'Moody Matte', cssFilter: 'contrast(0.88) brightness(0.96) saturate(0.82)', tint: 'rgba(30, 41, 59, 0.14)' },
  { id: 'pastel-dream', name: 'Pastel Dream', cssFilter: 'brightness(1.08) saturate(0.88) contrast(0.92)', tint: 'rgba(244, 114, 182, 0.08)' },
  { id: 'bleach-bypass', name: 'Bleach Bypass', cssFilter: 'saturate(0.45) contrast(1.38) brightness(0.97)' },
  { id: 'neon-magenta', name: 'Neon Magenta', cssFilter: 'contrast(1.2) saturate(1.4) hue-rotate(18deg)', tint: 'rgba(217, 70, 239, 0.1)' },
];

export const ASPECT_RATIO_PRESETS: Array<{
  id: AspectRatio;
  label: string;
  tag: string;
  width: number;
  height: number;
}> = [
  { id: '9:16', label: '9:16', tag: 'Reels / Shorts', width: 540, height: 960 },
  { id: '16:9', label: '16:9', tag: 'YouTube HD', width: 960, height: 540 },
  { id: '1:1', label: '1:1', tag: 'Square Post', width: 720, height: 720 },
  { id: '4:5', label: '4:5', tag: 'Portrait Feed', width: 640, height: 800 },
  { id: '4:3', label: '4:3', tag: 'Classic TV', width: 800, height: 600 },
  { id: '3:4', label: '3:4', tag: 'Editorial', width: 600, height: 800 },
  { id: '21:9', label: '21:9', tag: 'Cinema Wide', width: 1008, height: 432 },
];

export function getCanvasDimensions(ratio: AspectRatio): { width: number; height: number } {
  const found = ASPECT_RATIO_PRESETS.find((p) => p.id === ratio);
  return found ? { width: found.width, height: found.height } : { width: 540, height: 960 };
}

function mapBlendMode(mode: BlendMode): GlobalCompositeOperation {
  switch (mode) {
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

export interface CompositorRenderOptions {
  project: Project;
  playhead: number;
  selectedClipId: string | null;
  mediaMap: Map<string, MediaAsset>;
  mediaElements: Map<string, HTMLImageElement | HTMLVideoElement>;
  showSnapGuides?: { x?: boolean; y?: boolean };
  hideSelectionOverlay?: boolean;
}

function renderSingleVisualClipToContext(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  width: number,
  height: number,
  playhead: number,
  mediaElements: Map<string, HTMLImageElement | HTMLVideoElement>,
  defaultFitMode: 'cover' | 'contain' = 'cover'
): { cx: number; cy: number; boxW: number; boxH: number; sx: number; sy: number; rotRad: number } {
  const localTime = playhead - clip.startTime;
  const kfTransform = interpolateClipTransformAtTime(clip, localTime);
  const animEval = evaluateClipAnimationTransform(clip, localTime);

  const stabCrop = clip.stabilize > 0 ? 1 + (clip.stabilize / 100) * 0.2 : 1;
  const stabDampX = clip.stabilize > 0 ? Math.sin(localTime * 3.1) * (clip.stabilize / 100) * 0.004 : 0;
  const stabDampY = clip.stabilize > 0 ? Math.cos(localTime * 2.4) * (clip.stabilize / 100) * 0.004 : 0;

  const cx = width * 0.5 + (kfTransform.x + animEval.offsetX + stabDampX) * width;
  const cy = height * 0.5 + (kfTransform.y + animEval.offsetY + stabDampY) * height;
  const sx = kfTransform.scaleX * animEval.scaleX * (clip.type === 'video' || clip.type === 'photo' ? stabCrop : 1);
  const sy = kfTransform.scaleY * animEval.scaleY * (clip.type === 'video' || clip.type === 'photo' ? stabCrop : 1);
  const rotRad = ((kfTransform.rotation + animEval.rotation) * Math.PI) / 180;
  const alpha = Math.max(0, Math.min(1, kfTransform.opacity * animEval.opacity));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mapBlendMode(clip.blendMode);

  const filterPreset = FILTER_PRESETS.find((f) => f.id === clip.filterId);
  const filterIntensity = Math.max(0, Math.min(1, clip.filterIntensity ?? 1));
  const adj = clip.adjust;
  const brightness = 100 + adj.brightness * 0.8 + adj.exposure * 0.55 + adj.shadows * 0.18 + adj.highlights * 0.12;
  const contrast = 100 + adj.contrast * 0.85 + adj.sharpen * 0.25 + (adj.highlights - adj.shadows) * 0.08;
  const saturate = 100 + adj.saturation;
  const hueDeg = adj.hue + kfTransform.hueOffset;
  const blurPx = animEval.blur + clip.motionBlur * 0.08;

  const filterParts: string[] = [];
  if (Math.abs(brightness - 100) > 0.5) filterParts.push(`brightness(${Math.max(10, brightness).toFixed(1)}%)`);
  if (Math.abs(contrast - 100) > 0.5) filterParts.push(`contrast(${Math.max(10, contrast).toFixed(1)}%)`);
  if (Math.abs(saturate - 100) > 0.5) filterParts.push(`saturate(${Math.max(0, saturate).toFixed(1)}%)`);
  if (hueDeg !== 0) filterParts.push(`hue-rotate(${hueDeg}deg)`);
  if (blurPx > 0.2) filterParts.push(`blur(${blurPx.toFixed(1)}px)`);
  if (filterPreset && filterPreset.cssFilter !== 'none' && filterIntensity > 0.02) {
    filterParts.push(filterPreset.cssFilter);
  }
  if (filterParts.length > 0) {
    ctx.filter = filterParts.join(' ');
  }

  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  ctx.scale(sx, sy);

  let boxW = width * 0.85;
  let boxH = height * 0.85;

  if (clip.type === 'video' || clip.type === 'photo' || clip.type === 'overlay') {
    const baseScale = clip.type === 'overlay' ? 0.48 : 1;
    boxW = width * baseScale;
    boxH = height * baseScale;

    if (animEval.clipPercent < 1) {
      ctx.beginPath();
      ctx.rect(-boxW / 2, -boxH / 2, boxW * animEval.clipPercent, boxH);
      ctx.clip();
    }

    const mediaEl =
      mediaElements.get(clip.id) ?? (clip.mediaId ? mediaElements.get(clip.mediaId) : undefined);
    const effectiveFit = clip.fitMode ?? defaultFitMode;
    if (clip.cutout.enabled && clip.cutout.mode === 'chroma') {
      drawWithChromaKey(ctx, clip, localTime, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
    } else {
      if (clip.cutout.enabled && clip.cutout.mode === 'smart') {
        ctx.beginPath();
        ctx.ellipse(0, 0, boxW * 0.36, boxH * 0.42, 0, 0, Math.PI * 2);
        ctx.clip();
      }
      if (mediaEl) {
        if (effectiveFit === 'contain') {
          drawMediaContain(ctx, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
        } else {
          drawMediaCover(ctx, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
        }
      } else {
        drawSyntheticFootage(ctx, clip, localTime, -boxW / 2, -boxH / 2, boxW, boxH);
      }
    }

    if (filterPreset?.tint && filterIntensity > 0.02) {
      ctx.save();
      ctx.globalAlpha *= filterIntensity;
      ctx.fillStyle = filterPreset.tint;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
      ctx.restore();
    }
    if (adj.temperature !== 0) {
      ctx.fillStyle =
        adj.temperature > 0
          ? `rgba(249, 115, 22, ${adj.temperature / 400})`
          : `rgba(56, 189, 248, ${Math.abs(adj.temperature) / 400})`;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    if (adj.highlights > 0) {
      ctx.fillStyle = `rgba(255, 250, 240, ${(adj.highlights / 100) * 0.14})`;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    if (adj.shadows < 0) {
      ctx.fillStyle = `rgba(9, 9, 11, ${(Math.abs(adj.shadows) / 100) * 0.26})`;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    if (adj.vignette > 0) {
      const vig = ctx.createRadialGradient(0, 0, boxW * 0.2, 0, 0, Math.max(boxW, boxH) * 0.7);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, `rgba(0,0,0,${(adj.vignette / 100) * 0.85})`);
      ctx.fillStyle = vig;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }

    if (animEval.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, animEval.flashAlpha)})`;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }

    if (Math.abs(animEval.glitchOffset) > 0.5) {
      ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
      ctx.fillRect(-boxW / 2 + animEval.glitchOffset, -boxH * 0.18, boxW, boxH * 0.14);
      ctx.fillStyle = 'rgba(236, 72, 153, 0.25)';
      ctx.fillRect(-boxW / 2 - animEval.glitchOffset, boxH * 0.08, boxW, boxH * 0.12);
    }
  } else if (clip.type === 'text') {
    const dims = drawTextLayer(ctx, clip, localTime, animEval, width, height);
    boxW = dims.w;
    boxH = dims.h;
  } else if (clip.type === 'sticker') {
    boxW = 190;
    boxH = 140;
    drawStickerLayer(ctx, clip.stickerKind || 'hud-reticle', localTime);
  } else if (clip.type === 'effect') {
    boxW = width;
    boxH = height;
    drawEffectLayer(ctx, clip.effectKind || 'rgb-glitch', localTime, width, height);
  }

  ctx.restore();
  return { cx, cy, boxW, boxH, sx, sy, rotRad };
}

export function renderProjectFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: CompositorRenderOptions
): Map<string, VisualHitBox> {
  const hitBoxes = new Map<string, VisualHitBox>();
  const { project, playhead, selectedClipId, mediaElements, showSnapGuides, hideSelectionOverlay } = opts;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Canvas Background
  ctx.fillStyle = project.backgroundColor || '#09090B';
  ctx.fillRect(0, 0, width, height);

  if (project.backgroundBlur > 0) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.16)');
    grad.addColorStop(0.5, 'rgba(139, 92, 246, 0.12)');
    grad.addColorStop(1, 'rgba(9, 9, 11, 0.9)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Track rendering order: bottom-most visual tracks first (video -> overlay -> text -> sticker -> effect)
  const trackOrderMap = new Map<string, number>();
  project.tracks.forEach((tr) => trackOrderMap.set(tr.id, tr.order));

  // Detect active clip-to-clip overlap transitions on visual clip tracks
  const handledByTransition = new Set<string>();
  const activeTransitionsByTrack = new Map<
    string,
    NonNullable<ReturnType<typeof findActiveClipTransitionOverlap>>
  >();

  for (const track of project.tracks) {
    if (track.muted || (track.type !== 'video' && track.type !== 'overlay')) continue;
    const laneClips = project.clips.filter((c) => c.trackId === track.id && c.type !== 'audio');
    const overlap = findActiveClipTransitionOverlap(laneClips, playhead);
    if (overlap) {
      activeTransitionsByTrack.set(track.id, overlap);
      handledByTransition.add(overlap.fromClip.id);
      handledByTransition.add(overlap.toClip.id);
    }
  }

  const activeClips = project.clips
    .filter((c) => c.type !== 'audio' && playhead >= c.startTime && playhead <= c.startTime + c.duration)
    .sort((a, b) => {
      const oa = trackOrderMap.get(a.trackId) ?? 0;
      const ob = trackOrderMap.get(b.trackId) ?? 0;
      return ob - oa;
    });

  let selectedBounds: { cx: number; cy: number; w: number; h: number; rot: number } | null = null;
  const renderedTransitionTracks = new Set<string>();

  for (const clip of activeClips) {
    const track = project.tracks.find((t) => t.id === clip.trackId);
    if (track?.muted) continue;

    // If this clip participates in an active overlap transition on its track, render textureA -> textureB once
    if (handledByTransition.has(clip.id)) {
      const overlap = activeTransitionsByTrack.get(clip.trackId);
      if (overlap && !renderedTransitionTracks.has(clip.trackId)) {
        renderedTransitionTracks.add(clip.trackId);
        const { canvasA, canvasB } = getTransitionScratchCanvases(width, height);
        const ctxA = canvasA?.getContext('2d');
        const ctxB = canvasB?.getContext('2d');

        if (canvasA && canvasB && ctxA && ctxB) {
          ctxA.clearRect(0, 0, width, height);
          ctxA.fillStyle = project.backgroundColor || '#09090B';
          ctxA.fillRect(0, 0, width, height);
          const mA = renderSingleVisualClipToContext(
            ctxA,
            overlap.fromClip,
            width,
            height,
            playhead,
            mediaElements,
            project.defaultFitMode ?? 'cover'
          );

          ctxB.clearRect(0, 0, width, height);
          ctxB.fillStyle = project.backgroundColor || '#09090B';
          ctxB.fillRect(0, 0, width, height);
          const mB = renderSingleVisualClipToContext(
            ctxB,
            overlap.toClip,
            width,
            height,
            playhead,
            mediaElements,
            project.defaultFitMode ?? 'cover'
          );

          executeTransitionModule(ctx, overlap.config.presetId, {
            textureA: canvasA,
            textureB: canvasB,
            progress: overlap.rawProgress,
            resolution: { width, height },
            intensity: overlap.config.intensity,
            bezier: overlap.config.bezier,
            shapeVariant: overlap.config.shapeVariant,
          });

          const registerBox = (c: Clip, m: typeof mA) => {
            hitBoxes.set(c.id, {
              clipId: c.id,
              cx: m.cx / width - 0.5,
              cy: m.cy / height - 0.5,
              halfW: Math.max(0.14, (m.boxW * Math.abs(m.sx)) / (2 * width) + 0.03),
              halfH: Math.max(0.09, (m.boxH * Math.abs(m.sy)) / (2 * height) + 0.03),
              rotRad: m.rotRad,
            });
            if (c.id === selectedClipId) {
              selectedBounds = {
                cx: m.cx,
                cy: m.cy,
                w: m.boxW * Math.abs(m.sx),
                h: m.boxH * Math.abs(m.sy),
                rot: m.rotRad,
              };
            }
          };

          registerBox(overlap.fromClip, mA);
          registerBox(overlap.toClip, mB);
          continue;
        }
      } else {
        continue;
      }
    }

    const m = renderSingleVisualClipToContext(
      ctx,
      clip,
      width,
      height,
      playhead,
      mediaElements,
      project.defaultFitMode ?? 'cover'
    );

    hitBoxes.set(clip.id, {
      clipId: clip.id,
      cx: m.cx / width - 0.5,
      cy: m.cy / height - 0.5,
      halfW: Math.max(0.14, (m.boxW * Math.abs(m.sx)) / (2 * width) + 0.03),
      halfH: Math.max(0.09, (m.boxH * Math.abs(m.sy)) / (2 * height) + 0.03),
      rotRad: m.rotRad,
    });

    if (clip.id === selectedClipId) {
      selectedBounds = {
        cx: m.cx,
        cy: m.cy,
        w: m.boxW * Math.abs(m.sx),
        h: m.boxH * Math.abs(m.sy),
        rot: m.rotRad,
      };
    }
  }

  // Magnetic Snap Guides
  if (showSnapGuides?.x) {
    ctx.save();
    ctx.strokeStyle = '#06B6D4';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
    ctx.restore();
  }
  if (showSnapGuides?.y) {
    ctx.save();
    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.restore();
  }

  // Selection Bounding Box & Touch Handles
  if (!hideSelectionOverlay && selectedBounds) {
    ctx.save();
    ctx.translate(selectedBounds.cx, selectedBounds.cy);
    ctx.rotate(selectedBounds.rot);
    const hw = Math.min(width * 0.92, Math.max(80, selectedBounds.w)) / 2;
    const hh = Math.min(height * 0.92, Math.max(48, selectedBounds.h)) / 2;
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);

    // Corner handles
    const corners = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    for (const [x, y] of corners) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Rule of Thirds & Social Safe Zone Guide Overlay (preview only, excluded from hardware export)
  if (!hideSelectionOverlay && project.showSafeZones) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    // Rule of thirds lines
    ctx.beginPath();
    ctx.moveTo(width / 3, 0);
    ctx.lineTo(width / 3, height);
    ctx.moveTo((width * 2) / 3, 0);
    ctx.lineTo((width * 2) / 3, height);
    ctx.moveTo(0, height / 3);
    ctx.lineTo(width, height / 3);
    ctx.moveTo(0, (height * 2) / 3);
    ctx.lineTo(width, (height * 2) / 3);
    ctx.stroke();

    // Inner social safe-zone rectangle (82% x 76%)
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(width * 0.08, height * 0.1, width * 0.84, height * 0.78);
    ctx.restore();
  }

  ctx.restore();
  return hitBoxes;
}

let chromaScratchCanvas: HTMLCanvasElement | null = null;

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 255,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const full = clean.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function drawWithChromaKey(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  localTime: number,
  mediaEl: HTMLImageElement | HTMLVideoElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const cw = Math.max(1, Math.round(w));
  const ch = Math.max(1, Math.round(h));
  if (!chromaScratchCanvas && typeof document !== 'undefined') {
    chromaScratchCanvas = document.createElement('canvas');
  }
  if (!chromaScratchCanvas) {
    if (mediaEl) drawMediaCover(ctx, mediaEl, x, y, w, h);
    else drawSyntheticFootage(ctx, clip, localTime, x, y, w, h);
    return;
  }

  chromaScratchCanvas.width = cw;
  chromaScratchCanvas.height = ch;
  const sctx = chromaScratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!sctx) return;

  sctx.clearRect(0, 0, cw, ch);
  if (mediaEl) {
    drawMediaCover(sctx, mediaEl, 0, 0, cw, ch);
  } else {
    drawSyntheticFootage(sctx, clip, localTime, 0, 0, cw, ch);
  }

  try {
    const img = sctx.getImageData(0, 0, cw, ch);
    const data = img.data;
    const [kr, kg, kb] = parseHexColor(clip.cutout.chromaColor || '#00FF00');
    const threshold = (clip.cutout.tolerance / 100) * 260;
    const feather = Math.max(10, clip.cutout.edgeFeather * 6);

    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - kr;
      const dg = data[i + 1] - kg;
      const db = data[i + 2] - kb;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < threshold) {
        data[i + 3] = 0;
      } else if (dist < threshold + feather) {
        const factor = (dist - threshold) / feather;
        data[i + 3] = Math.round(data[i + 3] * factor);
      }
    }
    sctx.putImageData(img, 0, 0);
  } catch {
    // fallback if canvas cannot read pixels
  }

  ctx.drawImage(chromaScratchCanvas, x, y, w, h);
}

function drawMediaCover(
  ctx: CanvasRenderingContext2D,
  el: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const mw = el instanceof HTMLVideoElement ? el.videoWidth || w : el.naturalWidth || w;
  const mh = el instanceof HTMLVideoElement ? el.videoHeight || h : el.naturalHeight || h;
  if (mw === 0 || mh === 0) return;
  const scale = Math.max(w / mw, h / mh);
  const dw = mw * scale;
  const dh = mh * scale;
  ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawMediaContain(
  ctx: CanvasRenderingContext2D,
  el: HTMLImageElement | HTMLVideoElement,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const mw = el instanceof HTMLVideoElement ? el.videoWidth || w : el.naturalWidth || w;
  const mh = el instanceof HTMLVideoElement ? el.videoHeight || h : el.naturalHeight || h;
  if (mw === 0 || mh === 0) return;
  // Soft blurred ambient fill behind letterboxed/pillarboxed footage
  ctx.save();
  ctx.globalAlpha *= 0.35;
  const prevFilter = ctx.filter;
  ctx.filter = prevFilter && prevFilter !== 'none' ? `${prevFilter} blur(18px)` : 'blur(18px)';
  drawMediaCover(ctx, el, x - 12, y - 12, w + 24, h + 24);
  ctx.restore();

  const scale = Math.min(w / mw, h / mh);
  const dw = mw * scale;
  const dh = mh * scale;
  ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawSyntheticFootage(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  t: number,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  const kind = clip.syntheticKind || 'neon-city';
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (kind === 'neon-city') {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.5, '#1E1B4B');
    grad.addColorStop(1, '#09090B');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    const horizon = y + h * 0.56;

    // Glowing orb
    const sunGrad = ctx.createRadialGradient(x + w * 0.5, horizon - 36, 10, x + w * 0.5, horizon - 36, w * 0.32);
    sunGrad.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
    sunGrad.addColorStop(0.55, 'rgba(139, 92, 246, 0.55)');
    sunGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, horizon - 36, w * 0.32, 0, Math.PI * 2);
    ctx.fill();

    // Skyline silhouettes
    ctx.fillStyle = '#0B1120';
    const bWidths = [0.12, 0.14, 0.1, 0.18, 0.12, 0.16, 0.18];
    const bHeights = [0.16, 0.24, 0.14, 0.3, 0.2, 0.26, 0.15];
    let bx = x;
    bWidths.forEach((bw, idx) => {
      const wPx = w * bw;
      const hPx = h * bHeights[idx];
      ctx.fillRect(bx, horizon - hPx, wPx - 3, hPx);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(34, 211, 238, 0.5)' : 'rgba(167, 139, 250, 0.45)';
      ctx.fillRect(bx + 6, horizon - hPx + 10, wPx * 0.25, 4);
      ctx.fillStyle = '#0B1120';
      bx += wPx;
    });

    // Moving perspective grid
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 1.8;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.5 + i * 16, horizon);
      ctx.lineTo(x + w * 0.5 + i * 95, y + h);
      ctx.stroke();
    }
    for (let row = 0; row < 7; row++) {
      const prog = ((row / 7 + t * 0.35) % 1);
      const ry = horizon + Math.pow(prog, 1.8) * (h * 0.44);
      ctx.beginPath();
      ctx.moveTo(x, ry);
      ctx.lineTo(x + w, ry);
      ctx.stroke();
    }
  } else if (kind === 'mountain-sunset') {
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#1E1B4B');
    sky.addColorStop(0.45, '#7C2D12');
    sky.addColorStop(0.7, '#F59E0B');
    sky.addColorStop(1, '#09090B');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Sun drift
    const sunY = y + h * 0.48 - Math.sin(t * 0.5) * 14;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, sunY, w * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Mountain silhouettes
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + h * 0.68);
    ctx.lineTo(x + w * 0.28, y + h * 0.52);
    ctx.lineTo(x + w * 0.52, y + h * 0.66);
    ctx.lineTo(x + w * 0.78, y + h * 0.48);
    ctx.lineTo(x + w, y + h * 0.65);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  } else {
    // Product Showcase / Abstract Studio
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(0.5, '#1E293B');
    bg.addColorStop(1, '#09090B');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    const pulse = 1 + Math.sin(t * 2) * 0.08;
    ctx.strokeStyle = clip.accentColor || '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y + h * 0.5, w * 0.22 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(x + w * 0.28, y + h * 0.34, w * 0.44, h * 0.32, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  localTime: number,
  animEval: ReturnType<typeof evaluateClipAnimationTransform>,
  canvasWidth = 540,
  canvasHeight = 960
): { w: number; h: number } {
  const style = clip.textStyle;
  const rawFullText = clip.textContent || 'Studio Text';
  const fullText = style?.textTransform === 'uppercase' ? rawFullText.toUpperCase() : rawFullText;

  // Determine reveal text based on Typewriter or Word-by-Word mode
  let text = fullText;
  const clipDur = Math.max(0.5, clip.duration);
  const revealMode = style?.revealMode || 'normal';
  const clipProg = Math.min(1, Math.max(0, localTime / clipDur));

  if (animEval.typewriterRatio < 1) {
    const visibleLen = Math.max(1, Math.floor(fullText.length * animEval.typewriterRatio));
    text = fullText.slice(0, visibleLen);
  } else if (revealMode === 'word-by-word') {
    const wordsAll = fullText.split(/\s+/).filter(Boolean);
    if (wordsAll.length > 1) {
      const count = Math.min(wordsAll.length, Math.max(1, Math.ceil(clipProg * wordsAll.length)));
      text = wordsAll.slice(0, count).join(' ');
    }
  }

  const fontSize = style?.fontSize ?? 42;
  const fontWeight = style?.fontWeight ?? 700;
  const fontStyle = style?.fontStyle ?? 'normal';
  const fontFamily = style?.fontFamily ?? 'Plus Jakarta Sans';
  ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px "${fontFamily}", system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = style?.alignment || 'center';
  if ('letterSpacing' in ctx && typeof style?.letterSpacing === 'number') {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${style.letterSpacing}px`;
  }
  ctx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';

  const maxLineBudget = Math.max(300, Math.round(canvasWidth * 0.84));
  const rawLines = text.split('\n');
  const lines: string[] = [];
  for (const raw of rawLines) {
    const words = raw.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxLineBudget) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  const lineH = fontSize * (style?.lineHeight ?? 1.2);
  let maxW = 0;
  for (const line of lines) {
    maxW = Math.max(maxW, ctx.measureText(line).width + Math.abs(style?.letterSpacing ?? 0) * line.length);
  }
  const totalH = lines.length * lineH + (style?.bilingualText ? fontSize * 0.85 : 0);
  const pad = style?.bgPadding ?? 12;
  const boxW = Math.max(120, maxW + pad * 2);
  const boxH = Math.max(48, totalH + pad * 1.4);

  ctx.save();

  // Scrolling Credits mode: smoothly scroll multi-line credits from bottom upward
  if (revealMode === 'credits') {
    const travelDist = totalH + canvasHeight * 0.38;
    const scrollOffset = (0.45 - clipProg) * travelDist;
    ctx.translate(0, scrollOffset);
  }

  // Mask Expansion & Horizontal Wipe Clipping
  if (animEval.maskExpandProgress < 0.995) {
    const r = Math.max(8, Math.hypot(boxW, boxH) * 0.6 * animEval.maskExpandProgress);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(10, (boxW * 0.62) * animEval.maskExpandProgress), r * 0.85, 0, 0, Math.PI * 2);
    ctx.clip();
  } else if (animEval.clipPercent < 0.995) {
    ctx.beginPath();
    ctx.rect(-boxW / 2 - 12, -boxH / 2 - 12, (boxW + 24) * animEval.clipPercent, boxH + 24);
    ctx.clip();
  }

  // Background box (including LED board accent or News lower-third accent bar if applicable)
  if ((style?.bgOpacity ?? 0) > 0.01) {
    ctx.save();
    ctx.globalAlpha *= style?.bgOpacity ?? 0.6;
    ctx.fillStyle = style?.bgColor || '#09090B';
    ctx.beginPath();
    ctx.roundRect(-maxW / 2 - pad, -totalH / 2 - pad * 0.6, maxW + pad * 2, totalH + pad * 1.2, style?.bgRadius ?? 8);
    ctx.fill();
    if (style?.templateId === 'tpl-lower-thirds' || style?.templateId === 'tpl-news-headlines') {
      ctx.fillStyle = style.templateId === 'tpl-news-headlines' ? '#EF4444' : '#06B6D4';
      ctx.fillRect(-maxW / 2 - pad, -totalH / 2 - pad * 0.6, 6, totalH + pad * 1.2);
    }
    ctx.restore();
  }

  // Determine fill style (solid, Holographic rainbow metallic gradient, etc.)
  const resolveFillStyle = (): string | CanvasGradient => {
    if (style?.visualEffect === 'holographic') {
      const shift = (localTime * 0.35) % 1;
      const holo = ctx.createLinearGradient(-maxW / 2 - 40, -totalH / 2, maxW / 2 + 40, totalH / 2);
      holo.addColorStop(0, '#22D3EE');
      holo.addColorStop(Math.max(0.05, Math.min(0.95, 0.25 + shift * 0.25)), '#A78BFA');
      holo.addColorStop(Math.max(0.1, Math.min(0.95, 0.55 + Math.sin(localTime * 2) * 0.1)), '#F472B6');
      holo.addColorStop(0.8, '#FDE047');
      holo.addColorStop(1, '#34D399');
      return holo;
    }
    if (style?.visualEffect === 'metallic-3d') {
      const met = ctx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
      met.addColorStop(0, '#FFFFFF');
      met.addColorStop(0.45, style.color || '#E2E8F0');
      met.addColorStop(0.6, '#94A3B8');
      met.addColorStop(1, '#F8FAFC');
      return met;
    }
    return style?.color || '#FFFFFF';
  };

  // Shadow & Glow Setup
  ctx.save();
  if (
    (style?.glowIntensity ?? 0) > 0 ||
    style?.visualEffect === 'neon' ||
    style?.visualEffect === 'neon-outline' ||
    style?.visualEffect === 'electric' ||
    style?.visualEffect === 'led'
  ) {
    const defaultGlow =
      style?.visualEffect === 'electric'
        ? '#38BDF8'
        : style?.visualEffect === 'led'
          ? '#F59E0B'
          : '#06B6D4';
    ctx.shadowColor = style?.glowColor || style?.color || defaultGlow;
    ctx.shadowBlur = Math.max(14, style?.glowIntensity || 20);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  } else if ((style?.shadowOpacity ?? 0) > 0) {
    const rad = ((style?.shadowAngle ?? 135) * Math.PI) / 180;
    const dist = style?.shadowOffset ?? 4;
    ctx.shadowColor = style?.shadowColor || 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = style?.shadowBlur ?? 8;
    ctx.shadowOffsetX = Math.cos(rad) * dist;
    ctx.shadowOffsetY = Math.sin(rad) * dist;
  }

  // Shatter Reveal transform scatter when assembling
  const shatterRemain = 1 - animEval.shatterProgress;

  // Curved / Arc text rendering
  if (style && Math.abs(style.curveRadius) > 5) {
    const radius = Math.max(90, 420 - Math.abs(style.curveRadius) * 3);
    const upward = style.curveRadius > 0;
    const chars = text.split('');
    const totalAngle = Math.min(Math.PI * 1.4, maxW / radius);
    const startAngle = -totalAngle / 2;
    const angleStep = chars.length > 1 ? totalAngle / (chars.length - 1) : 0;

    chars.forEach((ch, idx) => {
      const a = startAngle + idx * angleStep;
      ctx.save();
      if (shatterRemain > 0.01) {
        const sxOff = Math.sin(idx * 4.7) * shatterRemain * 58;
        const syOff = Math.cos(idx * 3.1) * shatterRemain * 42;
        ctx.translate(sxOff, syOff);
        ctx.rotate(((idx % 2 === 0 ? 1 : -1) * shatterRemain * 35 * Math.PI) / 180);
      }
      if (upward) {
        ctx.translate(Math.sin(a) * radius, radius - Math.cos(a) * radius);
        ctx.rotate(a);
      } else {
        ctx.translate(Math.sin(a) * radius, -radius + Math.cos(a) * radius);
        ctx.rotate(-a);
      }
      if (style.visualEffect === 'neon-outline' || style.visualEffect === 'outline-reveal') {
        ctx.strokeStyle = style.visualEffect === 'neon-outline' ? style.glowColor || style.color : style.color;
        ctx.lineWidth = Math.max(2, (style.strokeWidth || 2) * 1.6);
        ctx.strokeText(ch, 0, 0);
        if (style.visualEffect === 'neon-outline') {
          ctx.shadowBlur = 4;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1;
          ctx.strokeText(ch, 0, 0);
        }
      } else {
        if ((style.strokeWidth ?? 0) > 0) {
          ctx.strokeStyle = style.strokeColor;
          ctx.lineWidth = style.strokeWidth * 2;
          ctx.strokeText(ch, 0, 0);
        }
        ctx.fillStyle = resolveFillStyle();
        ctx.fillText(ch, 0, 0);
      }
      ctx.restore();
    });
  } else {
    // Word highlight / Lyrics / Word-by-Word / Standard Lines
    const hasWordHighlight =
      revealMode === 'lyrics' ||
      clip.animation.inId === 'txt-word-highlight' ||
      clip.animation.comboId === 'txt-word-highlight' ||
      (clip.captionsWords && clip.captionsWords.length > 0 && clip.name.toLowerCase().includes('caption'));

    lines.forEach((line, lineIdx) => {
      const ly = -totalH / 2 + lineH * (lineIdx + 0.5);
      const lx =
        style?.alignment === 'left'
          ? -maxW / 2
          : style?.alignment === 'right'
            ? maxW / 2
            : 0;

      ctx.save();
      if (shatterRemain > 0.01) {
        const dir = lineIdx % 2 === 0 ? 1 : -1;
        ctx.translate(dir * shatterRemain * 56, (lineIdx - lines.length / 2) * shatterRemain * 28);
        ctx.rotate((dir * shatterRemain * 18 * Math.PI) / 180);
      }

      // Glitch / 3D metallic / Retro offset shadow passes
      if (style?.visualEffect === 'glitch' || Math.abs(animEval.glitchOffset) > 0.5) {
        ctx.fillStyle = '#06B6D4';
        ctx.fillText(line, lx - 3 + animEval.glitchOffset * 0.35, ly);
        ctx.fillStyle = '#EC4899';
        ctx.fillText(line, lx + 3 - animEval.glitchOffset * 0.35, ly);
      } else if (style?.visualEffect === 'metallic-3d') {
        ctx.fillStyle = '#1E293B';
        ctx.fillText(line, lx + 3.5, ly + 3.5);
      } else if (style?.visualEffect === 'retro') {
        ctx.fillStyle = '#D97706';
        ctx.fillText(line, lx + 3, ly + 3);
        ctx.fillStyle = '#92400E';
        ctx.fillText(line, lx + 5, ly + 5);
      }

      if (hasWordHighlight && clip.captionsWords && clip.captionsWords.length > 0 && lineIdx === 0) {
        const words = line.split(/\s+/).filter(Boolean);
        const totalLineW = ctx.measureText(line).width;
        let cursorX = -totalLineW / 2;
        ctx.textAlign = 'left';
        words.forEach((w, wi) => {
          const wt = clip.captionsWords?.[wi];
          const isActive = wt ? localTime >= wt.start && localTime <= wt.end : false;
          if ((style?.strokeWidth ?? 0) > 0) {
            ctx.strokeStyle = style?.strokeColor || '#000000';
            ctx.lineWidth = (style?.strokeWidth ?? 2) * 2;
            ctx.strokeText(w, cursorX, ly);
          }
          ctx.fillStyle = isActive ? style?.wordHighlightColor || '#22D3EE' : resolveFillStyle();
          ctx.fillText(w, cursorX, ly);
          cursorX += ctx.measureText(w + ' ').width;
        });
        ctx.textAlign = style?.alignment || 'center';
      } else if (style?.visualEffect === 'neon-outline') {
        ctx.strokeStyle = style.glowColor || style.color || '#22D3EE';
        ctx.lineWidth = Math.max(2.5, (style.strokeWidth || 2) * 1.8);
        ctx.strokeText(line, lx, ly);
        ctx.save();
        ctx.shadowBlur = 4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeText(line, lx, ly);
        ctx.restore();
      } else if (style?.visualEffect === 'outline-reveal') {
        ctx.strokeStyle = style.color || '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.strokeText(line, lx, ly);
      } else {
        if ((style?.strokeWidth ?? 0) > 0) {
          ctx.strokeStyle = style?.strokeColor || '#000000';
          ctx.lineWidth = (style?.strokeWidth ?? 2) * 2;
          ctx.strokeText(line, lx, ly);
        }
        ctx.fillStyle = resolveFillStyle();
        ctx.fillText(line, lx, ly);

        // Holographic specular highlight streak across letters
        if (style?.visualEffect === 'holographic') {
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1;
          ctx.strokeText(line, lx, ly);
          ctx.restore();
        }

        // LED Text dot-matrix illuminated grid overlay
        if (style?.visualEffect === 'led') {
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(9, 9, 11, 0.42)';
          const dotGap = Math.max(4, Math.round(fontSize / 9));
          for (let dy = -lineH * 0.48; dy < lineH * 0.48; dy += dotGap) {
            ctx.fillRect(-maxW / 2 - 4, ly + dy, maxW + 8, 1.3);
          }
          for (let dx = -maxW / 2; dx < maxW / 2; dx += dotGap) {
            ctx.fillRect(dx, ly - lineH * 0.48, 1.2, lineH * 0.96);
          }
          ctx.restore();
        }
      }

      ctx.restore();
    });

    // Lyrics animated karaoke progress underline bar
    if (revealMode === 'lyrics') {
      ctx.save();
      ctx.shadowBlur = 8;
      ctx.shadowColor = style?.wordHighlightColor || '#F472B6';
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-maxW / 2, totalH / 2 + 4, maxW, 3);
      ctx.fillStyle = style?.wordHighlightColor || '#F472B6';
      ctx.fillRect(-maxW / 2, totalH / 2 + 4, maxW * clipProg, 3);
      ctx.restore();
    }

    if (style?.bilingualText) {
      ctx.font = `500 ${Math.round(fontSize * 0.56)}px "${fontFamily}", system-ui, sans-serif`;
      ctx.fillStyle = style.templateId === 'tpl-lower-thirds' ? '#22D3EE' : '#A5F3FC';
      ctx.fillText(style.bilingualText, 0, totalH / 2 - fontSize * 0.35);
    }
  }
  ctx.restore();

  // Electric Text animated jagged lightning bolts around text bounds
  if (style?.visualEffect === 'electric') {
    ctx.save();
    ctx.strokeStyle = '#E0F2FE';
    ctx.shadowColor = style.glowColor || '#38BDF8';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    const seed = Math.floor(localTime * 16);
    for (let b = 0; b < 3; b++) {
      const yBase = ((b - 1) * boxH) * 0.28 + Math.sin(seed + b * 2.1) * 8;
      ctx.beginPath();
      ctx.moveTo(-maxW * 0.54, yBase);
      for (let step = 1; step <= 5; step++) {
        const px = -maxW * 0.54 + (maxW * 1.08 * step) / 5;
        const py = yBase + Math.sin(seed * 3.7 + step * 5.3 + b) * 11;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Particle Reveal: sparkling convergent particles while particleProgress < 1
  if (animEval.particleProgress < 0.99) {
    const spread = 1 - animEval.particleProgress;
    ctx.save();
    const pColor = style?.glowColor || style?.color || '#22D3EE';
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + spread * 1.5;
      const dist = (0.35 + (i % 5) * 0.22) * spread * Math.max(boxW, 180);
      const px = Math.cos(ang) * dist * 0.8 + ((i % 7) - 3) * (maxW * 0.11) * (1 - spread);
      const py = Math.sin(ang) * dist * 0.45;
      const radius = 1.5 + (i % 3) * 1.2 * spread;
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : pColor;
      ctx.globalAlpha = Math.min(1, spread * 1.3);
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Smoke Reveal: soft translucent billowing smoke puffs clearing away
  if (animEval.smokeProgress < 0.99) {
    const haze = 1 - animEval.smokeProgress;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const sx = ((i - 2.5) / 3) * (maxW * 0.55) + Math.sin(localTime * 2 + i) * 12;
      const sy = Math.cos(i * 1.9 + localTime) * 14 - (1 - haze) * 18;
      const rad = Math.max(28, fontSize * (0.9 + (i % 3) * 0.25));
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
      g.addColorStop(0, `rgba(226, 232, 240, ${(haze * 0.55).toFixed(2)})`);
      g.addColorStop(1, 'rgba(226, 232, 240, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Light Sweep In: bright diagonal specular beam sweeping across letters
  if (animEval.lightSweepProgress >= 0 && animEval.lightSweepProgress < 0.99) {
    const sweepX = -boxW * 0.65 + animEval.lightSweepProgress * (boxW * 1.3);
    ctx.save();
    const beam = ctx.createLinearGradient(sweepX - 36, -boxH / 2, sweepX + 36, boxH / 2);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.5, 'rgba(255,255,255,0.88)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-boxW / 2 - 12, -boxH / 2 - 10, boxW + 24, boxH + 20);
    ctx.restore();
  }

  // Flash In overlay bloom on text
  if (animEval.flashAlpha > 0.02) {
    ctx.save();
    const flashG = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(boxW, boxH) * 0.65);
    flashG.addColorStop(0, `rgba(255,255,255,${Math.min(0.95, animEval.flashAlpha)})`);
    flashG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = flashG;
    ctx.fillRect(-boxW * 0.7, -boxH * 0.7, boxW * 1.4, boxH * 1.4);
    ctx.restore();
  }

  ctx.restore();
  return { w: boxW, h: boxH };
}

function drawStickerLayer(ctx: CanvasRenderingContext2D, kind: string, t: number): void {
  ctx.save();
  if (kind === 'hud-reticle') {
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * 1.2);
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = '#8B5CF6';
    ctx.beginPath();
    ctx.arc(0, 0, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TRACKING LOCK', 0, 82);
  } else if (kind === 'live-badge') {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-58, -20, 116, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REC ●', 0, 0);
  } else if (kind === 'animated-chart') {
    const bars = [0.4, 0.75, 0.55, 0.92, 0.68];
    bars.forEach((b, i) => {
      const h = 76 * (b * (0.85 + 0.15 * Math.sin(t * 3 + i)));
      ctx.fillStyle = i % 2 === 0 ? '#06B6D4' : '#8B5CF6';
      ctx.fillRect(-65 + i * 28, 38 - h, 18, h);
    });
  } else {
    // Callout Arrow / Neon Star
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.lineTo(36, 0);
    ctx.lineTo(16, -18);
    ctx.moveTo(36, 0);
    ctx.lineTo(16, 18);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEffectLayer(
  ctx: CanvasRenderingContext2D,
  kind: string,
  t: number,
  width: number,
  height: number
): void {
  ctx.save();
  if (kind === 'vhs-scanlines') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = -height / 2; y < height / 2; y += 6) {
      ctx.fillRect(-width / 2, y + (t * 20) % 6, width, 2);
    }
  } else if (kind === 'rgb-glitch') {
    const bandY = Math.sin(t * 9) * (height * 0.25);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
    ctx.fillRect(-width / 2, bandY, width, 18);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.16)';
    ctx.fillRect(-width / 2, bandY + 24, width, 12);
  } else if (kind === 'light-leak') {
    const g = ctx.createRadialGradient(-width * 0.35, -height * 0.3, 10, -width * 0.35, -height * 0.3, width * 0.65);
    g.addColorStop(0, `rgba(249, 115, 22, ${0.28 + 0.12 * Math.sin(t * 2)})`);
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-width / 2, -height / 2, width, height);
  }
  ctx.restore();
}
