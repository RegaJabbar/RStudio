import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Lock,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Clip, MediaAsset, Project, Track } from '../models/types';
import { triggerHapticTick } from '../engine/storage';

interface MultiTrackTimelineProps {
  project: Project;
  playhead: number;
  totalDuration: number;
  selectedClipId: string | null;
  mediaMap: Map<string, MediaAsset>;
  hapticsEnabled: boolean;
  onScrub: (time: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onMoveClip: (clipId: string, newStartTime: number, newTrackId?: string) => void;
  onTrimClip: (clipId: string, newStartTime: number, newDuration: number) => void;
  onToggleTrackMute: (trackId: string) => void;
  onToggleTrackLock: (trackId: string) => void;
  onReorderTrack: (trackId: string, dir: 'up' | 'down') => void;
}

export const MultiTrackTimeline: React.FC<MultiTrackTimelineProps> = ({
  project,
  playhead,
  totalDuration,
  selectedClipId,
  mediaMap,
  hapticsEnabled,
  onScrub,
  onSelectClip,
  onMoveClip,
  onTrimClip,
  onToggleTrackMute,
  onToggleTrackLock,
  onReorderTrack,
}) => {
  const [pxPerSec, setPxPerSec] = useState(56);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastSnapTickRef = useRef<number>(-1);

  const sortedTracks = [...project.tracks].sort((a, b) => a.order - b.order);
  const timelineWidth = Math.max(480, Math.ceil((totalDuration + 4) * pxPerSec));

  const scrubFromClientX = (clientX: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left + el.scrollLeft;
    const rawTime = Math.max(0, Math.min(totalDuration + 2, x / pxPerSec));

    // Snap gently to frame or beat markers
    const frameStep = 1 / project.fps;
    const snapped = Math.round(rawTime / frameStep) * frameStep;
    if (Math.abs(Math.round(snapped * 10) - lastSnapTickRef.current) >= 1) {
      lastSnapTickRef.current = Math.round(snapped * 10);
      triggerHapticTick(hapticsEnabled);
    }
    onScrub(Number(snapped.toFixed(2)));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0) return;
    scrubFromClientX(e.clientX);
  };

