import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, ZoomIn } from 'lucide-react';
import type { Clip, MediaAsset, Project } from '../models/types';
import { getCanvasDimensions, renderProjectFrame } from '../engine/canvasCompositor';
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
  onUpdateClipTransform: (clipId: string, patch: Partial<Clip['transform']>) => void;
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
  onUpdateClipTransform,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaElementsRef = useRef<Map<string, HTMLImageElement | HTMLVideoElement>>(new Map());
  const dragStateRef = useRef<{
    clipId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    snappedX: boolean;
    snappedY: boolean;
  } | null>(null);

  const [snapGuides, setSnapGuides] = useState<{ x?: boolean; y?: boolean }>({});
  const dims = getCanvasDimensions(project.aspectRatio);

  // Sync HTMLImageElement / HTMLVideoElement cache for imported media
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
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        map.set(id, vid);
      }
    });
  }, [mediaMap]);

  // Sync video element currentTime with playhead
  useEffect(() => {
    project.clips.forEach((clip) => {
      if (clip.type !== 'video' && clip.type !== 'overlay') return;
      if (!clip.mediaId) return;
      const el = mediaElementsRef.current.get(clip.mediaId);
      if (el instanceof HTMLVideoElement) {
        const active = playhead >= clip.startTime && playhead <= clip.startTime + clip.duration;
        if (active) {
          const targetTime = Math.max(0, clip.inPoint + (playhead - clip.startTime) * clip.speed.rate);
          if (Math.abs(el.currentTime - targetTime) > 0.16) {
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
  }, [playhead, isPlaying, project.clips]);

  // Render canvas frame whenever state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderProjectFrame(ctx, dims.width, dims.height, {
      project,
      playhead,
      selectedClipId,
      mediaMap,
      mediaElements: mediaElementsRef.current,
      showSnapGuides: snapGuides,
    });
  }, [project, playhead, selectedClipId, mediaMap, dims.width, dims.height, snapGuides]);

  const selectedClip = project.clips.find((c) => c.id === selectedClipId) || null;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    // Pick topmost active visual clip near tap, or keep selected if visual
    const activeVisual = project.clips
      .filter((c) => c.type !== 'audio' && playhead >= c.startTime && playhead <= c.startTime + c.duration)
      .reverse();

    let hit = activeVisual.find((c) => c.id === selectedClipId);
    if (!hit) {
      hit =
        activeVisual.find(
          (c) => Math.abs(c.transform.x - nx) < 0.25 && Math.abs(c.transform.y - ny) < 0.25
        ) || activeVisual[0];
    }

    if (!hit) {
      onSelectClip(null);
      return;
    }

    onSelectClip(hit.id);
    canvas.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      clipId: hit.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: hit.transform.x,
      origY: hit.transform.y,
      snappedX: false,
      snappedY: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    const canvas = canvasRef.current;
    if (!drag || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / rect.width;
    const dy = (e.clientY - drag.startY) / rect.height;

    let nextX = drag.origX + dx;
    let nextY = drag.origY + dy;

    let guideX = false;
    let guideY = false;

    if (Math.abs(nextX) < 0.03) {
      nextX = 0;
      guideX = true;
      if (!drag.snappedX) {
        triggerHapticTick(hapticsEnabled);
        drag.snappedX = true;
      }
    } else {
      drag.snappedX = false;
    }

    if (Math.abs(nextY) < 0.03) {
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
    onUpdateClipTransform(drag.clipId, {
      x: Number(nextX.toFixed(3)),
      y: Number(nextY.toFixed(3)),
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setSnapGuides({});
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!selectedClip || selectedClip.type === 'audio') return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    const nextScale = Math.min(3, Math.max(0.2, Number((selectedClip.transform.scaleX + delta).toFixed(2))));
    onUpdateClipTransform(selectedClip.id, { scaleX: nextScale, scaleY: nextScale });
  };

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden bg-zinc-100 dark:bg-[#09090B] ${
        isFullscreen ? 'h-[62vh]' : 'h-[230px] sm:h-[280px] lg:h-[310px]'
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

      {/* Quick Gesture Precision Strip for Selected Visual Clip */}
      {selectedClip && selectedClip.type !== 'audio' && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-zinc-200/80 bg-white/90 px-3 py-1.5 text-[11px] text-zinc-800 backdrop-blur-md dark:border-zinc-700/80 dark:bg-[#141418]/90 dark:text-zinc-200">
          <label className="flex items-center gap-1.5">
            <ZoomIn className="h-3.5 w-3.5 text-cyan-500" />
            <input
              type="range"
              aria-label="Layer Scale"
              min={0.25}
              max={2.5}
              step={0.05}
              value={selectedClip.transform.scaleX}
              onChange={(e) => {
                const s = Number(e.target.value);
                onUpdateClipTransform(selectedClip.id, { scaleX: s, scaleY: s });
              }}
              className="w-16 accent-cyan-500"
            />
          </label>
          <span className="font-mono text-[10px] tabular-nums">
            {Math.round(selectedClip.transform.scaleX * 100)}%
          </span>
          <span aria-hidden="true" className="text-zinc-400">
            ·
          </span>
          <label className="flex items-center gap-1.5">
            <RotateCw className="h-3.5 w-3.5 text-violet-500" />
            <input
              type="range"
              aria-label="Layer Rotation"
              min={-180}
              max={180}
              step={1}
              value={selectedClip.transform.rotation}
              onChange={(e) =>
                onUpdateClipTransform(selectedClip.id, { rotation: Number(e.target.value) })
              }
              className="w-16 accent-violet-500"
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
