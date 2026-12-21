import type { AspectRatio, BlendMode, Clip, MediaAsset, Project } from '../models/types';
import { evaluateClipAnimationTransform } from './animationLibrary';
import { interpolateClipTransformAtTime, type VisualHitBox } from './timelineEngine';
import {
  executeTransitionModule,
  findActiveClipTransitionOverlap,
  getTransitionScratchCanvases,
} from './transitionEngine';
import {
  corruptTextDeterministic,
  getOrSamplePixelDissolveTiles,
  hash2D,
  renderErrorTextOverlay,
  renderPixelDissolveParticles,
  renderStaticNoiseTextLayer,
} from './glitchTextEngine';
import { applyGlitchEffectToFrame } from './glitchFxEngine';
import {
  applyAnimMaskClip,
  renderAtmosphericAnimOverlays,
  renderSplitAnd3DLayer,
} from './animationCanvasFx';

import {
  FILTER_PRESETS,
  getFilterPresetById,
} from './filterCatalog';
import {
  clampFilterIntensity,
  drawFilteredMediaLayer,
} from './filterEngine';
import type { FilterCompareMode, FilterPreset } from './filterTypes';
import { getEffectDefinition } from './effectCatalog';
import { applyEffectToFrame, resolveEffectParamsAtTime } from './effectsEngine';
import type { EffectPreviewQuality } from './effectTypes';

export { FILTER_PRESETS };
export type { FilterPreset };

let preEffectSnapshotCanvas: HTMLCanvasElement | null = null;
function capturePreEffectSnapshot(srcCtx: CanvasRenderingContext2D, w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!preEffectSnapshotCanvas) preEffectSnapshotCanvas = document.createElement('canvas');
  if (preEffectSnapshotCanvas.width !== w || preEffectSnapshotCanvas.height !== h) {
    preEffectSnapshotCanvas.width = w;
    preEffectSnapshotCanvas.height = h;
  }
  const sctx = preEffectSnapshotCanvas.getContext('2d');
  if (!sctx) return null;
  sctx.clearRect(0, 0, w, h);
  sctx.drawImage(srcCtx.canvas, 0, 0, w, h);
  return preEffectSnapshotCanvas;
}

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
  filterCompareMode?: FilterCompareMode;
  filterCompareSplit?: number;
  customFilterPresets?: FilterPreset[];
  effectCompareMode?: 'off' | 'split' | 'before';
  effectCompareSplit?: number;
  effectPreviewQuality?: EffectPreviewQuality;
}