  // Clip drag & trim
  const startClipDrag = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: Clip,
    mode: 'move' | 'trim-left' | 'trim-right',
    trackLocked: boolean
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (trackLocked) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = clip.startTime;
    const origDur = clip.duration;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dxSec = (ev.clientX - startX) / pxPerSec;
      if (mode === 'move') {
        let nextStart = Math.max(0, origStart + dxSec);
        // Magnetic snap to playhead or 0
        if (Math.abs(nextStart - playhead) < 0.14) {
          nextStart = playhead;
          triggerHapticTick(hapticsEnabled);
        } else if (nextStart < 0.1) {
          nextStart = 0;
        }
        const dyRows = Math.round((ev.clientY - startY) / 48);
        let nextTrackId = clip.trackId;
        if (dyRows !== 0) {
          const curIdx = sortedTracks.findIndex((t) => t.id === clip.trackId);
          const candidate = sortedTracks[curIdx + dyRows];
          if (candidate && isClipCompatibleWithTrack(clip.type, candidate.type)) {
            nextTrackId = candidate.id;
          }
        }
        onMoveClip(clip.id, nextStart, nextTrackId);
      } else if (mode === 'trim-left') {
        const clampedDx = Math.min(origDur - 0.3, Math.max(-origStart, dxSec));
        onTrimClip(clip.id, origStart + clampedDx, origDur - clampedDx);
      } else {
        const nextDur = Math.max(0.3, origDur + dxSec);
        onTrimClip(clip.id, origStart, nextDur);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const secMarks = Array.from({ length: Math.ceil(totalDuration + 4) + 1 }, (_, i) => i);

  return (
    <div className="flex flex-1 flex-col overflow-hidden border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#0D0D11]">
      {/* Timeline Zoom & Track Controls Bar */}
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1.5 text-xs dark:border-zinc-800">
        <span className="font-medium text-zinc-600 dark:text-zinc-400">
          {project.tracks.length} Tracks · {project.clips.length} Clips
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Zoom out timeline"
            onClick={() => setPxPerSec((z) => Math.max(24, z - 12))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            aria-label="Timeline Zoom Scale"
            min={24}
            max={140}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
            className="w-20 accent-cyan-500"
          />
          <button
            type="button"
            aria-label="Zoom in timeline"
            onClick={() => setPxPerSec((z) => Math.min(140, z + 12))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Track Headers (Left) + Scrollable Lanes (Right) */}
      <div className="flex flex-1 overflow-y-auto overflow-x-hidden">
        {/* Left Track Headers */}
        <div className="w-24 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418] sm:w-36">
          <div className="h-6 border-b border-zinc-200 px-2 text-[10px] font-medium leading-6 text-zinc-400 dark:border-zinc-800">
            TRACKS
          </div>
          {sortedTracks.map((tr, idx) => (
            <div
              key={tr.id}
              className="flex h-12 flex-col justify-center border-b border-zinc-200/70 px-1.5 dark:border-zinc-800/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="truncate text-[10px] font-semibold text-zinc-800 dark:text-zinc-200 sm:text-[11px]">
                {tr.label}
              </span>
              <div className="flex items-center gap-1 sm:gap-0.5">
                <button
                  type="button"
                  aria-label={`Move ${tr.label} up`}
                  disabled={idx === 0}
                  onClick={() => onReorderTrack(tr.id, 'up')}
                  className="p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30 dark:hover:text-zinc-100"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${tr.label} down`}
                  disabled={idx === sortedTracks.length - 1}
                  onClick={() => onReorderTrack(tr.id, 'down')}
                  className="p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30 dark:hover:text-zinc-100"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`${tr.muted ? 'Unmute' : 'Mute'} ${tr.label}`}
                  onClick={() => onToggleTrackMute(tr.id)}
                  className={`p-0.5 ${tr.muted ? 'text-rose-500' : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}
                >
                  {tr.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  aria-label={`${tr.locked ? 'Unlock' : 'Lock'} ${tr.label}`}
                  onClick={() => onToggleTrackLock(tr.id)}
                  className={`p-0.5 ${tr.locked ? 'text-amber-500' : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}
                >
                  {tr.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right Scrollable Timeline Area */}
        <div
          ref={scrollRef}
          className="relative flex-1 overflow-x-auto overflow-y-hidden select-none"
          onClick={() => onSelectClip(null)}
        >
          <div style={{ width: `${timelineWidth}px` }} className="relative min-h-full">
            {/* Time Ruler */}
            <div
              data-testid="timeline-ruler"
              onPointerDown={handleRulerPointerDown}
              onPointerMove={handleRulerPointerMove}
              className="relative h-6 cursor-ew-resize border-b border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-[#141418]"
            >
              {secMarks.map((sec) => (
                <div
                  key={sec}
                  style={{ left: `${sec * pxPerSec}px` }}
                  className="absolute top-0 flex h-full flex-col justify-between border-l border-zinc-300 pl-1 font-mono text-[10px] text-zinc-500 tabular-nums dark:border-zinc-700"
                >
                  <span>{sec}s</span>
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            {sortedTracks.map((tr) => {
              const laneClips = project.clips.filter((c) => c.trackId === tr.id);
              return (
                <div
                  key={tr.id}
                  data-testid={`track-lane-${tr.type}`}
                  className="relative h-12 border-b border-zinc-200/70 bg-zinc-50/40 dark:border-zinc-800/70 dark:bg-[#09090B]/60"
                >
                  {laneClips.map((clip) => {
                    const isSelected = clip.id === selectedClipId;
                    const leftPx = clip.startTime * pxPerSec;
                    const widthPx = Math.max(26, clip.duration * pxPerSec);
                    const asset = clip.mediaId ? mediaMap.get(clip.mediaId) : undefined;
                    const colorClass = getClipBadgeStyle(clip.type);

                    return (
                      <div
                        key={clip.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Select clip ${clip.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectClip(clip.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            onSelectClip(clip.id);
                          }
                        }}
                        onPointerDown={(e) => startClipDrag(e, clip, 'move', tr.locked)}
                        style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                        className={`group absolute top-1 bottom-1 flex cursor-grab items-center overflow-hidden rounded-lg border text-left transition-shadow active:cursor-grabbing ${colorClass} ${
                          isSelected
                            ? 'z-20 ring-2 ring-cyan-400 shadow-md'
                            : 'z-10 hover:brightness-110'
                        }`}
                      >
                        {/* Thumbnail strip for video/photo/overlay */}
                        {asset && asset.thumbnails.length > 0 && (
                          <div className="pointer-events-none absolute inset-0 flex opacity-45">
                            {asset.thumbnails.map((thumb, ti) => (
                              <img
                                key={ti}
                                src={thumb}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="h-full flex-1 object-cover"
                              />
                            ))}
                          </div>
                        )}

                        {/* Audio Waveform + Beat Sync Markers */}
                        {clip.type === 'audio' && (
                          <div className="pointer-events-none absolute inset-0 flex items-end gap-[2px] px-1.5 py-1 opacity-70">
                            {(asset?.waveform || Array.from({ length: 24 }, (_, i) => 0.3 + 0.6 * Math.abs(Math.sin(i * 0.6)))).map(
                              (amp, wi) => (
                                <div
                                  key={wi}
                                  style={{ height: `${Math.max(15, amp * 85)}%` }}
                                  className="flex-1 rounded-full bg-emerald-400/80"
                                />
                              )
                            )}
                            {clip.beatMarkers?.map((bm, bi) => (
                              <div
                                key={bi}
                                title={`Beat ${bm}s`}
                                style={{ left: `${(bm / Math.max(0.1, clip.duration)) * 100}%` }}
                                className="absolute top-0.5 h-2 w-2 -translate-x-1/2 rotate-45 bg-amber-300"
                              />
                            ))}
                          </div>
                        )}

                        {/* Left Trim Handle */}
                        <div
                          onPointerDown={(e) => startClipDrag(e, clip, 'trim-left', tr.locked)}
                          className="z-20 h-full w-2.5 shrink-0 cursor-ew-resize bg-black/30 hover:bg-cyan-400"
                          title="Trim start"
                        />

                        {/* Clip Label */}
                        <div className="relative z-10 flex min-w-0 flex-1 items-center gap-1 px-1.5">
                          <span className="truncate text-[11px] font-semibold text-white drop-shadow">
                            {clip.textContent || clip.name}
                          </span>
                        </div>

                        {/* Keyframe Diamonds */}
                        {clip.keyframes.map((kf) => (
                          <span
                            key={kf.id}
                            style={{ left: `${Math.min(95, (kf.timeOffset / Math.max(0.1, clip.duration)) * 100)}%` }}
                            className="pointer-events-none absolute bottom-0.5 z-20 h-2 w-2 -translate-x-1/2 rotate-45 bg-amber-400"
                          />
                        ))}

                        {/* Right Trim Handle */}
                        <div
                          onPointerDown={(e) => startClipDrag(e, clip, 'trim-right', tr.locked)}
                          className="z-20 h-full w-2.5 shrink-0 cursor-ew-resize bg-black/30 hover:bg-cyan-400"
                          title="Trim end"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Magnetic Playhead Needle */}
            <div
              style={{ left: `${playhead * pxPerSec}px` }}
              className="pointer-events-none absolute top-0 bottom-0 z-30 w-[2px] bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
            >
              <div className="h-3 w-3 -translate-x-[5px] rotate-45 rounded-xs bg-cyan-400" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function isClipCompatibleWithTrack(clipType: Clip['type'], trackType: Track['type']): boolean {
  if (clipType === 'audio') return trackType === 'audio';
  if (clipType === 'text') return trackType === 'text';
  if (clipType === 'sticker') return trackType === 'sticker';
  if (clipType === 'effect') return trackType === 'effect';
  return trackType === 'video' || trackType === 'overlay';
}

function getClipBadgeStyle(type: Clip['type']): string {
  switch (type) {
    case 'video':
    case 'photo':
      return 'border-cyan-500/60 bg-cyan-950/90';
    case 'overlay':
      return 'border-sky-400/60 bg-sky-900/90';
    case 'text':
      return 'border-violet-400/60 bg-violet-900/90';
    case 'sticker':
      return 'border-amber-400/60 bg-amber-900/90';
    case 'effect':
      return 'border-fuchsia-400/60 bg-fuchsia-900/90';
    case 'audio':
      return 'border-emerald-500/60 bg-emerald-950/90';
  }
}
