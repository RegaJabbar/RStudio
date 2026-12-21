import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  Blend,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crop,
  Diamond,
  Droplets,
  Film,
  Gauge,
  Grid,
  ImagePlus,
  Languages,
  Layers,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  Scissors,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  Undo2,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import type {
  AspectRatio,
  Clip,
  CustomFontAsset,
  CustomTextPreset,
  FpsOption,
  MediaAsset,
  Project,
  ResolutionPreset,
} from '../models/types';
import type { TranslationDict } from '../i18n/translations';
import {
  calculateProjectDuration,
  createDefaultClip,
  deleteClip,
  duplicateClip,
  findAdjacentKeyframeTime,
  formatTimecode,
  moveClip,
  reorderTrackOrder,
  splitClipAtTime,
  toggleTransformKeyframeBundle,
  trimClipEdges,
} from '../engine/timelineEngine';
import { extractVideoThumbnailsAsync, importDeviceMediaFile } from '../engine/mediaImport';
import { ASPECT_RATIO_PRESETS } from '../engine/canvasCompositor';
import { storeMediaAsset } from '../engine/storage';
import { InteractiveCanvas } from './InteractiveCanvas';
import { MultiTrackTimeline } from './MultiTrackTimeline';
import { TextStudioSheet } from './TextStudioSheet';
import { AutoTranslateSheet } from './AutoTranslateSheet';
import { AnimationStudioSheet } from './AnimationStudioSheet';
import { TextToAiSheet } from './TextToAiSheet';
import { ClipInspectorSheets, type ActivePanelKind } from './ClipInspectorSheets';
import type { FilterCompareMode, FilterPreset } from '../engine/filterTypes';
import type { EffectPreviewQuality } from '../engine/effectTypes';
import { loadEffectPreviewQuality } from '../engine/effectStorage';
import type { EffectCompareMode } from './EffectsStudioSheet';
import { TransitionStudioSheet } from './TransitionStudioSheet';
import { ExportModal } from './ExportModal';
import { createDefaultTextStyle } from '../engine/timelineEngine';

interface EditorWorkspaceProps {
  project: Project;
  t: TranslationDict;
  mediaMap: Map<string, MediaAsset>;
  hapticsEnabled: boolean;
  customFonts: CustomFontAsset[];
  customPresets: CustomTextPreset[];
  onSaveProject: (project: Project) => void;
  onExitToProjects: () => void;
  onAddMediaAssets: (assets: MediaAsset[]) => void;
  onUpdateMediaAsset?: (assetId: string, patch: Partial<MediaAsset>) => void;
  onAddCustomFont: (font: CustomFontAsset) => void;
  onDeleteCustomFont: (fontId: string) => void;
  onSaveTextPreset: (preset: CustomTextPreset) => void;
}

type StudioSheet =
  | { kind: 'none' }
  | { kind: 'text' }
  | { kind: 'autoTranslate' }
  | { kind: 'animation' }
  | { kind: 'transitions'; fromClipId?: string; toClipId?: string }
  | { kind: 'textToAi'; initialText?: string }
  | { kind: 'inspector'; panel: ActivePanelKind };

