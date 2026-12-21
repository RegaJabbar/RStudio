import React, { useEffect, useRef, useState } from 'react';
import { Copy, Crosshair, Pencil, RotateCw, Trash2, ZoomIn } from 'lucide-react';
import type { Clip, MediaAsset, Project } from '../models/types';
import { getCanvasDimensions, renderProjectFrame } from '../engine/canvasCompositor';
import type { FilterCompareMode, FilterPreset } from '../engine/filterTypes';
import type { EffectPreviewQuality } from '../engine/effectTypes';
import type { EffectCompareMode } from './EffectsStudioSheet';
import {
  getMappedSourceTime,
  getSpeedMultiplierAtProgress,
  hitTestVisualClipAtPoint,
  type VisualHitBox,
} from '../engine/timelineEngine';
import { triggerHapticTick } from '../engine/storage';

interface InteractiveCanvasProps {
  project: Project;
  playhead: number;
  isPlaying: boolean;
  selectedClipId: string | null;
  mediaMap: Map<string, MediaAsset>;
  hapticsEnabled: boolean;
  isFullscreen: boolean;
  onSelectClip: (clipId: string | null) => void;
  onGestureStart?: () => void;
  onUpdateClipTransform: (clipId: string, patch: Partial<Clip['transform']>, recordHistory?: boolean) => void;
  onEditTextClip?: (clipId: string) => void;
  onBumpTextSize?: (clipId: string, delta: number) => void;
  onDuplicateClip?: (clipId: string) => void;
  onDeleteClip?: (clipId: string) => void;
  filterCompareMode?: FilterCompareMode;
  filterCompareSplit?: number;
  onFilterCompareSplitChange?: (split: number) => void;
  customFilterPresets?: FilterPreset[];
  effectCompareMode?: EffectCompareMode;
  effectCompareSplit?: number;
  onEffectCompareSplitChange?: (split: number) => void;
  effectPreviewQuality?: EffectPreviewQuality;
}