function renderSingleVisualClipToContext(
  ctx: CanvasRenderingContext2D,
  clip: Clip,
  width: number,
  height: number,
  playhead: number,
  mediaElements: Map<string, HTMLImageElement | HTMLVideoElement>,
  defaultFitMode: 'cover' | 'contain' = 'cover',
  filterOpts?: {
    compareMode?: FilterCompareMode;
    compareSplit?: number;
    customFilterPresets?: FilterPreset[];
  }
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

  const compareMode = filterOpts?.compareMode ?? 'off';
  const compareSplit = Math.max(0.05, Math.min(0.95, filterOpts?.compareSplit ?? 0.5));
  const filterPreset = getFilterPresetById(clip.filterId, filterOpts?.customFilterPresets);
  const filterIntensity = compareMode === 'before' ? 0 : clampFilterIntensity(clip.filterIntensity ?? 1);
  const hasActiveFilter =
    filterPreset.id !== 'none' && filterIntensity > 0.005;
  const isMediaFilterClip =
    clip.type === 'video' || clip.type === 'photo' || clip.type === 'overlay';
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
  // Non-media clips (text/stickers) fall back cleanly to CSS approximation if a filter is attached
  if (!isMediaFilterClip && hasActiveFilter && filterPreset.cssFilter !== 'none') {
    filterParts.push(filterPreset.cssFilter);
  }
  if (filterParts.length > 0) {
    ctx.filter = filterParts.join(' ');
  }

  ctx.translate(cx, cy);
  ctx.rotate(rotRad);
  if (Math.abs(animEval.skewX) > 0.1 || Math.abs(animEval.skewY) > 0.1) {
    const tx = Math.tan((Math.max(-45, Math.min(45, animEval.skewX)) * Math.PI) / 180);
    const ty = Math.tan((Math.max(-45, Math.min(45, animEval.skewY)) * Math.PI) / 180);
    ctx.transform(1, ty, tx, 1, 0, 0);
  }
  ctx.scale(sx, sy);

  let boxW = width * 0.85;
  let boxH = height * 0.85;

  if (clip.type === 'video' || clip.type === 'photo' || clip.type === 'overlay') {
    const baseScale = clip.type === 'overlay' ? 0.48 : 1;
    boxW = width * baseScale;
    boxH = height * baseScale;

    if (animEval.maskShape !== 'none' && animEval.maskProgress < 0.995) {
      applyAnimMaskClip(ctx, animEval.maskShape, animEval.maskProgress, boxW, boxH);
    } else if (animEval.clipPercent < 1) {
      ctx.beginPath();
      ctx.rect(-boxW / 2, -boxH / 2, boxW * animEval.clipPercent, boxH);
      ctx.clip();
    }

    const mediaEl =
      mediaElements.get(clip.id) ?? (clip.mediaId ? mediaElements.get(clip.mediaId) : undefined);
    const effectiveFit = clip.fitMode ?? defaultFitMode;
    const drawMediaContent = (targetCtx: CanvasRenderingContext2D) => {
      if (clip.cutout.enabled && clip.cutout.mode === 'chroma') {
        drawWithChromaKey(targetCtx, clip, localTime, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
      } else {
        if (clip.cutout.enabled && clip.cutout.mode === 'smart') {
          targetCtx.beginPath();
          targetCtx.ellipse(0, 0, boxW * 0.36, boxH * 0.42, 0, 0, Math.PI * 2);
          targetCtx.clip();
        }
        if (mediaEl) {
          if (effectiveFit === 'contain') {
            drawMediaContain(targetCtx, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
          } else {
            drawMediaCover(targetCtx, mediaEl, -boxW / 2, -boxH / 2, boxW, boxH);
          }
        } else {
          drawSyntheticFootage(targetCtx, clip, localTime, -boxW / 2, -boxH / 2, boxW, boxH);
        }
      }
    };

    const drawMaybeFiltered = (targetCtx: CanvasRenderingContext2D) => {
      if (!hasActiveFilter) {
        drawMediaContent(targetCtx);
        return;
      }
      const grainSeed = Math.floor(localTime * 12) + 1;
      if (compareMode === 'split') {
        const splitLocalX = -boxW / 2 + boxW * compareSplit;
        // Left half: original unfiltered image
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.rect(-boxW / 2, -boxH / 2, splitLocalX + boxW / 2, boxH);
        targetCtx.clip();
        drawMediaContent(targetCtx);
        targetCtx.restore();

        // Right half: real 22-parameter filtered image
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.rect(splitLocalX, -boxH / 2, boxW / 2 - splitLocalX, boxH);
        targetCtx.clip();
        const ok = drawFilteredMediaLayer(
          targetCtx,
          filterPreset,
          filterIntensity,
          -boxW / 2,
          -boxH / 2,
          boxW,
          boxH,
          drawMediaContent,
          grainSeed
        );
        if (!ok) {
          if (filterPreset.cssFilter !== 'none') {
            targetCtx.filter =
              targetCtx.filter && targetCtx.filter !== 'none'
                ? `${targetCtx.filter} ${filterPreset.cssFilter}`
                : filterPreset.cssFilter;
          }
          drawMediaContent(targetCtx);
        }
        targetCtx.restore();
        return;
      }

      const ok = drawFilteredMediaLayer(
        targetCtx,
        filterPreset,
        filterIntensity,
        -boxW / 2,
        -boxH / 2,
        boxW,
        boxH,
        drawMediaContent,
        grainSeed
      );
      if (!ok) {
        if (filterPreset.cssFilter !== 'none') {
          targetCtx.filter =
            targetCtx.filter && targetCtx.filter !== 'none'
              ? `${targetCtx.filter} ${filterPreset.cssFilter}`
              : filterPreset.cssFilter;
        }
        drawMediaContent(targetCtx);
      }
    };

    const renderedSplit = renderSplitAnd3DLayer(ctx, animEval, boxW, boxH, drawMaybeFiltered);
    if (!renderedSplit) {
      drawMaybeFiltered(ctx);
    }
    // Media drawn above (with real 22-param filter engine + split/3D support)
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

    if (Math.abs(animEval.glitchOffset) > 0.5 || animEval.rgbSplitAmount > 0.05) {
      const splitPx = animEval.glitchOffset + animEval.rgbSplitAmount * 12;
      ctx.fillStyle = `rgba(6, 182, 212, ${(0.22 + animEval.rgbSplitAmount * 0.18).toFixed(2)})`;
      ctx.fillRect(-boxW / 2 + splitPx, -boxH * 0.18, boxW, boxH * 0.14);
      ctx.fillStyle = `rgba(236, 72, 153, ${(0.22 + animEval.rgbSplitAmount * 0.18).toFixed(2)})`;
      ctx.fillRect(-boxW / 2 - splitPx, boxH * 0.08, boxW, boxH * 0.12);
    }

    if (animEval.staticNoiseIntensity > 0.04) {
      const k = animEval.staticNoiseIntensity;
      const frameSeed = Math.floor(localTime * 24);
      ctx.save();
      const linesCount = Math.round(18 + k * 42);
      for (let i = 0; i < linesCount; i++) {
        const ny = -boxH / 2 + hash2D(i, frameSeed, 101) * boxH;
        const nx = -boxW / 2 + hash2D(i, frameSeed, 202) * boxW;
        const nw = 16 + hash2D(i, frameSeed, 303) * boxW * 0.35;
        const bright = hash2D(i, frameSeed, 404) > 0.45 ? 255 : 0;
        ctx.fillStyle = `rgba(${bright},${bright},${bright},${(0.16 * k).toFixed(2)})`;
        ctx.fillRect(nx, ny, nw, 2);
      }
      ctx.restore();
    }

    renderAtmosphericAnimOverlays(ctx, animEval, boxW, boxH, localTime);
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
  const {
    project,
    playhead,
    selectedClipId,
    mediaElements,
    showSnapGuides,
    hideSelectionOverlay,
    filterCompareMode,
    filterCompareSplit,
    customFilterPresets,
    effectCompareMode,
    effectCompareSplit,
    effectPreviewQuality,
  } = opts;
  const activeFilterOpts = {
    compareMode: filterCompareMode,
    compareSplit: filterCompareSplit,
    customFilterPresets,
  };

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
      if (oa !== ob) return ob - oa;
      if (a.type === 'effect' && b.type === 'effect') {
        return (a.effectOrder ?? 0) - (b.effectOrder ?? 0);
      }
      return a.startTime - b.startTime;
    });

  let selectedBounds: { cx: number; cy: number; w: number; h: number; rot: number } | null = null;
  const renderedTransitionTracks = new Set<string>();
  let didCapturePreEffect = false;
  let preEffectSnap: HTMLCanvasElement | null = null;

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
            project.defaultFitMode ?? 'cover',
            activeFilterOpts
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
            project.defaultFitMode ?? 'cover',
            activeFilterOpts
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

    // Full-frame post-process effect clips run at root un-transformed canvas coordinates
    if (clip.type === 'effect') {
      hitBoxes.set(clip.id, {
        clipId: clip.id,
        cx: 0,
        cy: 0,
        halfW: 0.48,
        halfH: 0.48,
        rotRad: 0,
      });
      if (clip.id === selectedClipId) {
        selectedBounds = { cx: width * 0.5, cy: height * 0.5, w: width - 4, h: height - 4, rot: 0 };
      }
      if (clip.effectEnabled === false || effectCompareMode === 'before') {
        continue;
      }
      if (effectCompareMode === 'split' && !didCapturePreEffect && !hideSelectionOverlay) {
        preEffectSnap = capturePreEffectSnapshot(ctx, width, height);
        didCapturePreEffect = true;
      }

      const localTime = playhead - clip.startTime;
      const fxDef = getEffectDefinition(clip.effectKind);
      ctx.save();
      if (fxDef) {
        const resolved = resolveEffectParamsAtTime(clip, fxDef, localTime);
        applyEffectToFrame(
          ctx,
          fxDef.id,
          localTime,
          Math.max(0.1, clip.duration),
          width,
          height,
          resolved.intensity,
          {
            params: resolved,
            previewQuality: hideSelectionOverlay ? 'high' : (effectPreviewQuality ?? 'balanced'),
            isExport: Boolean(hideSelectionOverlay),
          },
        );
      } else {
        const intensity = Math.max(0, Math.min(1, clip.effectIntensity ?? clip.transform.opacity ?? 0.85));
        if (clip.blendMode && clip.blendMode !== 'normal') {
          ctx.globalCompositeOperation = mapBlendMode(clip.blendMode);
        }
        applyGlitchEffectToFrame(
          ctx,
          clip.effectKind || 'rgb-glitch',
          localTime,
          Math.max(0.1, clip.duration),
          width,
          height,
          intensity
        );
      }
      ctx.restore();
      continue;
    }

    const m = renderSingleVisualClipToContext(
      ctx,
      clip,
      width,
      height,
      playhead,
      mediaElements,
      project.defaultFitMode ?? 'cover',
      activeFilterOpts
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

  // Restore original pre-effect left region during split compare
  if (effectCompareMode === 'split' && preEffectSnap && !hideSelectionOverlay) {
    const splitX = Math.round(width * Math.max(0.05, Math.min(0.95, effectCompareSplit ?? 0.5)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, splitX, height);
    ctx.clip();
    ctx.drawImage(preEffectSnap, 0, 0, width, height);
    ctx.restore();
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

  if (animEval.randomCharsOutProgress >= 0) {
    const k = animEval.randomCharsOutProgress;
    text = fullText
      .split('')
      .map((ch, idx) => {
        if (ch === ' ' || ch === '\n') return ch;
        const threshold = ((idx * 37 + 13) % 97) / 97;
        return threshold < k ? ' ' : ch;
      })
      .join('');
  } else if (animEval.letterRevealMode !== 'none' || animEval.typewriterRatio < 1) {
    const ratio = Math.max(0, Math.min(1, animEval.typewriterRatio));
    const visibleLen =
      ratio <= 0.01 ? 0 : Math.max(1, Math.floor(fullText.length * ratio));
    text = fullText.slice(0, visibleLen);
  } else if (animEval.wordRevealMode !== 'none') {
    const wordsAll = fullText.split(/\s+/).filter(Boolean);
    if (wordsAll.length > 0) {
      const count = Math.max(
        0,
        Math.min(wordsAll.length, Math.ceil(animEval.wordRevealRatio * wordsAll.length))
      );
      text = wordsAll.slice(0, count).join(' ');
    }
  } else if (revealMode === 'word-by-word') {
    const wordsAll = fullText.split(/\s+/).filter(Boolean);
    if (wordsAll.length > 1) {
      const count = Math.min(wordsAll.length, Math.max(1, Math.ceil(clipProg * wordsAll.length)));
      text = wordsAll.slice(0, count).join(' ');
    }
  }

  // Error Text (#39) & Corrupted Text (#35): deterministic broken-char corruption & decoding
  const hasErrorAnim = animEval.errorTextProgress >= 0;
  const hasCorruptedAnim = animEval.corruptedTextProgress >= 0;
  const hasErrorStyle = style?.visualEffect === 'terminal-error';
  const decodeProgress = hasErrorAnim
    ? animEval.errorTextProgress
    : hasCorruptedAnim
      ? animEval.corruptedTextProgress
      : 0.9;
  const errorInfo =
    hasErrorAnim || hasCorruptedAnim || hasErrorStyle
      ? corruptTextDeterministic(text, decodeProgress, localTime, Math.max(1, text.length * 37))
      : null;

  if ((hasErrorAnim || hasCorruptedAnim) && errorInfo) {
    text = errorInfo.displayText;
  }

  const fontSize = style?.fontSize ?? 42;
  const fontWeight = style?.fontWeight ?? 700;
  const fontStyle = style?.fontStyle ?? 'normal';
  const fontFamily = style?.fontFamily ?? 'Plus Jakarta Sans';
  const fontDecl = `${fontStyle} ${fontWeight} ${fontSize}px "${fontFamily}", system-ui, sans-serif`;
  ctx.font = fontDecl;
  ctx.textBaseline = 'middle';
  ctx.textAlign = style?.alignment || 'center';
  const effectiveLetterSpacing = (style?.letterSpacing ?? 0) + animEval.trackingDelta;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${effectiveLetterSpacing}px`;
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

  // Geometric Mask, Mask Expansion & Horizontal Wipe Clipping
  if (animEval.maskShape !== 'none' && animEval.maskProgress < 0.995) {
    applyAnimMaskClip(ctx, animEval.maskShape, animEval.maskProgress, boxW + 24, boxH + 24);
  } else if (animEval.maskExpandProgress < 0.995) {
    const r = Math.max(8, Math.hypot(boxW, boxH) * 0.6 * animEval.maskExpandProgress);
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(10, (boxW * 0.62) * animEval.maskExpandProgress), r * 0.85, 0, 0, Math.PI * 2);
    ctx.clip();
  } else if (animEval.clipPercent < 0.995) {
    ctx.beginPath();
    ctx.rect(-boxW / 2 - 12, -boxH / 2 - 12, (boxW + 24) * animEval.clipPercent, boxH + 24);
    ctx.clip();
  }

  // Wave & Flutter kinetic text vertical sway
  if (animEval.textWaveAmp > 0.2 || animEval.textFlutterAmp > 0.2) {
    const waveY =
      Math.sin(localTime * 11) * animEval.textWaveAmp * 0.42 +
      Math.cos(localTime * 19) * animEval.textFlutterAmp * 0.36;
    ctx.translate(0, waveY);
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
  const resolveFillStyle = (targetCtx: CanvasRenderingContext2D): string | CanvasGradient => {
    if (style?.visualEffect === 'holographic') {
      const shift = (localTime * 0.35) % 1;
      const holo = targetCtx.createLinearGradient(-maxW / 2 - 40, -totalH / 2, maxW / 2 + 40, totalH / 2);
      holo.addColorStop(0, '#22D3EE');
      holo.addColorStop(Math.max(0.05, Math.min(0.95, 0.25 + shift * 0.25)), '#A78BFA');
      holo.addColorStop(Math.max(0.1, Math.min(0.95, 0.55 + Math.sin(localTime * 2) * 0.1)), '#F472B6');
      holo.addColorStop(0.8, '#FDE047');
      holo.addColorStop(1, '#34D399');
      return holo;
    }
    if (style?.visualEffect === 'metallic-3d') {
      const met = targetCtx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
      met.addColorStop(0, '#FFFFFF');
      met.addColorStop(0.45, style.color || '#E2E8F0');
      met.addColorStop(0.6, '#94A3B8');
      met.addColorStop(1, '#F8FAFC');
      return met;
    }
    return style?.color || '#FFFFFF';
  };

  // Pixel Dissolve Text: rasterize actual glyphs into cached square particle tiles
  const dissolveAmt = animEval.pixelDissolveAmount;
  const isStaticActive =
    animEval.staticNoiseIntensity > 0.02 || style?.visualEffect === 'vhs-static';
  const effectiveStaticIntensity = Math.max(
    animEval.staticNoiseIntensity,
    style?.visualEffect === 'vhs-static' ? 0.34 : 0
  );

  // Encapsulate glyph rendering so Static Noise can slice-tear & clip snow to alpha cleanly
  const renderTextBody = (targetCtx: CanvasRenderingContext2D) => {
    targetCtx.save();
    targetCtx.font = fontDecl;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = style?.alignment || 'center';
    if ('letterSpacing' in targetCtx && typeof style?.letterSpacing === 'number') {
      (targetCtx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${style.letterSpacing}px`;
    }
    targetCtx.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';

    if (
      (style?.glowIntensity ?? 0) > 0 ||
      style?.visualEffect === 'neon' ||
      style?.visualEffect === 'neon-outline' ||
      style?.visualEffect === 'electric' ||
      style?.visualEffect === 'led' ||
      style?.visualEffect === 'terminal-error' ||
      style?.visualEffect === 'cyber-prism' ||
      style?.visualEffect === 'vhs-static'
    ) {
      const defaultGlow =
        style?.visualEffect === 'electric'
          ? '#38BDF8'
          : style?.visualEffect === 'led'
            ? '#F59E0B'
            : style?.visualEffect === 'terminal-error'
              ? '#EF4444'
              : style?.visualEffect === 'cyber-prism'
                ? '#EC4899'
                : '#06B6D4';
      targetCtx.shadowColor = style?.glowColor || style?.color || defaultGlow;
      targetCtx.shadowBlur = Math.max(12, style?.glowIntensity || 18);
      targetCtx.shadowOffsetX = 0;
      targetCtx.shadowOffsetY = 0;
    } else if ((style?.shadowOpacity ?? 0) > 0) {
      const rad = ((style?.shadowAngle ?? 135) * Math.PI) / 180;
      const dist = style?.shadowOffset ?? 4;
      targetCtx.shadowColor = style?.shadowColor || 'rgba(0,0,0,0.75)';
      targetCtx.shadowBlur = style?.shadowBlur ?? 8;
      targetCtx.shadowOffsetX = Math.cos(rad) * dist;
      targetCtx.shadowOffsetY = Math.sin(rad) * dist;
    }

    const shatterRemain = 1 - animEval.shatterProgress;

    if (style && Math.abs(style.curveRadius) > 5) {
      const radius = Math.max(90, 420 - Math.abs(style.curveRadius) * 3);
      const upward = style.curveRadius > 0;
      const chars = text.split('');
      const totalAngle = Math.min(Math.PI * 1.4, maxW / radius);
      const startAngle = -totalAngle / 2;
      const angleStep = chars.length > 1 ? totalAngle / (chars.length - 1) : 0;

      chars.forEach((ch, idx) => {
        const a = startAngle + idx * angleStep;
        targetCtx.save();
        if (shatterRemain > 0.01) {
          const sxOff = Math.sin(idx * 4.7) * shatterRemain * 58;
          const syOff = Math.cos(idx * 3.1) * shatterRemain * 42;
          targetCtx.translate(sxOff, syOff);
          targetCtx.rotate(((idx % 2 === 0 ? 1 : -1) * shatterRemain * 35 * Math.PI) / 180);
        }
        if (upward) {
          targetCtx.translate(Math.sin(a) * radius, radius - Math.cos(a) * radius);
          targetCtx.rotate(a);
        } else {
          targetCtx.translate(Math.sin(a) * radius, -radius + Math.cos(a) * radius);
          targetCtx.rotate(-a);
        }
        if (style.visualEffect === 'neon-outline' || style.visualEffect === 'outline-reveal') {
          targetCtx.strokeStyle = style.visualEffect === 'neon-outline' ? style.glowColor || style.color : style.color;
          targetCtx.lineWidth = Math.max(2, (style.strokeWidth || 2) * 1.6);
          targetCtx.strokeText(ch, 0, 0);
          if (style.visualEffect === 'neon-outline') {
            targetCtx.shadowBlur = 4;
            targetCtx.strokeStyle = '#FFFFFF';
            targetCtx.lineWidth = 1;
            targetCtx.strokeText(ch, 0, 0);
          }
        } else {
          if ((style.strokeWidth ?? 0) > 0) {
            targetCtx.strokeStyle = style.strokeColor;
            targetCtx.lineWidth = style.strokeWidth * 2;
            targetCtx.strokeText(ch, 0, 0);
          }
          targetCtx.fillStyle = resolveFillStyle(targetCtx);
          targetCtx.fillText(ch, 0, 0);
        }
        targetCtx.restore();
      });
    } else {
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

        targetCtx.save();
        if (shatterRemain > 0.01) {
          const dir = lineIdx % 2 === 0 ? 1 : -1;
          targetCtx.translate(dir * shatterRemain * 56, (lineIdx - lines.length / 2) * shatterRemain * 28);
          targetCtx.rotate((dir * shatterRemain * 18 * Math.PI) / 180);
        }

        // Glitch / Cyber Prism / Error / RGB Surge chromatic split passes (crisp, zero shadow smear)
        const rgbSplit = animEval.rgbSplitAmount;
        if (
          style?.visualEffect === 'glitch' ||
          style?.visualEffect === 'cyber-prism' ||
          style?.visualEffect === 'terminal-error' ||
          Math.abs(animEval.glitchOffset) > 0.5 ||
          rgbSplit > 0.04
        ) {
          const prevShadowBlur = targetCtx.shadowBlur;
          targetCtx.shadowBlur = 0;
          const splitDist =
            style?.visualEffect === 'cyber-prism'
              ? 4.5 + rgbSplit * 8 + Math.sin(localTime * 18) * 1.5
              : 3 + rgbSplit * 7;
          const off = animEval.glitchOffset * 0.35;
          targetCtx.fillStyle = '#06B6D4';
          targetCtx.fillText(line, lx - splitDist + off, ly);
          targetCtx.fillStyle = style?.visualEffect === 'terminal-error' ? '#EF4444' : '#EC4899';
          targetCtx.fillText(line, lx + splitDist - off, ly);
          if (style?.visualEffect === 'cyber-prism' || rgbSplit > 0.35) {
            targetCtx.fillStyle = 'rgba(253, 224, 71, 0.55)';
            targetCtx.fillText(line, lx + off * 0.5, ly - 1.5);
          }
          targetCtx.shadowBlur = prevShadowBlur;
        } else if (style?.visualEffect === 'metallic-3d') {
          const prevShadowBlur = targetCtx.shadowBlur;
          targetCtx.shadowBlur = 0;
          targetCtx.fillStyle = '#1E293B';
          targetCtx.fillText(line, lx + 3.5, ly + 3.5);
          targetCtx.shadowBlur = prevShadowBlur;
        } else if (style?.visualEffect === 'retro') {
          const prevShadowBlur = targetCtx.shadowBlur;
          targetCtx.shadowBlur = 0;
          targetCtx.fillStyle = '#D97706';
          targetCtx.fillText(line, lx + 3, ly + 3);
          targetCtx.fillStyle = '#92400E';
          targetCtx.fillText(line, lx + 5, ly + 5);
          targetCtx.shadowBlur = prevShadowBlur;
        }

        if (hasWordHighlight && clip.captionsWords && clip.captionsWords.length > 0 && lineIdx === 0) {
          const words = line.split(/\s+/).filter(Boolean);
          const totalLineW = targetCtx.measureText(line).width;
          let cursorX = -totalLineW / 2;
          targetCtx.textAlign = 'left';
          words.forEach((w, wi) => {
            const wt = clip.captionsWords?.[wi];
            const isActive = wt ? localTime >= wt.start && localTime <= wt.end : false;
            if ((style?.strokeWidth ?? 0) > 0) {
              targetCtx.strokeStyle = style?.strokeColor || '#000000';
              targetCtx.lineWidth = (style?.strokeWidth ?? 2) * 2;
              targetCtx.strokeText(w, cursorX, ly);
            }
            targetCtx.fillStyle = isActive ? style?.wordHighlightColor || '#22D3EE' : resolveFillStyle(targetCtx);
            targetCtx.fillText(w, cursorX, ly);
            cursorX += targetCtx.measureText(w + ' ').width;
          });
          targetCtx.textAlign = style?.alignment || 'center';
        } else if (style?.visualEffect === 'neon-outline') {
          targetCtx.strokeStyle = style.glowColor || style.color || '#22D3EE';
          targetCtx.lineWidth = Math.max(2.5, (style.strokeWidth || 2) * 1.8);
          targetCtx.strokeText(line, lx, ly);
          targetCtx.save();
          targetCtx.shadowBlur = 4;
          targetCtx.strokeStyle = '#FFFFFF';
          targetCtx.lineWidth = 1;
          targetCtx.strokeText(line, lx, ly);
          targetCtx.restore();
        } else if (style?.visualEffect === 'outline-reveal') {
          targetCtx.strokeStyle = style.color || '#FFFFFF';
          targetCtx.lineWidth = 2.5;
          targetCtx.strokeText(line, lx, ly);
        } else {
          if ((style?.strokeWidth ?? 0) > 0) {
            targetCtx.strokeStyle = style?.strokeColor || '#000000';
            targetCtx.lineWidth = (style?.strokeWidth ?? 2) * 2;
            targetCtx.strokeText(line, lx, ly);
          }
          targetCtx.fillStyle = resolveFillStyle(targetCtx);
          targetCtx.fillText(line, lx, ly);

          // Cyber Prism horizontal scanline glint
          if (style?.visualEffect === 'cyber-prism') {
            targetCtx.save();
            targetCtx.shadowBlur = 0;
            targetCtx.fillStyle = 'rgba(9, 9, 11, 0.25)';
            for (let sy = ly - lineH * 0.4; sy < ly + lineH * 0.4; sy += 4) {
              targetCtx.fillRect(-maxW / 2 - 6, sy, maxW + 12, 1.1);
            }
            targetCtx.restore();
          }

          if (style?.visualEffect === 'holographic') {
            targetCtx.save();
            targetCtx.shadowBlur = 0;
            targetCtx.strokeStyle = 'rgba(255,255,255,0.55)';
            targetCtx.lineWidth = 1;
            targetCtx.strokeText(line, lx, ly);
            targetCtx.restore();
          }

          if (style?.visualEffect === 'led') {
            targetCtx.save();
            targetCtx.shadowBlur = 0;
            targetCtx.fillStyle = 'rgba(9, 9, 11, 0.42)';
            const dotGap = Math.max(4, Math.round(fontSize / 9));
            for (let dy = -lineH * 0.48; dy < lineH * 0.48; dy += dotGap) {
              targetCtx.fillRect(-maxW / 2 - 4, ly + dy, maxW + 8, 1.3);
            }
            for (let dx = -maxW / 2; dx < maxW / 2; dx += dotGap) {
              targetCtx.fillRect(dx, ly - lineH * 0.48, 1.2, lineH * 0.96);
            }
            targetCtx.restore();
          }
        }

        // Terminal blinking cursor on error animation final line
        if (errorInfo?.cursorVisible && lineIdx === lines.length - 1 && hasErrorAnim) {
          const lineW = targetCtx.measureText(line).width;
          const cursorX =
            style?.alignment === 'left'
              ? lx + lineW + 4
              : style?.alignment === 'right'
                ? lx + 4
                : lineW / 2 + 4;
          targetCtx.fillStyle = '#EF4444';
          targetCtx.fillRect(cursorX, ly - fontSize * 0.36, Math.max(6, fontSize * 0.24), fontSize * 0.72);
        }

        targetCtx.restore();
      });

      if (revealMode === 'lyrics') {
        targetCtx.save();
        targetCtx.shadowBlur = 8;
        targetCtx.shadowColor = style?.wordHighlightColor || '#F472B6';
        targetCtx.fillStyle = 'rgba(255,255,255,0.18)';
        targetCtx.fillRect(-maxW / 2, totalH / 2 + 4, maxW, 3);
        targetCtx.fillStyle = style?.wordHighlightColor || '#F472B6';
        targetCtx.fillRect(-maxW / 2, totalH / 2 + 4, maxW * clipProg, 3);
        targetCtx.restore();
      }

      if (style?.bilingualText) {
        targetCtx.font = `500 ${Math.round(fontSize * 0.56)}px "${fontFamily}", system-ui, sans-serif`;
        targetCtx.fillStyle = style.templateId === 'tpl-lower-thirds' ? '#22D3EE' : '#A5F3FC';
        targetCtx.fillText(style.bilingualText, 0, totalH / 2 - fontSize * 0.35);
      }
    }
    targetCtx.restore();
  };

  // Sliced Text Glitch (#36): 3 opposing horizontal shear bands snapping flush
  const slicedProg = animEval.slicedTextProgress;
  if (slicedProg >= 0 && slicedProg < 0.985) {
    const decay = Math.pow(1 - slicedProg, 1.45);
    const bandOffsets = [
      Math.sin(localTime * 55 + 0.5) * 44 * decay - 22 * decay,
      Math.cos(localTime * 61 + 1.7) * 28 * decay + 18 * decay,
      Math.sin(localTime * 49 + 3.1) * 38 * decay - 16 * decay,
    ];
    const bandTops = [-boxH * 0.58, -boxH * 0.16, boxH * 0.18];
    const bandHeights = [boxH * 0.44, boxH * 0.36, boxH * 0.46];
    for (let bi = 0; bi < 3; bi++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-boxW * 0.9, bandTops[bi], boxW * 1.8, bandHeights[bi]);
      ctx.clip();
      ctx.translate(bandOffsets[bi], 0);
      if (isStaticActive) {
        renderStaticNoiseTextLayer(ctx, renderTextBody, boxW, boxH, localTime, effectiveStaticIntensity);
      } else {
        renderTextBody(ctx);
      }
      ctx.restore();
    }
    // Crisp razor cut lines between slices during peak split
    if (decay > 0.12) {
      ctx.save();
      ctx.fillStyle = `rgba(34, 211, 238, ${(0.75 * decay).toFixed(2)})`;
      ctx.fillRect(-boxW * 0.6, bandTops[1], boxW * 1.2, 1.8);
      ctx.fillStyle = `rgba(236, 72, 153, ${(0.75 * decay).toFixed(2)})`;
      ctx.fillRect(-boxW * 0.6, bandTops[2], boxW * 1.2, 1.8);
      ctx.restore();
    }
  } else if (dissolveAmt > 0.015) {
    // Draw solid base text fading out/in smoothly during very low dissolve amounts
    if (dissolveAmt < 0.24) {
      ctx.save();
      ctx.globalAlpha *= 1 - dissolveAmt / 0.24;
      if (isStaticActive) {
        renderStaticNoiseTextLayer(ctx, renderTextBody, boxW, boxH, localTime, effectiveStaticIntensity);
      } else {
        renderTextBody(ctx);
      }
      ctx.restore();
    }
    const tiles = getOrSamplePixelDissolveTiles(
      text,
      fontDecl,
      fontSize,
      style?.color || '#FFFFFF',
      maxW,
      totalH,
      lineH,
      lines,
      style?.alignment || 'center',
      style?.strokeColor || '#000000',
      style?.strokeWidth ?? 0
    );
    renderPixelDissolveParticles(ctx, tiles, dissolveAmt, maxW, totalH);
  } else if (animEval.splitMode !== 'none') {
    const renderedSplit = renderSplitAnd3DLayer(ctx, animEval, boxW, boxH, (tctx) => {
      if (isStaticActive) {
        renderStaticNoiseTextLayer(tctx, renderTextBody, boxW, boxH, localTime, effectiveStaticIntensity);
      } else {
        renderTextBody(tctx);
      }
    });
    if (!renderedSplit) {
      if (isStaticActive) {
        renderStaticNoiseTextLayer(ctx, renderTextBody, boxW, boxH, localTime, effectiveStaticIntensity);
      } else {
        renderTextBody(ctx);
      }
    }
  } else if (isStaticActive) {
    renderStaticNoiseTextLayer(ctx, renderTextBody, boxW, boxH, localTime, effectiveStaticIntensity);
  } else {
    if (animEval.textTrailAlpha > 0.05) {
      for (let ti = 3; ti >= 1; ti--) {
        ctx.save();
        ctx.globalAlpha *= animEval.textTrailAlpha * (0.38 / ti);
        ctx.translate(-ti * 18, 0);
        renderTextBody(ctx);
        ctx.restore();
      }
    }
    if (animEval.outlineOnlyAmount > 0.15) {
      ctx.save();
      ctx.globalAlpha *= 1 - animEval.outlineOnlyAmount * 0.7;
      renderTextBody(ctx);
      ctx.restore();
    } else {
      renderTextBody(ctx);
    }
  }

  renderAtmosphericAnimOverlays(ctx, animEval, boxW, boxH, localTime);

  // Error Text Animation HUD chrome (brackets, fault badge, interruption bars)
  if (errorInfo && (hasErrorAnim || hasErrorStyle)) {
    renderErrorTextOverlay(
      ctx,
      boxW,
      boxH,
      errorInfo,
      hasErrorAnim ? animEval.errorTextProgress : 0,
      1,
      hasErrorStyle && !hasErrorAnim
    );
  }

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
  } else if (kind === 'warm-bloom') {
    const g = ctx.createRadialGradient(0, -height * 0.1, 10, 0, 0, Math.max(width, height) * 0.62);
    g.addColorStop(0, `rgba(251, 191, 36, ${(0.22 + 0.06 * Math.sin(t * 1.4)).toFixed(3)})`);
    g.addColorStop(0.55, 'rgba(249, 115, 22, 0.09)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-width / 2, -height / 2, width, height);
  } else if (kind === 'soft-vignette') {
    const g = ctx.createRadialGradient(0, 0, Math.min(width, height) * 0.25, 0, 0, Math.max(width, height) * 0.72);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
    ctx.fillStyle = g;
    ctx.fillRect(-width / 2, -height / 2, width, height);
  }
  ctx.restore();
}
