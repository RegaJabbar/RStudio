import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Lock,
  Maximize2,
  Minimize2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Clip, MediaAsset, Project, Track } from '../models/types';
import { triggerHapticTick } from '../engine/storage';
import { playheadTimeToScrollLeft, scrollLeftToPlayheadTime } from '../engine/timelineEngine';
import { TRANSITION_PRESETS } from '../engine/transitionEngine';

interface MultiTrackTimelineProps {
  project: Project;
  playhead: number;
  totalDuration: number;
  isPlaying?: boolean;
  selectedClipId: string | null;
  mediaMap: Map<string, MediaAsset>;
  hapticsEnabled: boolean;
  onScrub: (time: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onGestureStart?: () => void;
  onMoveClip: (clipId: string, newStartTime: number, newTrackId?: string) => void;
  onTrimClip: (clipId: string, newStartTime: number, newDuration: number) => void;
  onToggleTrackMute: (trackId: string) => void;
  onToggleTrackLock: (trackId: string) => void;
  onReorderTrack: (trackId: string, dir: 'up' | 'down') => void;
  onOpenTransition?: (fromClipId: string, toClipId: string) => void;
}

export const MultiTrackTimeline: React.FC<MultiTrackTimelineProps> = ({
  project,
  playhead,
  totalDuration,
  isPlaying = false,
  selectedClipId,
  mediaMap,
  hapticsEnabled,
  onScrub,
  onSelectClip,
  onGestureStart,
  onMoveClip,
  onTrimClip,
  onToggleTrackMute,
  onToggleTrackLock,
  onReorderTrack,
  onOpenTransition,
}) => {
  const [pxPerSec, setPxPerSec] = useState(52);
  const [tallTracks, setTallTracks] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [movingClipId, setMovingClipId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastSnapTickRef = useRef<number>(-1);
  const programmaticScrollRef = useRef(false);
  const lastReportedPlayheadRef = useRef<number>(playhead);
  const prevPxPerSecRef = useRef<number>(pxPerSec);
  const isMousePanningRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const clipLongPressTimerRef = useRef<number | null>(null);

  const sortedTracks = [...project.tracks].sort((a, b) => a.order - b.order);
  const halfW = Math.max(80, Math.floor(viewportWidth / 2));
  const timelineContentWidth = Math.max(180, Math.ceil((totalDuration + 2) * pxPerSec));
  const rowHeightPx = tallTracks ? 56 : 44;

  // Measure scrollable timeline viewport width so the fixed center needle always aligns with 0s at scrollLeft=0
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setViewportWidth(el.clientWidth);
      }
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Keep scrollLeft synced with external playhead updates (playback, keyframe jumps, zoom changes, Fit All)
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const zoomChanged = prevPxPerSecRef.current !== pxPerSec;
    prevPxPerSecRef.current = pxPerSec;

    const cameFromUserScroll =
      !isPlaying && !zoomChanged && Math.abs(playhead - lastReportedPlayheadRef.current) < 0.015;
    if (cameFromUserScroll || isMousePanningRef.current) {
      return;
    }

    const targetLeft = playheadTimeToScrollLeft(playhead, pxPerSec);
    if (zoomChanged || Math.abs(el.scrollLeft - targetLeft) > 0.75) {
      programmaticScrollRef.current = true;
      el.scrollLeft = targetLeft;
      lastReportedPlayheadRef.current = playhead;
      requestAnimationFrame(() => {
        programmaticScrollRef.current = false;
      });
    }
  }, [playhead, pxPerSec, isPlaying]);

  const emitScrubFromScroll = (el: HTMLDivElement) => {
    const nextTime = scrollLeftToPlayheadTime(el.scrollLeft, pxPerSec, totalDuration);
    if (Math.abs(Math.round(nextTime * 5) - lastSnapTickRef.current) >= 1) {
      lastSnapTickRef.current = Math.round(nextTime * 5);
      triggerHapticTick(hapticsEnabled);
    }
    lastReportedPlayheadRef.current = nextTime;
    onScrub(nextTime);
  };

  const handleTimelineScroll = () => {
    if (programmaticScrollRef.current || isPlaying) return;
    const el = scrollRef.current;
    if (!el) return;
    emitScrubFromScroll(el);
  };

  const handleTimelineWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      el.scrollLeft = Math.max(0, el.scrollLeft + e.deltaY);
    }
  };

  const handleFitTimeline = () => {
    const vw = scrollRef.current?.clientWidth || 320;
    const target = Math.max(2, Math.min(120, Math.floor((vw - 32) / Math.max(2, totalDuration))));
    setPxPerSec(target);
  };

  // Mouse drag anywhere on the timeline (ruler, lanes, or clips) moves the video forward/backward under the fixed center pointer
  const handleScrollAreaMousePanStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;

    const startX = e.clientX;
    const startScrollLeft = el.scrollLeft;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        isMousePanningRef.current = true;
        suppressNextClickRef.current = true;
        if (clipLongPressTimerRef.current !== null) {
          window.clearTimeout(clipLongPressTimerRef.current);
          clipLongPressTimerRef.current = null;
        }
      }
      if (moved) {
        el.scrollLeft = Math.max(0, startScrollLeft - dx);
        emitScrubFromScroll(el);
      }
    };

    const onUp = () => {
      isMousePanningRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (moved) {
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 40);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Clicking on the time ruler smoothly centers that timestamp under the fixed center pointer
  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerViewportX = rect.left + halfW;
    const deltaPx = e.clientX - centerViewportX;
    const targetLeft = Math.max(0, Math.min(totalDuration * pxPerSec, el.scrollLeft + deltaPx));
    el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    const clickedTime = scrollLeftToPlayheadTime(targetLeft, pxPerSec, totalDuration);
    lastReportedPlayheadRef.current = clickedTime;
    onScrub(clickedTime);
  };

  // Clip trim handles: immediate edge trim
  const startClipTrim = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: Clip,
    mode: 'trim-left' | 'trim-right',
    trackLocked: boolean
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (trackLocked) return;

    onGestureStart?.();
    const startX = e.clientX;
    const origStart = clip.startTime;
    const origDur = clip.duration;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dxSec = (ev.clientX - startX) / pxPerSec;
      if (mode === 'trim-left') {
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
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Clip body: quick swipe moves the video timeline under the fixed center pointer; holding ~250ms lets you reposition the clip
  const handleClipBodyPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    clip: Clip,
    trackLocked: boolean
  ) => {
    if (trackLocked) return;
    if (clipLongPressTimerRef.current !== null) {
      window.clearTimeout(clipLongPressTimerRef.current);
    }

    const startX = e.clientX;
    const startY = e.clientY;
    const origStart = clip.startTime;
    let activatedMove = false;

    const clearHold = () => {
      if (clipLongPressTimerRef.current !== null) {
        window.clearTimeout(clipLongPressTimerRef.current);
        clipLongPressTimerRef.current = null;
      }
    };

    clipLongPressTimerRef.current = window.setTimeout(() => {
      activatedMove = true;
      isMousePanningRef.current = false;
      suppressNextClickRef.current = true;
      setMovingClipId(clip.id);
      onSelectClip(clip.id);
      onGestureStart?.();
      triggerHapticTick(true);
    }, 260);

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!activatedMove) {
        if (dist > 6) {
          // User swiped to scroll the video timeline — cancel clip hold cleanly
          clearHold();
        }
        return;
      }

      const dxSec = (ev.clientX - startX) / pxPerSec;
      let nextStart = Math.max(0, origStart + dxSec);
      if (Math.abs(nextStart - playhead) < 0.14) {
        nextStart = playhead;
        triggerHapticTick(hapticsEnabled);
      } else if (nextStart < 0.1) {
        nextStart = 0;
      }
      const dyRows = Math.round((ev.clientY - startY) / rowHeightPx);
      let nextTrackId = clip.trackId;
      if (dyRows !== 0) {
        const curIdx = sortedTracks.findIndex((t) => t.id === clip.trackId);
        const candidate = sortedTracks[curIdx + dyRows];
        if (candidate && isClipCompatibleWithTrack(clip.type, candidate.type)) {
          nextTrackId = candidate.id;
        }
      }
      onMoveClip(clip.id, nextStart, nextTrackId);
    };

    const onUp = () => {
      clearHold();
      setMovingClipId(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (activatedMove) {
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 40);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // Adaptive tick stride so full-length 30-60 min videos render crisp non-overlapping ruler marks fast
  const tickStepSec =
    pxPerSec >= 60 ? 1 : pxPerSec >= 30 ? 2 : pxPerSec >= 14 ? 5 : pxPerSec >= 6 ? 15 : 30;
  const maxSec = Math.ceil(totalDuration + 2);
  const secMarks: number[] = [];
  for (let s = 0; s <= maxSec; s += tickStepSec) {
    secMarks.push(s);
  }

  return (
    <div className="flex min-h-[110px] flex-1 flex-col overflow-hidden border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-[#0D0D11]">
      {/* Timeline Zoom & Track Height Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-2.5 py-1 text-xs dark:border-zinc-800">
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-zinc-600 dark:text-zinc-400">
            {project.tracks.length} Tracks · {project.clips.length} Clips
          </span>
          <button
            type="button"
            onClick={() => setTallTracks((v) => !v)}
            aria-label={tallTracks ? 'Compact track height' : 'Expand track height'}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#141418] dark:text-zinc-300"
          >
            {tallTracks ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span>{tallTracks ? 'Compact' : 'Tall'}</span>
          </button>
          <button
            type="button"
            onClick={handleFitTimeline}
            aria-label="Fit entire timeline"
            className="inline-flex items-center rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-cyan-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#141418] dark:text-cyan-400"
          >
            Fit All
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out timeline"
            onClick={() => setPxPerSec((z) => Math.max(2, z - 8))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            aria-label="Timeline Zoom Scale"
            min={2}
            max={160}
            value={pxPerSec}
            onChange={(e) => setPxPerSec(Number(e.target.value))}
            className="w-16 accent-cyan-500 sm:w-24"
          />
          <button
            type="button"
            aria-label="Zoom in timeline"
            onClick={() => setPxPerSec((z) => Math.min(160, z + 8))}
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Compact Mobile Track Headers + CapCut Fixed-Center Scrollable Lanes */}
      <div className="flex flex-1 overflow-y-auto overflow-x-hidden">
        {/* Left Track Headers (compact 68px on phones for maximum timeline room, 144px on desktop) */}
        <div className="w-[68px] shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#141418] sm:w-36">
          <div className="flex h-7 items-center border-b border-zinc-200 px-1.5 text-[9px] font-semibold text-zinc-400 dark:border-zinc-800 sm:px-2 sm:text-[10px]">
            TRACKS
          </div>
          {sortedTracks.map((tr, idx) => (
            <div
              key={tr.id}
              style={{ height: `${rowHeightPx}px` }}
              className="flex flex-col justify-center border-b border-zinc-200/70 px-1 dark:border-zinc-800/70 sm:flex-row sm:items-center sm:justify-between sm:px-1.5"
            >
              <span className="truncate text-[10px] font-semibold text-zinc-800 dark:text-zinc-200 sm:text-[11px]">
                <span className="sm:hidden">{getShortTrackLabel(tr.type)}</span>
                <span className="hidden sm:inline">{tr.label}</span>
              </span>
              <div className="mt-0.5 flex items-center gap-0.5 sm:mt-0">
                <button
                  type="button"
                  aria-label={`Move ${tr.label} up`}
                  disabled={idx === 0}
                  onClick={() => onReorderTrack(tr.id, 'up')}
                  className="hidden p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30 dark:hover:text-zinc-100 sm:inline-flex"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${tr.label} down`}
                  disabled={idx === sortedTracks.length - 1}
                  onClick={() => onReorderTrack(tr.id, 'down')}
                  className="hidden p-0.5 text-zinc-400 hover:text-zinc-900 disabled:opacity-30 dark:hover:text-zinc-100 sm:inline-flex"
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

        {/* Right Timeline Wrapper with Fixed Center Pointer + Scrollable Tracks */}
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div
            ref={scrollRef}
            data-testid="timeline-scroll"
            onScroll={handleTimelineScroll}
            onWheel={handleTimelineWheel}
            onPointerDown={handleScrollAreaMousePanStart}
            onClick={() => {
              if (!suppressNextClickRef.current) onSelectClip(null);
            }}
            className="h-full w-full cursor-grab overflow-x-auto overflow-y-hidden select-none touch-pan-x active:cursor-grabbing"
          >
            <div
              style={{
                width: `${timelineContentWidth + halfW * 2}px`,
                paddingLeft: `${halfW}px`,
                paddingRight: `${halfW}px`,
              }}
              className="relative min-h-full"
            >
              <div style={{ width: `${timelineContentWidth}px` }} className="relative min-h-full">
                {/* Time Ruler */}
                <div
                  data-testid="timeline-ruler"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRulerClick(e);
                  }}
                  className="relative h-7 cursor-pointer border-b border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-[#141418]"
                >
                  {secMarks.map((sec) => (
                    <div
                      key={sec}
                      style={{ left: `${sec * pxPerSec}px` }}
                      className={`absolute top-2 bottom-0 flex flex-col justify-end border-l border-zinc-300 pb-0.5 font-mono text-[10px] leading-none text-zinc-500 tabular-nums dark:border-zinc-700 ${
                        sec === 0 ? 'pl-2' : 'pl-1'
                      }`}
                    >
                      <span>
                        {sec >= 60 ? `${Math.floor(sec / 60)}m${sec % 60 ? `${sec % 60}s` : ''}` : `${sec}s`}
                      </span>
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
                      style={{ height: `${rowHeightPx}px` }}
                      className="relative border-b border-zinc-200/70 bg-zinc-50/40 dark:border-zinc-800/70 dark:bg-[#09090B]/60"
                    >
                      {laneClips.map((clip) => {
                        const isSelected = clip.id === selectedClipId;
                        const isMoving = clip.id === movingClipId;
                        const leftPx = clip.startTime * pxPerSec;
                        const widthPx = Math.max(36, clip.duration * pxPerSec);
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
                              if (!suppressNextClickRef.current) {
                                onSelectClip(clip.id);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.stopPropagation();
                                onSelectClip(clip.id);
                              }
                            }}
                            onPointerDown={(e) => handleClipBodyPointerDown(e, clip, tr.locked)}
                            style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                            className={`group absolute top-1 bottom-1 flex touch-pan-x items-center overflow-hidden rounded-lg border text-left transition-shadow ${colorClass} ${
                              isMoving
                                ? 'z-30 scale-[1.02] cursor-grabbing ring-2 ring-amber-400 shadow-xl'
                                : isSelected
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
                              <div className="pointer-events-none absolute inset-0 flex items-end gap-[2px] px-2 py-1 opacity-70">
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

                            {/* Wider Touch Left Trim Handle */}
                            <div
                              onPointerDown={(e) => startClipTrim(e, clip, 'trim-left', tr.locked)}
                              className="z-20 flex h-full w-3.5 shrink-0 touch-none cursor-ew-resize items-center justify-center bg-black/35 hover:bg-cyan-400"
                              title="Trim start"
                            >
                              <span className="h-4 w-[2px] rounded-full bg-white/75" />
                            </div>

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

                            {/* Wider Touch Right Trim Handle */}
                            <div
                              onPointerDown={(e) => startClipTrim(e, clip, 'trim-right', tr.locked)}
                              className="z-20 flex h-full w-3.5 shrink-0 touch-none cursor-ew-resize items-center justify-center bg-black/35 hover:bg-cyan-400"
                              title="Trim end"
                            >
                              <span className="h-4 w-[2px] rounded-full bg-white/75" />
                            </div>
                          </div>
                        );
                      })}

                      {/* Clip-to-Clip Transition Junction Badges on Video / Overlay Tracks */}
                      {(tr.type === 'video' || tr.type === 'overlay') &&
                        onOpenTransition &&
                        (() => {
                          const sorted = [...laneClips].sort(
                            (a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id)
                          );
                          const junctions: React.ReactNode[] = [];
                          for (let i = 0; i < sorted.length - 1; i++) {
                            const a = sorted[i];
                            const b = sorted[i + 1];
                            const aEnd = a.startTime + a.duration;
                            const gap = b.startTime - aEnd;
                            if (gap > 0.25) continue;

                            const hasTransition = Boolean(b.transitionIn) || gap < -0.02;
                            const overlapStart = Math.min(aEnd, b.startTime);
                            const overlapEnd = Math.max(aEnd, b.startTime);
                            const centerTime = (overlapStart + overlapEnd) / 2;
                            const presetName = b.transitionIn
                              ? TRANSITION_PRESETS.find((p) => p.id === b.transitionIn?.presetId)?.name ||
                                b.transitionIn.presetId
                              : 'Add transition';

                            junctions.push(
                              <React.Fragment key={`${a.id}_${b.id}`}>
                                {b.transitionIn && overlapEnd > overlapStart && (
                                  <div
                                    style={{
                                      left: `${overlapStart * pxPerSec}px`,
                                      width: `${Math.max(4, (overlapEnd - overlapStart) * pxPerSec)}px`,
                                    }}
                                    className="pointer-events-none absolute top-1 bottom-1 z-[25] border-x border-cyan-300/70 rounded bg-gradient-to-r from-cyan-400/35 via-violet-500/45 to-cyan-400/35"
                                  />
                                )}
                                <button
                                  type="button"
                                  aria-label={
                                    b.transitionIn
                                      ? `Edit transition ${presetName} between ${a.name} and ${b.name}`
                                      : `Add transition between ${a.name} and ${b.name}`
                                  }
                                  title={presetName}
                                  onPointerDown={(e) => e.stopPropagation()}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenTransition(a.id, b.id);
                                  }}
                                  style={{ left: `${centerTime * pxPerSec}px` }}
                                  className={`absolute top-1/2 z-30 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border shadow-md transition-transform hover:scale-110 ${
                                    hasTransition
                                      ? 'border-cyan-300 bg-gradient-to-br from-cyan-500 to-violet-600 text-white'
                                      : 'border-zinc-300 bg-white/95 text-zinc-800 hover:border-cyan-400 dark:border-zinc-600 dark:bg-[#1C1C22] dark:text-zinc-100'
                                  }`}
                                >
                                  <ArrowLeftRight className="h-3 w-3" />
                                </button>
                              </React.Fragment>
                            );
                          }
                          return junctions;
                        })()}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CapCut-Style Fixed Center Playhead Pointer */}
          <div
            data-testid="center-playhead"
            style={{ left: `${halfW}px` }}
            className="pointer-events-none absolute top-0 bottom-0 z-30 w-[2px] -translate-x-1/2 bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
          >
            <div className="h-2.5 w-2.5 -translate-x-[4px] rotate-45 rounded-[2px] bg-cyan-400" />
          </div>
        </div>
      </div>
    </div>
  );
};

function getShortTrackLabel(type: Track['type']): string {
  switch (type) {
    case 'effect':
      return 'FX';
    case 'sticker':
      return 'Sticker';
    case 'text':
      return 'Text';
    case 'overlay':
      return 'PiP';
    case 'video':
      return 'Video';
    case 'audio':
      return 'Audio';
  }
}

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