export const InteractiveCanvas: React.FC<InteractiveCanvasProps> = ({
  project,
  playhead,
  isPlaying,
  selectedClipId,
  mediaMap,
  hapticsEnabled,
  isFullscreen,
  onSelectClip,
  onGestureStart,
  onUpdateClipTransform,
  onEditTextClip,
  onBumpTextSize,
  onDuplicateClip,
  onDeleteClip,
  filterCompareMode = 'off',
  filterCompareSplit = 0.5,
  onFilterCompareSplitChange,
  customFilterPresets,
  effectCompareMode = 'off',
  effectCompareSplit = 0.5,
  onEffectCompareSplitChange,
  effectPreviewQuality = 'balanced',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaElementsRef = useRef<Map<string, HTMLImageElement | HTMLVideoElement>>(new Map());
  const hitBoxesRef = useRef<Map<string, VisualHitBox>>(new Map());
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastTapRef = useRef<{ clipId: string; ts: number }>({ clipId: '', ts: 0 });

  const pinchStartRef = useRef<{
    clipId: string;
    dist: number;
    angle: number;
    origScale: number;
    origRotation: number;
  } | null>(null);

  const dragStateRef = useRef<{
    clipId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    snappedX: boolean;
    snappedY: boolean;
  } | null>(null);

  const [snapGuides, setSnapGuides] = useState<{ x?: boolean; y?: boolean }>({});
  const dims = getCanvasDimensions(project.aspectRatio);

  // Sync HTMLImageElement / HTMLVideoElement cache for imported media & per-clip video elements
  useEffect(() => {
    const map = mediaElementsRef.current;
    mediaMap.forEach((asset, id) => {
      if (!asset.objectUrl || map.has(id)) return;
      if (asset.kind === 'photo') {
        const img = new Image();
        img.src = asset.objectUrl;
        map.set(id, img);
      } else if (asset.kind === 'video') {
        const vid = document.createElement('video');
        vid.src = asset.objectUrl;
        vid.playsInline = true;
        vid.preload = 'auto';
        map.set(id, vid);
      }
    });

    project.clips.forEach((clip) => {
      if ((clip.type !== 'video' && clip.type !== 'overlay') || !clip.mediaId) return;
      const asset = mediaMap.get(clip.mediaId);
      if (!asset?.objectUrl || asset.kind !== 'video' || map.has(clip.id)) return;
      const vid = document.createElement('video');
      vid.src = asset.objectUrl;
      vid.playsInline = true;
      vid.preload = 'auto';
      map.set(clip.id, vid);
    });
  }, [mediaMap, project.clips]);

  // Sync video element currentTime, speed, and audio volume with playhead
  useEffect(() => {
    project.clips.forEach((clip) => {
      if (clip.type !== 'video' && clip.type !== 'overlay') return;
      if (!clip.mediaId) return;
      const el = mediaElementsRef.current.get(clip.id) ?? mediaElementsRef.current.get(clip.mediaId);
      if (el instanceof HTMLVideoElement) {
        const track = project.tracks.find((t) => t.id === clip.trackId);
        const active =
          !track?.muted && playhead >= clip.startTime && playhead <= clip.startTime + clip.duration;
        if (active) {
          const localTime = playhead - clip.startTime;
          const progress = clip.duration > 0 ? localTime / clip.duration : 0;
          const speedMult = getSpeedMultiplierAtProgress(clip.speed, progress) * (clip.speed.rate || 1);
          const targetRate = Math.max(0.25, Math.min(4, speedMult));
          if (Math.abs(el.playbackRate - targetRate) > 0.05) {
            el.playbackRate = targetRate;
          }
          let envVol = clip.volume;
          if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
            envVol *= Math.max(0, localTime / clip.fadeIn);
          }
          if (clip.fadeOut > 0 && clip.duration - localTime < clip.fadeOut) {
            envVol *= Math.max(0, (clip.duration - localTime) / clip.fadeOut);
          }
          el.muted = clip.muted || Boolean(track?.muted) || envVol <= 0.01;
          el.volume = Math.max(0, Math.min(1, envVol));

          const targetTime = getMappedSourceTime(clip, localTime);
          if (Math.abs(el.currentTime - targetTime) > 0.22) {
            el.currentTime = targetTime;
          }
          if (isPlaying && el.paused) {
            el.play().catch(() => {});
          } else if (!isPlaying && !el.paused) {
            el.pause();
          }
        } else if (!el.paused) {
          el.pause();
        }
      }
    });
  }, [playhead, isPlaying, project.clips, project.tracks]);

  // Render canvas frame whenever state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    hitBoxesRef.current = renderProjectFrame(ctx, dims.width, dims.height, {
      project,
      playhead,
      selectedClipId,
      mediaMap,
      mediaElements: mediaElementsRef.current,
      showSnapGuides: snapGuides,
      filterCompareMode,
      filterCompareSplit,
      customFilterPresets,
      effectCompareMode,
      effectCompareSplit,
      effectPreviewQuality,
    });
  }, [
    project,
    playhead,
    selectedClipId,
    mediaMap,
    dims.width,
    dims.height,
    snapGuides,
    filterCompareMode,
    filterCompareSplit,
    customFilterPresets,
    effectCompareMode,
    effectCompareSplit,
    effectPreviewQuality,
  ]);

  const selectedClip = project.clips.find((c) => c.id === selectedClipId) || null;

  const getPinchMetrics = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return {
      dist: Math.max(10, Math.hypot(dx, dy)),
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch 2-finger pinch-to-zoom & twist-to-rotate
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const targetClip =
        (selectedClip && selectedClip.type !== 'audio' ? selectedClip : null) ||
        hitTestVisualClipAtPoint(project, playhead, 0, 0, hitBoxesRef.current);
      if (targetClip) {
        dragStateRef.current = null;
        onGestureStart?.();
        const m = getPinchMetrics(pts[0], pts[1]);
        pinchStartRef.current = {
          clipId: targetClip.id,
          dist: m.dist,
          angle: m.angle,
          origScale: targetClip.transform.scaleX,
          origRotation: targetClip.transform.rotation,
        };
      }
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    // Layer-accurate hit testing: always picks topmost text/sticker/overlay under finger!
    const hit = hitTestVisualClipAtPoint(project, playhead, nx, ny, hitBoxesRef.current);

    if (!hit) {
      onSelectClip(null);
      return;
    }

    const now = Date.now();
    if (hit.type === 'text' && lastTapRef.current.clipId === hit.id && now - lastTapRef.current.ts < 360) {
      lastTapRef.current = { clipId: '', ts: 0 };
      onSelectClip(hit.id);
      onEditTextClip?.(hit.id);
      return;
    }
    lastTapRef.current = { clipId: hit.id, ts: now };

    onSelectClip(hit.id);
    onGestureStart?.();
    dragStateRef.current = {
      clipId: hit.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: hit.transform.x,
      origY: hit.transform.y,
      moved: false,
      snappedX: false,
      snappedY: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Handle 2-finger pinch/rotate
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const m = getPinchMetrics(pts[0], pts[1]);
      const ratio = m.dist / pinchStartRef.current.dist;
      const nextScale = Math.min(3.5, Math.max(0.25, Number((pinchStartRef.current.origScale * ratio).toFixed(2))));
      let dAngle = m.angle - pinchStartRef.current.angle;
      if (dAngle > 180) dAngle -= 360;
      if (dAngle < -180) dAngle += 360;
      const nextRot = Math.round(pinchStartRef.current.origRotation + dAngle);
      onUpdateClipTransform(
        pinchStartRef.current.clipId,
        { scaleX: nextScale, scaleY: nextScale, rotation: nextRot },
        false
      );
      return;
    }

    const drag = dragStateRef.current;
    if (!drag) return;

    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - drag.startY) / Math.max(1, rect.height);
    if (Math.abs(dx) > 0.004 || Math.abs(dy) > 0.004) {
      drag.moved = true;
    }

    let nextX = Math.max(-0.92, Math.min(0.92, drag.origX + dx));
    let nextY = Math.max(-0.92, Math.min(0.92, drag.origY + dy));

    let guideX = false;
    let guideY = false;

    if (Math.abs(nextX) < 0.025) {
      nextX = 0;
      guideX = true;
      if (!drag.snappedX) {
        triggerHapticTick(hapticsEnabled);
        drag.snappedX = true;
      }
    } else {
      drag.snappedX = false;
    }

    if (Math.abs(nextY) < 0.025) {
      nextY = 0;
      guideY = true;
      if (!drag.snappedY) {
        triggerHapticTick(hapticsEnabled);
        drag.snappedY = true;
      }
    } else {
      drag.snappedY = false;
    }

    setSnapGuides({ x: guideX, y: guideY });
    onUpdateClipTransform(
      drag.clipId,
      {
        x: Number(nextX.toFixed(3)),
        y: Number(nextY.toFixed(3)),
      },
      false
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      dragStateRef.current = null;
      setSnapGuides({});
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!selectedClip || selectedClip.type === 'audio') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    const nextScale = Math.min(3.5, Math.max(0.2, Number((selectedClip.transform.scaleX + delta).toFixed(2))));
    onUpdateClipTransform(selectedClip.id, { scaleX: nextScale, scaleY: nextScale }, true);
  };

  return (
    <div
      className={`relative flex w-full shrink-0 items-center justify-center overflow-hidden bg-zinc-100 dark:bg-[#09090B] ${
        isFullscreen ? 'h-[58dvh]' : 'h-[210px] sm:h-[260px] lg:h-[300px]'
      }`}
    >
      <canvas
        ref={canvasRef}
        data-testid="preview-canvas"
        width={dims.width}
        height={dims.height}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="max-h-full max-w-full cursor-grab touch-none rounded-lg border border-zinc-200/80 shadow-lg active:cursor-grabbing dark:border-zinc-800/80"
        style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
      />

      {/* Before / After Comparison Badge or Split Wipe Divider */}
      {(filterCompareMode === 'before' || effectCompareMode === 'before') && (
        <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-950 shadow">
          Original
        </div>
      )}

      {(filterCompareMode === 'split' || effectCompareMode === 'split') && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="relative h-full max-w-full"
            style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
          >
            <span className="absolute left-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
              Before
            </span>
            <span className="absolute right-2 top-2 rounded bg-cyan-500/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-zinc-950">
              After
            </span>
            <div
              style={{
                left: `${Math.max(5, Math.min(95, (effectCompareMode === 'split' ? effectCompareSplit : filterCompareSplit) * 100))}%`,
              }}
              className="absolute inset-y-0 -ml-px w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)]"
            />
            <input
              type="range"
              aria-label="Before and after split comparison"
              min={0.05}
              max={0.95}
              step={0.01}
              value={effectCompareMode === 'split' ? effectCompareSplit : filterCompareSplit}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (effectCompareMode === 'split') onEffectCompareSplitChange?.(v);
                else onFilterCompareSplitChange?.(v);
              }}
              className="pointer-events-auto absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        </div>
      )}

      {/* Quick Top-Right Layer Actions for Selected Visual Clip */}
      {selectedClip && selectedClip.type !== 'audio' && (
        <div className="absolute right-2 top-2 flex items-center gap-1 rounded-xl border border-zinc-200/80 bg-white/92 px-2 py-1 text-[11px] text-zinc-800 shadow-sm backdrop-blur-md dark:border-zinc-700/80 dark:bg-[#141418]/92 dark:text-zinc-200">
          {selectedClip.type === 'text' && onEditTextClip && (
            <>
              <button
                type="button"
                onClick={() => onEditTextClip(selectedClip.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2 py-1 font-semibold text-white dark:bg-cyan-500 dark:text-zinc-950"
              >
                <Pencil className="h-3 w-3" />
                <span>Edit</span>
              </button>
              {onBumpTextSize && (
                <>
                  <button
                    type="button"
                    aria-label="Decrease text size"
                    onClick={() => onBumpTextSize(selectedClip.id, -4)}
                    className="flex h-7 items-center justify-center rounded-lg px-1.5 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-800"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    aria-label="Increase text size"
                    onClick={() => onBumpTextSize(selectedClip.id, 4)}
                    className="flex h-7 items-center justify-center rounded-lg px-1.5 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-800"
                  >
                    A+
                  </button>
                </>
              )}
            </>
          )}
          <button
            type="button"
            title="Center layer"
            aria-label="Center layer"
            onClick={() => onUpdateClipTransform(selectedClip.id, { x: 0, y: 0 }, true)}
            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
          {onDuplicateClip && (
            <button
              type="button"
              title="Duplicate layer"
              aria-label="Duplicate layer"
              onClick={() => onDuplicateClip(selectedClip.id)}
              className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {onDeleteClip && (
            <button
              type="button"
              title="Delete layer"
              aria-label="Delete layer"
              onClick={() => onDeleteClip(selectedClip.id)}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Quick Gesture Precision Strip for Selected Visual Clip */}
      {selectedClip && selectedClip.type !== 'audio' && (
        <div className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-zinc-200/80 bg-white/92 px-2.5 py-1 text-[11px] text-zinc-800 shadow-sm backdrop-blur-md dark:border-zinc-700/80 dark:bg-[#141418]/92 dark:text-zinc-200">
          <label className="flex items-center gap-1">
            <ZoomIn className="h-3.5 w-3.5 text-cyan-500" />
            <input
              type="range"
              aria-label="Layer Scale"
              min={0.25}
              max={2.5}
              step={0.05}
              value={selectedClip.transform.scaleX}
              onPointerDown={() => onGestureStart?.()}
              onChange={(e) => {
                const s = Number(e.target.value);
                onUpdateClipTransform(selectedClip.id, { scaleX: s, scaleY: s }, false);
              }}
              className="w-14 accent-cyan-500 sm:w-20"
            />
          </label>
          <span className="font-mono text-[10px] tabular-nums">
            {Math.round(selectedClip.transform.scaleX * 100)}%
          </span>
          <span aria-hidden="true" className="text-zinc-400">
            ·
          </span>
          <label className="flex items-center gap-1">
            <RotateCw className="h-3.5 w-3.5 text-violet-500" />
            <input
              type="range"
              aria-label="Layer Rotation"
              min={-180}
              max={180}
              step={1}
              value={selectedClip.transform.rotation}
              onPointerDown={() => onGestureStart?.()}
              onChange={(e) =>
                onUpdateClipTransform(selectedClip.id, { rotation: Number(e.target.value) }, false)
              }
              className="w-14 accent-violet-500 sm:w-20"
            />
          </label>
          <span className="font-mono text-[10px] tabular-nums">
            {Math.round(selectedClip.transform.rotation)}°
          </span>
        </div>
      )}
    </div>
  );
};