export const EditorWorkspace: React.FC<EditorWorkspaceProps> = ({
  project,
  t,
  mediaMap,
  hapticsEnabled,
  customFonts,
  customPresets,
  onSaveProject,
  onExitToProjects,
  onAddMediaAssets,
  onUpdateMediaAsset,
  onAddCustomFont,
  onDeleteCustomFont,
  onSaveTextPreset,
}) => {
  const [past, setPast] = useState<Project[]>([]);
  const [future, setFuture] = useState<Project[]>([]);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activeSheet, setActiveSheet] = useState<StudioSheet>({ kind: 'none' });
  const [showExport, setShowExport] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [filterCompareMode, setFilterCompareMode] = useState<FilterCompareMode>('off');
  const [filterCompareSplit, setFilterCompareSplit] = useState<number>(0.5);
  const [customFilterPresets, setCustomFilterPresets] = useState<FilterPreset[]>([]);
  const [effectCompareMode, setEffectCompareMode] = useState<EffectCompareMode>('off');
  const [effectCompareSplit, setEffectCompareSplit] = useState<number>(0.5);
  const [effectPreviewQuality, setEffectPreviewQuality] = useState<EffectPreviewQuality>(() => loadEffectPreviewQuality());

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importTargetRef = useRef<'video' | 'overlay' | 'audio'>('video');
  const audioPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const projectRef = useRef(project);
  projectRef.current = project;

  const totalDuration = useMemo(() => calculateProjectDuration(project.clips), [project.clips]);
  const selectedClip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) || null,
    [project.clips, selectedClipId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    if (!(activeSheet.kind === 'inspector' && activeSheet.panel === 'filters')) {
      setFilterCompareMode('off');
    }
    if (!(activeSheet.kind === 'inspector' && activeSheet.panel === 'effects')) {
      setEffectCompareMode('off');
    }
  }, [activeSheet]);

  // Capture a snapshot onto Undo stack (e.g. right when drag/slider begins)
  const recordSnapshotForUndo = () => {
    setPast((prev) => [...prev.slice(-29), projectRef.current]);
    setFuture([]);
  };

  // Immutable commit helper with Undo/Redo stack
  const commitProject = (next: Project, recordHistory = true) => {
    if (recordHistory) {
      setPast((prev) => [...prev.slice(-29), projectRef.current]);
      setFuture([]);
    }
    onSaveProject(next);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [projectRef.current, ...f]);
    onSaveProject(prev);
    showToast('Undid last change');
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, projectRef.current]);
    onSaveProject(next);
    showToast('Redid change');
  };

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration]);

  // Reactive Audio Playback Scheduler (starts/stops audio & voiceover clips whenever playhead crosses them)
  useEffect(() => {
    const pool = audioPoolRef.current;

    if (!isPlaying) {
      pool.forEach((audio) => {
        if (!audio.paused) audio.pause();
      });
      return;
    }

    const activeIds = new Set<string>();
    project.clips.forEach((clip) => {
      if (clip.type !== 'audio' || clip.muted || !clip.mediaId) return;
      const track = project.tracks.find((tr) => tr.id === clip.trackId);
      if (track?.muted) return;
      const asset = mediaMap.get(clip.mediaId);
      if (!asset?.objectUrl) return;

      const isActive = playhead >= clip.startTime && playhead < clip.startTime + clip.duration;
      if (!isActive) return;

      activeIds.add(clip.id);
      let audio = pool.get(clip.id);
      if (!audio || audio.src !== asset.objectUrl) {
        audio = new Audio(asset.objectUrl);
        pool.set(clip.id, audio);
      }

      const localTime = playhead - clip.startTime;
      const targetTime = Math.max(0, clip.inPoint + localTime * clip.speed.rate);
      if (audio.readyState >= 1 && Math.abs(audio.currentTime - targetTime) > 0.25) {
        try {
          audio.currentTime = targetTime;
        } catch {
          // ignore seek errors before stream is ready
        }
      }

      let vol = clip.volume;
      if (clip.fadeIn > 0 && localTime < clip.fadeIn) {
        vol *= localTime / clip.fadeIn;
      }
      if (clip.fadeOut > 0 && clip.duration - localTime < clip.fadeOut) {
        vol *= Math.max(0, (clip.duration - localTime) / clip.fadeOut);
      }
      audio.volume = Math.max(0, Math.min(1, vol));
      audio.playbackRate = Math.max(0.5, Math.min(2.5, clip.speed.rate || 1));

      if (audio.paused) {
        audio.play().catch(() => {});
      }
    });

    pool.forEach((audio, clipId) => {
      if (!activeIds.has(clipId) && !audio.paused) {
        audio.pause();
      }
    });
  }, [isPlaying, playhead, project.clips, project.tracks, mediaMap]);

  // Clean up audio elements on unmount
  useEffect(() => {
    const pool = audioPoolRef.current;
    return () => {
      pool.forEach((a) => a.pause());
      pool.clear();
    };
  }, []);

  const handleTriggerImport = (target: 'video' | 'overlay' | 'audio') => {
    importTargetRef.current = target;
    if (fileInputRef.current) {
      fileInputRef.current.accept =
        target === 'audio'
          ? 'audio/*,.mp3,.wav,.m4a,.aac,.ogg'
          : 'video/*,image/*,.mp4,.mov,.webm,.mkv,.jpg,.jpeg,.png,.webp';
      fileInputRef.current.click();
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    showToast(`Adding ${files.length} media item${files.length > 1 ? 's' : ''}...`);
    const target = importTargetRef.current;

    // Extract lightweight metadata for all selected files in parallel without blocking UI on IndexedDB/frame seeks
    const importedAssets = await Promise.all(files.map((file) => importDeviceMediaFile(file)));

    const newClips: Clip[] = [];
    let cursor = Number(playhead.toFixed(2));

    for (const asset of importedAssets) {
      const clipType: Clip['type'] =
        asset.kind === 'audio'
          ? 'audio'
          : target === 'overlay'
            ? 'overlay'
            : asset.kind === 'photo'
              ? 'photo'
              : 'video';
      const trackId =
        clipType === 'audio'
          ? 'track_audio'
          : clipType === 'overlay'
            ? 'track_overlay'
            : 'track_video';

      const dur = Math.max(0.5, Number((asset.duration || 5).toFixed(2)));
      newClips.push(
        createDefaultClip({
          trackId,
          type: clipType,
          name: asset.name,
          startTime: cursor,
          duration: dur,
          sourceDuration: asset.duration || dur,
          mediaId: asset.id,
        })
      );
      cursor = Number((cursor + dur).toFixed(2));
    }

    onAddMediaAssets(importedAssets);
    commitProject({
      ...projectRef.current,
      clips: [...projectRef.current.clips, ...newClips],
      updatedAt: Date.now(),
    });
    if (newClips[0]) setSelectedClipId(newClips[0].id);
    showToast(`Added ${newClips.length} media item${newClips.length > 1 ? 's' : ''}`);

    // Persist blobs & extract timeline thumbnails asynchronously in background
    importedAssets.forEach((asset) => {
      void storeMediaAsset(asset);
      if (asset.kind === 'video' && asset.objectUrl) {
        void extractVideoThumbnailsAsync(asset.objectUrl, asset.duration).then((thumbnails) => {
          if (thumbnails.length > 0) {
            const updated = { ...asset, thumbnails };
            onUpdateMediaAsset?.(asset.id, { thumbnails });
            void storeMediaAsset(updated);
          }
        });
      }
    });
  };

  const handleUpdateClip = (clipId: string, patch: Partial<Clip>, recordHistory = true) => {
    commitProject(
      {
        ...projectRef.current,
        updatedAt: Date.now(),
        clips: projectRef.current.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
      },
      recordHistory
    );
  };

  const handleAddClips = (clips: Clip[]) => {
    commitProject({
      ...projectRef.current,
      updatedAt: Date.now(),
      clips: [...projectRef.current.clips, ...clips],
    });
    if (clips[0]) setSelectedClipId(clips[0].id);
  };

  const handleSplitSelected = () => {
    if (!selectedClip) return;
    if (
      playhead <= selectedClip.startTime + 0.2 ||
      playhead >= selectedClip.startTime + selectedClip.duration - 0.2
    ) {
      showToast('Move playhead inside the clip to split it');
      return;
    }
    const next = splitClipAtTime(projectRef.current, selectedClip.id, playhead);
    commitProject(next);
    showToast('Clip split');
  };

  const handleDuplicateSelected = (clipId?: string) => {
    const id = clipId || selectedClip?.id;
    if (!id) return;
    const res = duplicateClip(projectRef.current, id);
    if (res.newClipId) {
      commitProject(res.project);
      setSelectedClipId(res.newClipId);
      showToast('Clip duplicated');
    }
  };

  const handleDeleteSelected = (clipId?: string) => {
    const id = clipId || selectedClip?.id;
    if (!id) return;
    commitProject(deleteClip(projectRef.current, id));
    if (selectedClipId === id) {
      setSelectedClipId(null);
      setActiveSheet({ kind: 'none' });
    }
    showToast('Clip removed');
  };

  const handleToggleKeyframe = () => {
    if (!selectedClip) return;
    const localTime = Math.max(0, Math.min(selectedClip.duration, playhead - selectedClip.startTime));
    const next = toggleTransformKeyframeBundle(
      projectRef.current,
      selectedClip.id,
      localTime,
      'ease-in-out'
    );
    commitProject(next);
  };

  const handleJumpKeyframe = (direction: 'prev' | 'next') => {
    if (!selectedClip) return;
    const localTime = playhead - selectedClip.startTime;
    const targetLocal = findAdjacentKeyframeTime(selectedClip, localTime, direction);
    if (targetLocal !== null) {
      setPlayhead(Number((selectedClip.startTime + targetLocal).toFixed(2)));
    }
  };

  const hasKeyframeHere = useMemo(() => {
    if (!selectedClip) return false;
    const localTime = playhead - selectedClip.startTime;
    return selectedClip.keyframes.some((k) => Math.abs(k.timeOffset - localTime) < 0.09);
  }, [selectedClip, playhead]);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-zinc-50 text-zinc-950 dark:bg-[#09090B] dark:text-zinc-100">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Non-blocking Floating Status Toast */}
      {toastMsg && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-cyan-500/40 bg-zinc-950/90 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 shadow-lg backdrop-blur-md"
        >
          {toastMsg}
        </div>
      )}

      {/* ZONE 1: TOP NAVIGATION BAR */}
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-1.5 border-b border-zinc-200 bg-white px-2 pt-[calc(0.25rem+env(safe-area-inset-top,0px))] pb-1 sm:px-3 dark:border-zinc-800 dark:bg-[#141418]">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Back to Projects"
            onClick={onExitToProjects}
            className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-xs font-bold">{project.title}</p>
            <p className="text-[10px] text-zinc-500">{t.editor.draftSaved}</p>
          </div>
        </div>

        {/* Aspect Ratio, Resolution, FPS, Undo/Redo, Export */}
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto no-scrollbar sm:shrink-0 sm:gap-1.5">
          <select
            aria-label="Project Aspect Ratio"
            value={project.aspectRatio}
            onChange={(e) => {
              const nextRatio = e.target.value as AspectRatio;
              commitProject({ ...project, aspectRatio: nextRatio, updatedAt: Date.now() });
              showToast(`Canvas ratio: ${nextRatio}`);
            }}
            className="shrink-0 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-1 py-1 text-[11px] font-bold text-cyan-700 sm:px-1.5 sm:text-xs dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300"
          >
            {ASPECT_RATIO_PRESETS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Project Resolution"
            value={project.resolution}
            onChange={(e) =>
              commitProject({ ...project, resolution: e.target.value as ResolutionPreset })
            }
            className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-1 py-1 text-[11px] font-semibold sm:px-1.5 sm:text-xs dark:border-zinc-700 dark:bg-[#222228]"
          >
            <option value="720p">720p</option>
            <option value="1080p">1080p</option>
            <option value="2K">2K</option>
            <option value="4K">4K</option>
          </select>

          <select
            aria-label="Project FPS"
            value={project.fps}
            onChange={(e) =>
              commitProject({ ...project, fps: Number(e.target.value) as FpsOption })
            }
            className="shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-1 py-1 text-[11px] font-semibold sm:px-1.5 sm:text-xs dark:border-zinc-700 dark:bg-[#222228]"
          >
            <option value={24}>24fps</option>
            <option value={30}>30fps</option>
            <option value={60}>60fps</option>
          </select>

          <button
            type="button"
            aria-label={t.editor.undo}
            disabled={past.length === 0}
            onClick={handleUndo}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-30 sm:h-8 sm:w-8 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label={t.editor.redo}
            disabled={future.length === 0}
            onClick={handleRedo}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 disabled:opacity-30 sm:h-8 sm:w-8 dark:text-zinc-200 dark:hover:bg-[#222228]"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="min-h-[34px] shrink-0 rounded-xl bg-cyan-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm hover:bg-cyan-500 sm:px-3 dark:bg-cyan-500 dark:text-zinc-950"
          >
            {t.editor.exportBtn}
          </button>
        </div>
      </header>

      {/* ZONE 2: INTERACTIVE PREVIEW CANVAS */}
      <InteractiveCanvas
        project={project}
        playhead={playhead}
        isPlaying={isPlaying}
        selectedClipId={selectedClipId}
        mediaMap={mediaMap}
        hapticsEnabled={hapticsEnabled}
        isFullscreen={isFullscreen}
        onSelectClip={setSelectedClipId}
        onGestureStart={recordSnapshotForUndo}
        onUpdateClipTransform={(clipId, patch, recordHist = false) => {
          const target = projectRef.current.clips.find((c) => c.id === clipId);
          if (!target) return;
          handleUpdateClip(
            clipId,
            { transform: { ...target.transform, ...patch } },
            recordHist
          );
        }}
        onEditTextClip={(clipId) => {
          setSelectedClipId(clipId);
          setActiveSheet({ kind: 'text' });
        }}
        onBumpTextSize={(clipId, delta) => {
          const target = projectRef.current.clips.find((c) => c.id === clipId);
          if (!target || target.type !== 'text') return;
          const baseStyle = target.textStyle || createDefaultTextStyle();
          const nextSize = Math.max(14, Math.min(110, (baseStyle.fontSize || 42) + delta));
          handleUpdateClip(clipId, { textStyle: { ...baseStyle, fontSize: nextSize } }, true);
        }}
        onDuplicateClip={handleDuplicateSelected}
        onDeleteClip={handleDeleteSelected}
        filterCompareMode={filterCompareMode}
        filterCompareSplit={filterCompareSplit}
        onFilterCompareSplitChange={setFilterCompareSplit}
        customFilterPresets={customFilterPresets}
        effectCompareMode={effectCompareMode}
        effectCompareSplit={effectCompareSplit}
        onEffectCompareSplitChange={setEffectCompareSplit}
        effectPreviewQuality={effectPreviewQuality}
      />

      {/* ZONE 3: MIDDLE PLAYBACK, QUICK +TEXT & SCRUBBING BAR */}
      <div className="flex h-10 shrink-0 items-center justify-between border-y border-zinc-200 bg-white px-2.5 dark:border-zinc-800 dark:bg-[#141418]">
        <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
          <span className="font-semibold text-cyan-600 dark:text-cyan-400">
            {formatTimecode(playhead)}
          </span>
          <span className="text-zinc-400">/</span>
          <span className="text-zinc-500">{formatTimecode(totalDuration)}</span>
        </div>

        <button
          type="button"
          aria-label={isPlaying ? 'Pause' : 'Play'}
          onClick={() => {
            if (!isPlaying && playhead >= totalDuration - 0.05) {
              setPlayhead(0);
            }
            setIsPlaying((p) => !p);
          }}
          className="flex h-8 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveSheet({ kind: 'text' })}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-500/25 dark:text-cyan-300"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Text</span>
          </button>

          {selectedClip && selectedClip.keyframes.length > 0 && (
            <button
              type="button"
              aria-label="Previous keyframe"
              onClick={() => handleJumpKeyframe('prev')}
              className="flex h-8 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#222228]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            aria-label={hasKeyframeHere ? t.editor.keyframeRemove : t.editor.keyframeAdd}
            disabled={!selectedClip || selectedClip.type === 'audio'}
            onClick={handleToggleKeyframe}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold disabled:opacity-35 ${
              hasKeyframeHere
                ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-300'
                : 'border-zinc-200 dark:border-zinc-700'
            }`}
          >
            <Diamond className="h-3 w-3" />
            <span className="hidden sm:inline">
              {hasKeyframeHere ? t.editor.keyframeRemove : t.editor.keyframeAdd}
            </span>
          </button>

          {selectedClip && selectedClip.keyframes.length > 0 && (
            <button
              type="button"
              aria-label="Next keyframe"
              onClick={() => handleJumpKeyframe('next')}
              className="flex h-8 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-[#222228]"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            aria-label="Toggle Safe Zone Guides"
            title="Toggle Safe Zone & Rule of Thirds Grid"
            onClick={() =>
              commitProject({ ...project, showSafeZones: !project.showSafeZones }, false)
            }
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              project.showSafeZones
                ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222228]'
            }`}
          >
            <Grid className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label={t.editor.fullscreen}
            onClick={() => setIsFullscreen((f) => !f)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222228]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ZONE 4A: MULTI-TRACK TOUCH TIMELINE */}
      <MultiTrackTimeline
        project={project}
        playhead={playhead}
        totalDuration={totalDuration}
        isPlaying={isPlaying}
        selectedClipId={selectedClipId}
        mediaMap={mediaMap}
        hapticsEnabled={hapticsEnabled}
        onScrub={setPlayhead}
        onSelectClip={setSelectedClipId}
        onGestureStart={recordSnapshotForUndo}
        onMoveClip={(clipId, start, trackId) =>
          commitProject(moveClip(projectRef.current, clipId, start, trackId), false)
        }
        onTrimClip={(clipId, start, dur) =>
          commitProject(trimClipEdges(projectRef.current, clipId, start, dur), false)
        }
        onToggleTrackMute={(trackId) =>
          commitProject({
            ...projectRef.current,
            tracks: projectRef.current.tracks.map((tr) =>
              tr.id === trackId ? { ...tr, muted: !tr.muted } : tr
            ),
          })
        }
        onToggleTrackLock={(trackId) =>
          commitProject({
            ...projectRef.current,
            tracks: projectRef.current.tracks.map((tr) =>
              tr.id === trackId ? { ...tr, locked: !tr.locked } : tr
            ),
          })
        }
        onReorderTrack={(trackId, dir) =>
          commitProject(reorderTrackOrder(projectRef.current, trackId, dir))
        }
        onOpenTransition={(fromClipId, toClipId) =>
          setActiveSheet({ kind: 'transitions', fromClipId, toClipId })
        }
      />

      {/* CONTEXTUAL TOOL SHEETS */}
      {activeSheet.kind === 'text' && (
        <TextStudioSheet
          t={t}
          playhead={playhead}
          selectedTextClip={selectedClip?.type === 'text' ? selectedClip : null}
          textClips={project.clips.filter((c) => c.type === 'text')}
          projectDuration={totalDuration}
          customFonts={customFonts}
          customPresets={customPresets}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onSelectClip={setSelectedClipId}
          onAddClips={handleAddClips}
          onUpdateClip={handleUpdateClip}
          onDuplicateClip={handleDuplicateSelected}
          onDeleteClip={handleDeleteSelected}
          onAddCustomFont={onAddCustomFont}
          onDeleteCustomFont={onDeleteCustomFont}
          onSavePreset={onSaveTextPreset}
          onOpenTtsWithText={(txt) => setActiveSheet({ kind: 'textToAi', initialText: txt })}
          onPreviewClip={(clipToPlay) => {
            setPlayhead(clipToPlay.startTime);
            setIsPlaying(true);
          }}
          onShowToast={showToast}
        />
      )}

      {activeSheet.kind === 'autoTranslate' && (
        <AutoTranslateSheet
          project={project}
          mediaMap={mediaMap}
          selectedClip={selectedClip}
          customFonts={customFonts}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onAddClips={handleAddClips}
          onShowToast={showToast}
        />
      )}

      {activeSheet.kind === 'animation' && (
        <AnimationStudioSheet
          t={t}
          project={project}
          clip={selectedClip}
          playhead={playhead}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onUpdateClip={(id, patch) => handleUpdateClip(id, patch, true)}
          onUpdateProject={(patch) => commitProject({ ...projectRef.current, ...patch })}
          onAddClips={handleAddClips}
          onNotify={showToast}
          onPreviewClip={
            selectedClip
              ? () => {
                  setPlayhead(selectedClip.startTime);
                  setIsPlaying(true);
                }
              : undefined
          }
        />
      )}

      {activeSheet.kind === 'transitions' && (
        <TransitionStudioSheet
          t={t}
          project={project}
          selectedClip={selectedClip}
          playhead={playhead}
          initialFromClipId={activeSheet.fromClipId}
          initialToClipId={activeSheet.toClipId}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onUpdateClip={(id, patch) => handleUpdateClip(id, patch, true)}
          onAddClips={handleAddClips}
          onUpdateProject={(nextProj) => commitProject(nextProj, true)}
          onPreviewTransition={(overlapStartTime) => {
            setPlayhead(overlapStartTime);
            setIsPlaying(true);
          }}
          onShowToast={showToast}
        />
      )}

      {activeSheet.kind === 'textToAi' && (
        <TextToAiSheet
          t={t}
          playhead={playhead}
          initialText={activeSheet.initialText}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onAddClipsAndMedia={(clips, assets) => {
            onAddMediaAssets(assets);
            handleAddClips(clips);
          }}
        />
      )}

      {activeSheet.kind === 'inspector' && (
        <ClipInspectorSheets
          panel={activeSheet.panel}
          project={project}
          mediaMap={mediaMap}
          selectedClip={selectedClip}
          playhead={playhead}
          onClose={() => setActiveSheet({ kind: 'none' })}
          onUpdateClip={(id, patch) => handleUpdateClip(id, patch, true)}
          onUpdateProject={(patch) => commitProject({ ...projectRef.current, ...patch })}
          onAddClips={handleAddClips}
          onTriggerMediaImport={handleTriggerImport}
          onNotify={showToast}
          filterCompareMode={filterCompareMode}
          onFilterCompareModeChange={setFilterCompareMode}
          onCustomLutsChange={setCustomFilterPresets}
          effectCompareMode={effectCompareMode}
          onEffectCompareModeChange={setEffectCompareMode}
          effectPreviewQuality={effectPreviewQuality}
          onEffectPreviewQualityChange={setEffectPreviewQuality}
          onSelectClip={(id) => setSelectedClipId(id)}
          onDeleteClip={handleDeleteSelected}
        />
      )}

      {/* ZONE 4B: CONTEXT-AWARE BOTTOM ACTION DOCK */}
      <footer className="shrink-0 border-t border-zinc-200 bg-white px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] dark:border-zinc-800 dark:bg-[#141418]">
        {selectedClip ? (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              aria-label="Back to project tools"
              onClick={() => {
                setSelectedClipId(null);
                setActiveSheet({ kind: 'none' });
              }}
              className="flex min-h-[46px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-zinc-200 bg-zinc-50 px-2 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-[#222228] dark:text-zinc-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="text-[10px] font-medium leading-none">Tools</span>
            </button>
            <DockButton
              icon={Scissors}
              label={t.dock.split}
              onClick={handleSplitSelected}
            />
            <DockButton
              icon={Type}
              label={selectedClip.type === 'text' ? 'Edit Text' : `+ ${t.dock.text}`}
              active={activeSheet.kind === 'text'}
              onClick={() => setActiveSheet({ kind: 'text' })}
            />
            {(selectedClip.type === 'video' ||
              selectedClip.type === 'audio' ||
              selectedClip.type === 'overlay') && (
              <DockButton
                icon={Languages}
                label={t.dock.autoTranslate}
                active={activeSheet.kind === 'autoTranslate'}
                onClick={() => setActiveSheet({ kind: 'autoTranslate' })}
              />
            )}
            <DockButton
              icon={Copy}
              label="Duplicate"
              onClick={() => handleDuplicateSelected()}
            />
            <DockButton
              icon={Gauge}
              label={t.dock.speed}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'speed'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'speed' })}
            />
            <DockButton
              icon={Sparkles}
              label={t.dock.animation}
              active={activeSheet.kind === 'animation'}
              onClick={() => setActiveSheet({ kind: 'animation' })}
            />
            {(selectedClip.type === 'video' ||
              selectedClip.type === 'photo' ||
              selectedClip.type === 'overlay') && (
              <DockButton
                icon={ArrowLeftRight}
                label={t.dock.transitions}
                active={activeSheet.kind === 'transitions'}
                onClick={() => setActiveSheet({ kind: 'transitions', toClipId: selectedClip.id })}
              />
            )}
            <DockButton
              icon={Wand2}
              label={t.dock.style}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'style'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'style' })}
            />
            <DockButton
              icon={Layers}
              label={t.dock.cutout}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'cutout'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'cutout' })}
            />
            <DockButton
              icon={Volume2}
              label={t.dock.volume}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'volume'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'volume' })}
            />
            <DockButton
              icon={SlidersHorizontal}
              label={t.dock.adjust}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'adjust'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'adjust' })}
            />
            <DockButton
              icon={Blend}
              label={t.dock.opacity}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'opacity'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'opacity' })}
            />
            <DockButton
              icon={Activity}
              label={t.dock.motionBlur}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'motionBlur'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'motionBlur' })}
            />
            <DockButton
              icon={Shield}
              label={t.dock.stabilize}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'stabilize'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'stabilize' })}
            />
            <DockButton
              icon={Trash2}
              label={t.dock.delete}
              danger
              onClick={() => handleDeleteSelected()}
            />
          </div>
        ) : (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <DockButton
              icon={Upload}
              label={t.dock.edit}
              onClick={() => handleTriggerImport('video')}
            />
            <DockButton
              icon={Sparkles}
              label={t.dock.animation}
              active={activeSheet.kind === 'animation'}
              onClick={() => setActiveSheet({ kind: 'animation' })}
            />
            <DockButton
              icon={ArrowLeftRight}
              label={t.dock.transitions}
              active={activeSheet.kind === 'transitions'}
              onClick={() => setActiveSheet({ kind: 'transitions' })}
            />
            <DockButton
              icon={Type}
              label={t.dock.text}
              active={activeSheet.kind === 'text'}
              onClick={() => setActiveSheet({ kind: 'text' })}
            />
            <DockButton
              icon={Languages}
              label={t.dock.autoTranslate}
              active={activeSheet.kind === 'autoTranslate'}
              onClick={() => setActiveSheet({ kind: 'autoTranslate' })}
            />
            <DockButton
              icon={Mic}
              label={t.dock.textToAi}
              active={activeSheet.kind === 'textToAi'}
              onClick={() => setActiveSheet({ kind: 'textToAi' })}
            />
            <DockButton
              icon={Music}
              label={t.dock.audio}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'audio'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'audio' })}
            />
            <DockButton
              icon={Sticker}
              label={t.dock.stickers}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'stickers'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'stickers' })}
            />
            <DockButton
              icon={ImagePlus}
              label={t.dock.overlay}
              onClick={() => handleTriggerImport('overlay')}
            />
            <DockButton
              icon={Sparkles}
              label={t.dock.effects}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'effects'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'effects' })}
            />
            <DockButton
              icon={Droplets}
              label={t.dock.filters}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'filters'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'filters' })}
            />
            <DockButton
              icon={Crop}
              label={t.dock.ratio}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'ratio'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'ratio' })}
            />
            <DockButton
              icon={Palette}
              label={t.dock.background}
              active={activeSheet.kind === 'inspector' && activeSheet.panel === 'background'}
              onClick={() => setActiveSheet({ kind: 'inspector', panel: 'background' })}
            />
            <DockButton
              icon={Film}
              label="+ Clip"
              onClick={() => {
                handleAddClips([
                  createDefaultClip({
                    trackId: 'track_video',
                    type: 'video',
                    name: 'Canvas Clip',
                    startTime: projectRef.current.clips.length === 0 ? 0 : totalDuration,
                    duration: 4.0,
                    syntheticKind: 'neon-city',
                  }),
                ]);
              }}
            />
          </div>
        )}
      </footer>

      {showExport && (
        <ExportModal
          project={project}
          mediaMap={mediaMap}
          t={t}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
};

interface DockButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
}

const DockButton: React.FC<DockButtonProps> = ({ icon: Icon, label, active, danger, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-h-[46px] min-w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 transition-colors ${
      active
        ? 'bg-cyan-500/15 text-cyan-600 dark:bg-[#222228] dark:text-cyan-400'
        : danger
          ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30'
          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-[#222228]'
    }`}
  >
    <Icon className="h-4 w-4" />
    <span className="whitespace-nowrap text-[10px] font-semibold">{label}</span>
  </button>
);
